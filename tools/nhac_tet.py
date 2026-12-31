"""Bản nhạc nền Tết không lời, giai điệu tự soạn, tổng hợp hoàn toàn bằng mã (không dùng mẫu âm thanh có sẵn).
Chạy ở thư mục gốc: python3 tools/nhac_tet.py  -> public/nhac-tet.mp3 (cần numpy, scipy, ffmpeg)
"""
import subprocess
import sys
import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt
from scipy.io import wavfile

SR = 44100
BPM = 112
B = 60 / BPM
rng = np.random.default_rng(27)
BARS = 30
N = int((BARS * 4 * B) * SR)
TAIL = SR * 3
dry = np.zeros((N + TAIL, 2))
wet = np.zeros((N + TAIL, 2))

def hz(m): return 440 * 2 ** ((m - 69) / 12)
SCALE = [0, 2, 4, 7, 9]                       # ngũ cung Fa: Fa Sol La Đô Rê
def deg(d, base=65): return base + 12 * (d // 5) + SCALE[d % 5]
def band(x, lo, hi, order=2): return sosfilt(butter(order, [lo, hi], 'band', fs=SR, output='sos'), x)
def low(x, f): return sosfilt(butter(2, f, 'low', fs=SR, output='sos'), x)
def high(x, f): return sosfilt(butter(2, f, 'high', fs=SR, output='sos'), x)

# cân âm lượng theo nhóm: giai điệu nổi nhất, trống lùi xuống
MUC = {'lead': 1.0, 'comp': 1.0, 'nhip': .95, 'vuot': 1.7, '<module>': .8}
def put(x, beat, gain=1., pan=0., send=.2, late=0.):
    gain *= MUC.get(sys._getframe(1).f_code.co_name, 1.)
    i = int((beat * B + late) * SR)
    if i < 0: i = 0
    x = x[:len(dry) - i]
    st = np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)], 1) * gain
    dry[i:i + len(x)] += st
    wet[i:i + len(x)] += st * send

def tranh(m, dur=1.6, vel=1., bend=0., vib=.0):
    """Đàn tranh: dây gảy, hài âm tắt dần, nhấn rung sau khi gảy"""
    t = np.arange(int(SR * dur)) / SR; f = hz(m)
    cents = bend * np.exp(-t / .05) + vib * np.sin(2 * np.pi * 5.6 * t) * np.clip((t - .14) / .2, 0, 1)
    ph = 2 * np.pi * np.cumsum(f * 2 ** (cents / 1200)) / SR
    x = np.zeros_like(t)
    for n in range(1, 17):
        if f * n > 15000: break
        x += np.abs(np.sin(n * np.pi * .13)) / n ** .85 * np.exp(-t * (1.9 + .62 * n + f / 900)) * np.sin(ph * n * np.sqrt(1 + 1.2e-4 * n * n) + n)
    k = int(.006 * SR); x[:k] += rng.normal(size=k) * np.linspace(.5, 0, k)
    x *= np.minimum(1, t / .0015) * np.minimum(1, (dur - t) / .05)
    return x * vel * .5

def sao(m, dur, vel=1., slide=0.):
    """Sáo trúc: tiếng hơi, luyến vào nốt, rung chậm"""
    d = dur + .10; t = np.arange(int(SR * d)) / SR; f = hz(m)
    vib = 16 * np.sin(2 * np.pi * 5.1 * t + .6) * np.clip((t - .25) / .35, 0, 1)
    ph = 2 * np.pi * np.cumsum(f * 2 ** ((vib - 100 * slide * np.exp(-t / .045)) / 1200)) / SR
    env = np.clip(t / .055, 0, 1) ** .7 * np.clip((d - t) / .12, 0, 1) * (1 - .16 * np.clip(t / d, 0, 1))
    x = np.sin(ph) + .30 * np.sin(2 * ph + .3) + .12 * np.sin(3 * ph) + .04 * np.sin(4 * ph)
    air = band(rng.normal(size=len(t)), f * .9, min(f * 3.2, 14000)) * (.10 + .30 * np.exp(-t / .03))
    return (x * .42 + air * .35) * env * vel

def bau(m, dur, vel=1.):
    """Dây trầm giữ nhịp"""
    t = np.arange(int(SR * dur)) / SR; f = hz(m)
    x = sum(a * np.sin(2 * np.pi * f * n * t) * np.exp(-t * (2.0 + 1.6 * n)) for n, a in ((1, 1), (2, .45), (3, .2), (4, .08)))
    return x * np.minimum(1, t / .004) * np.minimum(1, (dur - t) / .04) * vel

def day(ms, dur, vel=1.):
    """Nền dây êm"""
    t = np.arange(int(SR * (dur + .6))) / SR; x = np.zeros_like(t)
    for m in ms:
        for c in (-6, 5):
            f = hz(m) * 2 ** (c / 1200); x += sum(np.sin(2 * np.pi * f * n * t + n * c) / n ** 1.7 for n in range(1, 7))
    env = np.clip(t / .35, 0, 1) * np.clip((dur + .6 - t) / .6, 0, 1)
    return low(x * env, 1900) * vel / len(ms)

def trong(vel=1., big=True):
    t = np.arange(int(SR * (.75 if big else .32))) / SR
    f0, f1 = (62, 78) if big else (128, 95)
    ph = 2 * np.pi * np.cumsum(f0 + f1 * np.exp(-t / .032)) / SR
    x = np.sin(ph) * np.exp(-t / (.20 if big else .085)) + .35 * np.sin(1.59 * ph) * np.exp(-t / .07)
    return (x + low(rng.normal(size=len(t)), 3200) * np.exp(-t / .016) * 1.5) * vel

def cac(vel=1.):   # gõ vành trống
    t = np.arange(int(SR * .09)) / SR
    return (np.sin(2 * np.pi * 1180 * t) * .5 + np.sin(2 * np.pi * 1870 * t) * .35 + band(rng.normal(size=len(t)), 1500, 6000) * .7) * np.exp(-t / .013) * vel

def mo(m, vel=1.):  # mõ
    t = np.arange(int(SR * .16)) / SR; f = hz(m)
    return (np.sin(2 * np.pi * f * t) + .4 * np.sin(2 * np.pi * f * 2.42 * t)) * np.exp(-t / .03) * vel

def chap(vel=1., ring=.16):  # chập choã
    t = np.arange(int(SR * ring * 6)) / SR
    x = sum(np.sin(2 * np.pi * f * t + i) for i, f in enumerate((3130, 4270, 5210, 6340, 7710, 9170)))
    return (x * .08 + high(rng.normal(size=len(t)), 6000) * .5) * np.exp(-t / ring) * vel

def lac(vel=1.):
    t = np.arange(int(SR * .06)) / SR
    return high(rng.normal(size=len(t)), 7000) * np.minimum(1, t / .008) * np.exp(-t / .018) * vel

# hoà âm: nốt trầm + hợp âm
F, Dm, Bb, C, Am, Gm = (41, (60, 65, 69)), (38, (62, 65, 69)), (46 - 12, (62, 65, 70)), (36, (60, 64, 67)), (45 - 12, (60, 64, 69)), (43 - 12, (62, 67, 70))
A = [F, Dm, Bb, C, F, Dm, Gm, F]
Bp = [Bb, C, Am, Dm, Gm, C, F, C]
# giai điệu: (bậc ngũ cung, số phách); None = nghỉ
MA = [[(3, .5), (5, .5), (6, .5), (7, 1), (6, .5), (5, .5), (6, .5)], [(4, 1.5), (5, .5), (4, .5), (3, .5), (2, 1)],
      [(4, .5), (5, .5), (4, .5), (3, .5), (5, 1), (4, 1)], [(6, 1.5), (5, .5), (3, 1), (6, 1)],
      [(7, .5), (8, .5), (7, .5), (6, .5), (5, 1), (6, .5), (7, .5)], [(9, 1), (8, .5), (7, .5), (6, .5), (5, .5), (4, 1)],
      [(4, .5), (5, .5), (6, .5), (7, .5), (6, 1), (3, 1)], [(5, 2.5), (None, 1.5)]]
MB = [[(9, 2), (8, .5), (7, .5), (9, 1)], [(8, 3), (7, .5), (6, .5)], [(7, 1.5), (6, .5), (5, 1), (7, 1)], [(4, 1), (5, .5), (6, .5), (7, 2)],
      [(6, 1), (7, .5), (6, .5), (5, 1), (4, 1)], [(6, 2), (3, .5), (5, .5), (6, 1)], [(7, 3), (None, 1)], [(6, .5), (7, .5), (8, .5), (6, .5), (3, 2)]]

def lead(bars, at, who, vel=1., octave=0):
    for i, bar in enumerate(bars):
        b = at + i * 4
        for d, n in bar:
            if d is not None:
                m = deg(d) + octave
                if who == 'tranh':
                    put(tranh(m, 1.5 + n * .4, vel, bend=-55 if n >= 1 else 0, vib=22 if n >= 1 else 0), b, .62, -.12, .28)
                    if n >= 1.5: put(tranh(m + 12, .8, vel * .4), b + .75, .5, .2, .4); put(tranh(m, .8, vel * .45), b + 1, .5, 0, .4)
                else:
                    put(sao(m, n * B * .96, vel, slide=1.6 if n >= 1 else .5), b, .30, .16, .42)
            b += n

def vuot(at, up=False, lo=3, hi=15, vel=.5):  # vuốt dây đàn tranh
    ds = list(range(lo, hi)); ds = ds if up else ds[::-1]
    for i, d in enumerate(ds): put(tranh(deg(d, 65), 1.1, vel * (.6 + .4 * i / len(ds))), at + i * .075, .42, -.5 + i / len(ds), .5)

def comp(chords, at, full=True):
    for i, (root, ch) in enumerate(chords):
        b = at + i * 4
        for k, n in ((0, 1.4), (1.5, .5), (2, 1), (3.5, .5)): put(bau(root + (12 if root < 36 else 0) + (7 if k == 3.5 else 0), n * B + .12), b + k, .42 if k != 3.5 else .3, 0, .05)
        put(day(ch, 4 * B, 1.), b, .13, .0, .4)
        pat = [0, 1, 2, 1, 2, 1, 0, 1] if i % 2 else [0, 2, 1, 2, 0, 2, 1, 2]
        if full:
            for k, j in enumerate(pat): put(tranh(ch[j] + (12 if k % 4 == 2 else 0), .7, .5 + .15 * (k % 2 == 0)), b + k * .5, .26, .45, .25, rng.uniform(0, .006))

def nhip(at, bars, lv=2):
    for i in range(bars):
        b = at + i * 4
        for k, v, big in ((0, 1, 1), (1.5, .55, 1), (2, .85, 1), (3, .5, 0), (3.5, .6, 0)): put(trong(v, big), b + k, .50 if big else .30, -.05 if big else .22, .12)
        if lv >= 1:
            for k in (1, 2.5, 3): put(cac(.7 if k != 2.5 else .45), b + k, .40, .28, .2)
            for k, m in ((.5, 86), (1.5, 81), (2.5, 86), (2.75, 86), (3.5, 81)): put(mo(m, .7), b + k, .34, -.45, .25)
        if lv >= 2:
            for k in range(8): put(lac(.8 if k % 2 else .45), b + k * .5, .20, .5, .1)
            for k in (1, 3): put(chap(.55, .07), b + k, .24, -.3, .25)
        if i % 4 == 3:  # dồn trống cuối câu
            for k, v in ((3, .5), (3.25, .6), (3.5, .75), (3.75, .9)): put(trong(v, False), b + k, .34, .1, .15)
        if i % 4 == 0: put(chap(1, .42), b, .24, .2, .4)

# ---- bố cục 30 ô nhịp, khoảng 64 giây, nối vòng được ----
b = 0
for k, v in ((0, .9), (1, .7), (1.5, .7), (2, .9), (3, .6), (3.25, .6), (3.5, .75), (3.75, .9)): put(trong(v, k in (0, 1.5, 2)), b + k, .5, 0, .2)
vuot(b + 2, up=True); put(day(C[1], 4 * B), b, .06, 0, .4)
nhip(4, 1, 2); comp([F], 4); vuot(6.6, vel=.35)
b = 8;  comp(A, b); nhip(b, 8, 1); lead(MA, b, 'tranh')
vuot(b + 30.4, up=True, vel=.35)
b = 40; comp(Bp, b); nhip(b, 8, 2); lead(MB, b, 'sao')
vuot(b + 14.8, vel=.28); vuot(b + 31, up=True, lo=5, vel=.35)
b = 72; comp(A, b); nhip(b, 8, 2); lead(MA, b, 'sao', .85); lead(MA, b, 'tranh', .8)
b = 104; comp([Bb, C], b); nhip(b, 2, 2); lead([[(9, 1), (7, .5), (9, .5), (8, 1), (7, 1)], [(6, 1), (7, .5), (6, .5), (3, 1), (6, 1)]], b, 'tranh'); lead([[(9, 4)], [(8, 4)]], b, 'sao', .7)
b = 112; comp([F], b); lead([[(5, 1), (7, .5), (8, .5), (10, 2)]], b, 'tranh'); put(trong(1), b, .55, 0, .3); put(chap(1, .6), b, .16, 0, .5)
for k in (1, 2, 2.5): put(trong(.6, False), b + k, .32, .1, .2)
b = 116; put(day(F[1], 3 * B), b, .06, 0, .4); vuot(b + .5, vel=.3); put(trong(.8), b, .45, 0, .3)

# vang phòng + ghép đuôi về đầu để nối vòng
t = np.arange(int(SR * 1.9)) / SR
ir = np.stack([low(high(rng.normal(size=len(t)), 260), 6500) * np.exp(-t / .42) for _ in (0, 1)], 1); ir /= np.sqrt((ir ** 2).sum(0))
rev = np.stack([fftconvolve(wet[:, c], ir[:, c])[:len(wet)] for c in (0, 1)], 1)
mix = dry + rev * .9
mix = np.stack([high(mix[:, c], 38) for c in (0, 1)], 1)
out = mix[:N].copy(); out[:TAIL] += mix[N:N + TAIL]
out /= np.percentile(np.abs(out), 99.95); out = np.tanh(out * .80) / np.tanh(.95) * .84
wavfile.write('/tmp/nhac-tet.wav', SR, (out * 32767).astype(np.int16))
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', '/tmp/nhac-tet.wav', '-b:a', '128k', '-metadata', 'title=Tết Về (nhạc nền thiệp Govita)', 'public/nhac-tet.mp3'], check=True)
print('dài', round(N / SR, 1), 'giây')
