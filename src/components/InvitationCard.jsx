import { ExternalLink, MapPin, RotateCcw } from 'lucide-react';
import { eventConfig } from '../data/eventConfig';
import GovitaLogo from './GovitaLogo';

/** Hoạ tiết góc (triện Tết) màu vàng */
function CornerMotif({ style, flipX = false, flipY = false }) {
  return (
    <svg
      viewBox="0 0 48 48"
      aria-hidden="true"
      className="pointer-events-none absolute text-[#F3D58A]"
      style={{
        width: '7.4cqw',
        height: '7.4cqw',
        transform: `scale(${flipX ? -1 : 1}, ${flipY ? -1 : 1})`,
        ...style,
      }}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="square"
      strokeLinejoin="miter"
    >
      <path d="M4 26V4h22" />
      <path d="M11 21V11h10v7h-5v-4h2" />
      <path d="M4 32v-3h4" />
      <path d="M32 4h-3v4" />
    </svg>
  );
}

/** Ngôi sao lấp lánh trang trí quanh khối năm */
function Sparkle({ style, delay = '0s', size = '3cqw' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="sparkle-twinkle absolute text-[#FFF1C4]"
      style={{
        width: size,
        height: size,
        animationDelay: delay,
        filter: 'drop-shadow(0 0 0.6cqw rgba(255,214,120,0.9))',
        ...style,
      }}
    >
      <path
        d="M12 0C13.2 7.6 16.4 10.8 24 12C16.4 13.2 13.2 16.4 12 24C10.8 16.4 7.6 13.2 0 12C7.6 10.8 10.8 7.6 12 0Z"
        fill="currentColor"
      />
    </svg>
  );
}

/**
 * Thiệp "Thư Mời" — đỏ & vàng theo mẫu gốc, mời dự tiệc Tất Niên YEP.
 * Phần dưới: số 2027 cỡ lớn (trái) + hình linh dương đỏ (phải, thay cho nét vẽ gốc).
 */
export default function InvitationCard({ recipient, onClose }) {
  const { hour, dayMonth, year } = eventConfig.timeParts || {
    hour: '18:00',
    dayMonth: '18.01',
    year: '2027',
  };

  const name = (recipient?.name || '').trim();
  const title = (recipient?.title || '').trim();
  const nameFontSize = name.length > 34 ? 'max(10.5px, 2.65cqw)' : name.length > 20 ? 'max(11.5px, 2.9cqw)' : 'max(14px, 3.8cqw)';
  const titleFontSize = title.length > 45 ? 'max(9.5px, 2.2cqw)' : 'max(10px, 2.45cqw)';

  return (
    <div className="stage-card mx-auto w-full">
      <div
        className="letter-card relative w-full overflow-hidden rounded-[3.2cqw] text-center shadow-[0_30px_70px_-24px_rgba(0,0,0,0.65)] ring-1 ring-[#F3D58A]/40"
        style={{
          minHeight: '124.4cqw',
          background:
            'radial-gradient(58% 50% at 82% 86%, rgba(232, 64, 44, 0.5) 0%, rgba(188, 30, 36, 0.28) 46%, transparent 74%), radial-gradient(120% 85% at 50% 16%, #D4162E 0%, #BC1026 38%, #960B1D 70%, #6F0715 100%)',
        }}
      >
        {/* Vignette + texture nhẹ */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at center, transparent 42%, rgba(58,0,8,0.38) 100%), radial-gradient(60% 35% at 50% 0%, rgba(255,225,160,0.14), transparent 70%)',
          }}
        />

        {/* 4 hoạ tiết góc */}
        <CornerMotif style={{ top: '13.4cqw', left: '9.2cqw' }} />
        <CornerMotif style={{ top: '13.4cqw', right: '9.2cqw' }} flipX />
        <CornerMotif style={{ top: '51.5cqw', left: '9.2cqw' }} flipY />
        <CornerMotif style={{ top: '51.5cqw', right: '9.2cqw' }} flipX flipY />

        {/* ===== Nội dung chữ ===== */}
        <div
          className="relative z-10 flex flex-col items-center"
          style={{ padding: '5.2cqw 15cqw 58cqw' }}
        >
          {/* Logo in chìm (watermark, không nền/highlight) */}
          <GovitaLogo variant="watermark" className="h-[5.8cqw]" />

          {/* THƯ MỜI */}
          <h1
            className="font-display-tech uppercase"
            style={{
              marginTop: '2.4cqw',
              fontSize: 'max(21px, 8.8cqw)',
              lineHeight: 1.02,
              fontWeight: 800,
              letterSpacing: '0.015em',
              background: 'linear-gradient(180deg, #FFF4D2 0%, #F7DA92 55%, #DDAE55 100%)',
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              color: '#F7DA92',
              filter: 'drop-shadow(0 0.35cqw 0.4cqw rgba(70,0,10,0.45))',
            }}
          >
            {eventConfig.letterTitle}
          </h1>

          {/* Phụ đề: Year End Party 2026 · Tất Niên */}
          <p
            className="flex items-center justify-center gap-[1.8cqw] uppercase"
            style={{
              marginTop: '1.8cqw',
              fontSize: 'max(7.5px, 2.05cqw)',
              lineHeight: 1.35,
              fontWeight: 600,
              letterSpacing: '0.16em',
              color: '#F5D98F',
            }}
          >
            <span className="h-px w-[5cqw] bg-gradient-to-r from-transparent to-[#F3D58A]/80" />
            <span>{eventConfig.letterSubtitle}</span>
            <span className="h-px w-[5cqw] bg-gradient-to-l from-transparent to-[#F3D58A]/80" />
          </p>

          {/* Kính gửi khách mời */}
          <div style={{ marginTop: '3.4cqw', width: '74cqw' }}>
            <p style={{ fontSize: nameFontSize, lineHeight: 1.28, color: '#FDEFD2', fontWeight: 500 }}>
              {eventConfig.greetingPrefix}{' '}
              <span style={{ fontWeight: 600 }}>{name}</span>,
            </p>
            {title && (
              <p
                style={{
                  marginTop: '0.5cqw',
                  fontSize: titleFontSize,
                  lineHeight: 1.3,
                  color: '#F7DFA8',
                  fontWeight: 400,
                }}
              >
                {title}
              </p>
            )}
          </div>

          {/* Lời mời */}
          <p
            style={{
              marginTop: '3.4cqw',
              width: '70cqw',
              fontSize: 'max(10px, 2.45cqw)',
              lineHeight: 1.6,
              color: '#FAE9CB',
            }}
          >
            {eventConfig.invitationText}
          </p>

          {/* Lời chúc */}
          <p
            style={{
              marginTop: '3.2cqw',
              fontSize: 'max(10px, 2.55cqw)',
              lineHeight: 1.3,
              color: '#FAE9CB',
            }}
          >
            {eventConfig.wishIntro}
          </p>
          <p
            className="font-display-tech flex flex-wrap justify-center uppercase"
            style={{
              marginTop: '1.6cqw',
              maxWidth: '72cqw',
              fontSize: 'max(9.5px, 2.55cqw)',
              lineHeight: 1.3,
              fontWeight: 700,
              letterSpacing: '0.02em',
              color: '#F8DA93',
            }}
          >
            {eventConfig.wishMotto.split(' · ').map((phrase, idx, arr) => (
              <span key={phrase} className="whitespace-nowrap">
                {phrase}
                {idx < arr.length - 1 && <span className="mx-[0.55cqw] opacity-80">·</span>}
              </span>
            ))}
          </p>

          {/* Thông tin buổi tiệc */}
          <a
            href={eventConfig.mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group block"
            style={{
              marginTop: '3.2cqw',
              width: '71cqw',
              paddingTop: '2.2cqw',
              borderTop: '1px solid rgba(243, 213, 138, 0.45)',
            }}
          >
            <p
              className="font-display-tech uppercase"
              style={{
                fontSize: 'max(9.5px, 2.5cqw)',
                lineHeight: 1.35,
                fontWeight: 700,
                letterSpacing: '0.03em',
                color: '#F8DA93',
              }}
            >
              Tất Niên Govita {year} · {hour} – 22:00
            </p>
            <p style={{ marginTop: '0.8cqw', fontSize: 'max(9.5px, 2.35cqw)', lineHeight: 1.4, color: '#FAE9CB' }}>
              {eventConfig.weekday}, {dayMonth}/{year} · {eventConfig.venueName}
            </p>
            <p
              className="underline-offset-[0.35cqw] group-hover:underline"
              style={{ marginTop: '0.4cqw', fontSize: 'max(9px, 2.2cqw)', lineHeight: 1.4, color: 'rgba(250,233,203,0.88)' }}
            >
              {eventConfig.venueAddress}
            </p>
          </a>
        </div>

        {/* ===== 2027 cỡ lớn + trang trí (góc trái dưới) ===== */}
        <div
          className="pointer-events-none absolute z-20 select-none"
          style={{ left: '5.5cqw', bottom: '7.5cqw', width: '51cqw', height: '46cqw' }}
          aria-hidden="true"
        >
          {/* Quầng sáng vàng phía sau */}
          <div
            className="absolute left-1/2 top-1/2 h-[47cqw] w-[47cqw] -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{
              background:
                'radial-gradient(closest-side, rgba(255,202,98,0.5), rgba(255,136,66,0.2) 55%, transparent 76%)',
              filter: 'blur(1.8cqw)',
            }}
          />

          {/* Vòng hào quang ánh kim quanh khối số */}
          <svg
            viewBox="0 0 200 200"
            className="absolute left-1/2 top-1/2 h-[47cqw] w-[47cqw] -translate-x-1/2 -translate-y-1/2 -rotate-[14deg]"
            fill="none"
          >
            <defs>
              <linearGradient id="yearRing" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FFF3C4" stopOpacity="0" />
                <stop offset="42%" stopColor="#F8DC94" stopOpacity="0.8" />
                <stop offset="100%" stopColor="#E8A94F" stopOpacity="0" />
              </linearGradient>
            </defs>
            <ellipse cx="100" cy="100" rx="92" ry="84" stroke="url(#yearRing)" strokeWidth="0.9" />
            <ellipse
              cx="100"
              cy="100"
              rx="80"
              ry="72"
              stroke="url(#yearRing)"
              strokeWidth="0.7"
              strokeDasharray="0.5 4.5"
              strokeLinecap="round"
              opacity="0.8"
            />
          </svg>

          {/* Pháo hoa vàng nhỏ phía sau chân số */}
          <svg
            viewBox="0 0 100 100"
            className="absolute bottom-[0.5cqw] left-[-3.5cqw] h-[22cqw] w-[22cqw] opacity-50"
            fill="none"
          >
            {Array.from({ length: 12 }, (_, i) => i * 30).map((deg, i) => {
              const rad = (deg * Math.PI) / 180;
              const co = Math.cos(rad);
              const si = Math.sin(rad);
              const r1 = i % 2 === 0 ? 30 : 20;
              const r2 = i % 2 === 0 ? 44 : 32;
              return (
                <g key={deg} stroke="#F8DC94" strokeLinecap="round">
                  <line x1={50 + co * 6} y1={50 + si * 6} x2={50 + co * r1} y2={50 + si * r1} strokeWidth="1.1" opacity="0.85" />
                  <line x1={50 + co * (r1 + 4)} y1={50 + si * (r1 + 4)} x2={50 + co * r2} y2={50 + si * r2} strokeWidth="0.9" opacity="0.55" />
                  {i % 2 === 0 && <circle cx={50 + co * (r2 + 3)} cy={50 + si * (r2 + 3)} r="1.2" fill="#FFE9A8" stroke="none" />}
                </g>
              );
            })}
            <circle cx="50" cy="50" r="2" fill="#FFF1C4" stroke="none" />
          </svg>

          {/* Vệt sáng vàng uốn lượn dưới chân số */}
          <svg
            viewBox="0 0 240 46"
            className="absolute -bottom-[0.5cqw] left-0 h-[10cqw] w-full overflow-visible"
            fill="none"
          >
            <defs>
              <linearGradient id="yearSwoosh" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#F6D88E" stopOpacity="0" />
                <stop offset="28%" stopColor="#FBE7A8" stopOpacity="0.95" />
                <stop offset="62%" stopColor="#E8A94F" stopOpacity="0.8" />
                <stop offset="100%" stopColor="#F6D88E" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              d="M4 36 C 62 12, 150 8, 236 26"
              stroke="url(#yearSwoosh)"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M24 43 C 84 25, 160 23, 224 37"
              stroke="url(#yearSwoosh)"
              strokeWidth="1"
              strokeLinecap="round"
              opacity="0.7"
            />
            <path
              d="M2 30 C 58 8, 140 5, 238 20"
              stroke="#FFF3C4"
              strokeWidth="0.9"
              strokeLinecap="round"
              strokeDasharray="0.2 5.5"
              opacity="0.65"
            />
          </svg>

          {/* Khối số 2027 xếp 2x2, đùn nổi 3D ánh kim */}
          <div
            className="font-display-tech relative z-10 grid h-full w-full place-content-center"
            style={{
              gridTemplateColumns: 'repeat(2, auto)',
              columnGap: '0.5cqw',
              rowGap: 0,
              fontSize: '27.5cqw',
              lineHeight: 0.78,
              fontWeight: 900,
              letterSpacing: '-0.03em',
              filter:
                'drop-shadow(0.25cqw 0.25cqw 0 #8C4716) drop-shadow(0.25cqw 0.25cqw 0 #854214) drop-shadow(0.25cqw 0.25cqw 0 #7C3B11) drop-shadow(0.25cqw 0.25cqw 0 #70340E) drop-shadow(0.25cqw 0.25cqw 0 #622B0B) drop-shadow(0.5cqw 1.1cqw 1.5cqw rgba(35,0,6,0.6))',
            }}
          >
            {['2', '0', '2', '7'].map((digit, idx) => (
              <span
                key={idx}
                style={{
                  display: 'inline-block',
                  paddingBottom: '0.03em',
                  background:
                    'linear-gradient(158deg, #FFFDEB 0%, #FFF2C4 16%, #F8DC94 34%, #E9B65A 52%, #CF8F36 66%, #F0CE80 82%, #FFF4CE 100%)',
                  WebkitBackgroundClip: 'text',
                  backgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  color: '#F6D88E',
                }}
              >
                {digit}
              </span>
            ))}
          </div>

          {/* Sao lấp lánh + bụi vàng trang trí */}
          <Sparkle style={{ left: '-1.5cqw', top: '1.5cqw' }} size="3.6cqw" delay="0s" />
          <Sparkle style={{ right: '0.5cqw', top: '0.2cqw' }} size="2.5cqw" delay="0.9s" />
          <Sparkle style={{ left: '0cqw', bottom: '8.5cqw' }} size="2.1cqw" delay="1.7s" />
          <Sparkle style={{ right: '-0.8cqw', bottom: '6.5cqw' }} size="3cqw" delay="0.5s" />
          <Sparkle style={{ left: '16cqw', top: '-1.4cqw' }} size="1.6cqw" delay="2.1s" />
          <Sparkle style={{ left: '46cqw', bottom: '3cqw' }} size="1.9cqw" delay="1.2s" />
          <Sparkle style={{ left: '1.5cqw', top: '38cqw' }} size="1.4cqw" delay="2.6s" />
          <span
            className="absolute h-[0.9cqw] w-[0.9cqw] rounded-full bg-[#FFF1C4] shadow-[0_0_1cqw_rgba(255,214,120,0.95)]"
            style={{ left: '43.5cqw', top: '9cqw', opacity: 0.85 }}
          />
          <span
            className="absolute h-[0.7cqw] w-[0.7cqw] rounded-full bg-[#FFE7A8] shadow-[0_0_0.9cqw_rgba(255,214,120,0.9)]"
            style={{ left: '40cqw', bottom: '12.5cqw', opacity: 0.75 }}
          />
          <span
            className="absolute h-[0.8cqw] w-[0.8cqw] rounded-full bg-[#FFF4CE] shadow-[0_0_1cqw_rgba(255,214,120,0.95)]"
            style={{ left: '4.5cqw', top: '22cqw', opacity: 0.8 }}
          />
          <span
            className="absolute h-[0.6cqw] w-[0.6cqw] rounded-full bg-[#FFE7A8] shadow-[0_0_0.8cqw_rgba(255,214,120,0.9)]"
            style={{ left: '33cqw', top: '2.5cqw', opacity: 0.7 }}
          />
          <span
            className="absolute h-[0.65cqw] w-[0.65cqw] rounded-full bg-[#FFF1C4] shadow-[0_0_0.8cqw_rgba(255,214,120,0.9)]"
            style={{ left: '47cqw', bottom: '19cqw', opacity: 0.65 }}
          />
        </div>

        {/* ===== Hình linh dương đỏ (góc phải dưới) ===== */}
        <img
          src={eventConfig.goatImage}
          alt=""
          aria-hidden="true"
          draggable={false}
          className="pointer-events-none absolute z-30 max-w-none select-none"
          style={{
            right: '-2.2cqw',
            bottom: '-7cqw',
            width: '48cqw',
            filter: 'drop-shadow(0 0.5cqw 1.4cqw rgba(35,0,6,0.45))',
          }}
        />

        {/* Dải ánh kim kết nối khối 2027 với linh dương */}
        <div
          className="pointer-events-none absolute bottom-0 left-0 z-40 h-[34cqw] w-full select-none overflow-hidden rounded-b-[3.2cqw]"
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 100 34"
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full"
            fill="none"
          >
            <defs>
              <linearGradient id="bridgeGold" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#F6D88E" stopOpacity="0" />
                <stop offset="18%" stopColor="#FBE7A8" stopOpacity="0.85" />
                <stop offset="46%" stopColor="#FFF6D8" stopOpacity="1" />
                <stop offset="76%" stopColor="#F3CE7E" stopOpacity="0.8" />
                <stop offset="100%" stopColor="#F6D88E" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="bridgeHalo" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#FFD98A" stopOpacity="0" />
                <stop offset="35%" stopColor="#FFC65C" stopOpacity="0.42" />
                <stop offset="65%" stopColor="#FFD98A" stopOpacity="0.26" />
                <stop offset="100%" stopColor="#FFD98A" stopOpacity="0" />
              </linearGradient>
              <filter id="bridgeBlur" x="-20%" y="-60%" width="140%" height="220%">
                <feGaussianBlur stdDeviation="0.5" />
              </filter>
            </defs>

            {/* Quầng sáng mềm chuyển tiếp từ chân số sang dải vàng của linh dương */}
            <path
              d="M35 27.2 C 41 27.4, 46 28.8, 49.2 30.8 C 50.6 31.8, 52 32.4, 54 32.3 C 59 32.1, 63 31.8, 68 31.1 C 72 30.6, 75 30.2, 79 30.1"
              stroke="url(#bridgeHalo)"
              strokeWidth="2.2"
              strokeLinecap="round"
              filter="url(#bridgeBlur)"
            />
            {/* Dải sáng chính nối 2027 với linh dương */}
            <path
              d="M35 27.2 C 41 27.4, 46 28.8, 49.2 30.8 C 50.6 31.8, 52 32.4, 54 32.3 C 59 32.1, 63 31.8, 68 31.1 C 72 30.6, 75 30.2, 79 30.1"
              stroke="url(#bridgeGold)"
              strokeWidth="0.65"
              strokeLinecap="round"
            />
            {/* Sợi chỉ ánh kim mảnh song hành */}
            <path
              d="M39 26.3 C 44 26.9, 47.8 28.7, 50.6 30.6 C 52.4 31.9, 54.8 33.1, 59 33.0 C 64 32.8, 68 31.8, 74 30.8"
              stroke="url(#bridgeGold)"
              strokeWidth="0.28"
              strokeLinecap="round"
              opacity="0.7"
            />
            {/* Bụi vàng toả dọc điểm nối */}
            <g fill="#FFF3C4">
              <circle cx="40.8" cy="28.7" r="0.28" opacity="0.85" />
              <circle cx="44.4" cy="28.6" r="0.22" opacity="0.7" />
              <circle cx="47.4" cy="30.2" r="0.32" opacity="0.9" />
              <circle cx="46.2" cy="31.5" r="0.2" opacity="0.65" />
              <circle cx="50.6" cy="32.4" r="0.26" opacity="0.8" />
              <circle cx="54.8" cy="32.5" r="0.34" opacity="0.9" />
              <circle cx="58.6" cy="31.9" r="0.24" opacity="0.75" />
              <circle cx="62.4" cy="31.3" r="0.28" opacity="0.8" />
              <circle cx="66.8" cy="30.5" r="0.22" opacity="0.65" />
              <circle cx="70.4" cy="29.8" r="0.26" opacity="0.7" />
              <circle cx="60.6" cy="30.2" r="0.2" opacity="0.6" />
            </g>
            <g fill="#FFD98A" filter="url(#bridgeBlur)">
              <circle cx="47.4" cy="30.2" r="0.55" opacity="0.6" />
              <circle cx="54.8" cy="32.5" r="0.6" opacity="0.65" />
              <circle cx="62.4" cy="31.3" r="0.5" opacity="0.55" />
            </g>
          </svg>

          {/* Sao lấp lánh nhấn điểm giao giữa 2027 và linh dương */}
          <Sparkle style={{ left: '49.4cqw', top: '28.8cqw' }} size="1.9cqw" delay="0.4s" />
          <Sparkle style={{ left: '57.4cqw', top: '29.2cqw' }} size="1.25cqw" delay="1.5s" />
        </div>
      </div>

      {/* Nút thao tác ngoài thiệp */}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
        <a
          href={eventConfig.mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF3D4] px-4 py-2 text-xs font-semibold text-[#7A101D] shadow-sm ring-1 ring-[#F3D58A]/70 transition-all hover:bg-white"
        >
          <MapPin className="h-3.5 w-3.5" />
          <span>Xem bản đồ</span>
          <ExternalLink className="h-3 w-3 opacity-60" />
        </a>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#F3D58A]/55 px-4 py-2 text-xs font-semibold text-[#FFF3D4] transition-all hover:bg-[#FFF3D4]/10"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Đóng thiệp</span>
        </button>
      </div>
      <p className="mt-3 text-center text-[11px] font-medium text-[#F7DFA8]/80">
        Trang phục: {eventConfig.dressCodeText}
      </p>
    </div>
  );
}
