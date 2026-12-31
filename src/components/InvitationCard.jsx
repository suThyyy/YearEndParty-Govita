import { ExternalLink, MapPin, RotateCcw } from 'lucide-react';
import { eventConfig } from '../data/eventConfig';
import LivingRam from '../ram/LivingRam';
import GovitaLogo from './GovitaLogo';
import { CircuitTrace, LightRibbon, NetworkCorner } from './KeyVisual';

/** Khối số năm xếp 2x2, chữ ánh kim xanh dương chuyển ngọc, viền trắng, đùn nổi nhẹ */
function YearBlock({ year }) {
  const rows = [year.slice(0, 2), year.slice(2)];
  const text = (props, key) => (
    <g key={key} {...props}>
      {rows.map((row, i) => (
        <text key={i} x="42" y={218 + i * 212} textLength="392" lengthAdjust="spacingAndGlyphs">
          {row}
        </text>
      ))}
    </g>
  );
  return (
    <svg
      viewBox="0 0 480 460"
      aria-hidden="true"
      className="font-display-tech pointer-events-none absolute z-20 select-none overflow-visible"
      style={{ left: '4.5cqw', bottom: '11.5cqw', width: '46cqw', fontSize: 282, fontWeight: 900 }}
    >
      <defs>
        <linearGradient id="yearFill" gradientUnits="userSpaceOnUse" x1="40" y1="40" x2="430" y2="430">
          <stop offset="0" stopColor="#174f9f" />
          <stop offset="0.24" stopColor="#1f66bd" />
          <stop offset="0.42" stopColor="#3aa3e0" />
          <stop offset="0.55" stopColor="#2384c6" />
          <stop offset="0.76" stopColor="#35b5bd" />
          <stop offset="1" stopColor="#4fd0c0" />
        </linearGradient>
        <linearGradient id="yearSide" gradientUnits="userSpaceOnUse" x1="40" y1="40" x2="430" y2="430">
          <stop offset="0" stopColor="#8db9dd" />
          <stop offset="1" stopColor="#8fd3cd" />
        </linearGradient>
        <linearGradient id="yearGloss" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="212" spreadMethod="repeat">
          <stop offset="0.1" stopColor="#fff" stopOpacity="0.32" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.04" />
          <stop offset="0.51" stopColor="#0d3478" stopOpacity="0.12" />
          <stop offset="1" stopColor="#0d3478" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g style={{ filter: 'drop-shadow(0 12px 14px rgba(27,87,171,0.28))' }}>
        {[10, 8, 6, 4, 2].map((d) =>
          text({ transform: `translate(${d} ${d})`, fill: 'url(#yearSide)', stroke: 'url(#yearSide)', strokeWidth: 12, strokeLinejoin: 'round' }, d),
        )}
      </g>
      {text({ fill: '#fff', stroke: '#fff', strokeWidth: 12, strokeLinejoin: 'round' }, 'edge')}
      {text({ fill: 'url(#yearFill)' }, 'fill')}
      {text({ fill: 'url(#yearGloss)' }, 'gloss')}
    </svg>
  );
}

/** Nét nhịp tim trong logo, kéo dài thành đường nối từ mép thiệp, qua chân số, tới linh dương */
function PulseLine() {
  return (
    <svg
      viewBox="0 0 1000 200"
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 z-10 w-full"
      fill="none"
      strokeWidth="6.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <defs>
        <linearGradient id="pulse" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="640" y2="0">
          <stop offset="0" stopColor="#a9d6f0" />
          <stop offset="0.4" stopColor="#2f97da" />
          <stop offset="1" stopColor="#3dbfb3" />
        </linearGradient>
      </defs>
      <path
        className="pulse-draw"
        pathLength="1"
        stroke="url(#pulse)"
        d="M-10 126 H188 Q200 126 205 117 L217 94 Q225 80 232 95 L261 168 Q268 184 275 168 L292 122 Q297 112 308 112 H352 Q362 112 367 120 L372 129 Q377 138 388 138 H584"
      />
      <g className="pulse-node" stroke="url(#pulse)" strokeWidth="6">
        <path d="M470 138 L500 168 H540" />
        <circle cx="596" cy="138" r="10" fill="#fff" />
        <circle cx="552" cy="168" r="8" fill="#3dbfb3" />
      </g>
    </svg>
  );
}

/**
 * Thiệp "Thư Mời" theo key visual Govita: nền pastel, chữ ánh kim xanh.
 * Phần dưới: số năm cỡ lớn (trái), linh dương xanh (phải), nối nhau bằng nét nhịp tim của logo.
 */
export default function InvitationCard({ recipient, onClose }) {
  const { hour, dayMonth, year } = eventConfig.timeParts || {
    hour: '18:00',
    dayMonth: '18.01',
    year: '2027',
  };

  const name = (recipient?.name || '').trim();
  const title = (recipient?.title || '').trim();
  const nameFontSize = name.length > 34 ? 'max(12px, 2.7cqw)' : name.length > 20 ? 'max(13px, 2.95cqw)' : 'max(14px, 3.8cqw)';
  const titleFontSize = title.length > 45 ? 'max(11px, 2.2cqw)' : 'max(11.5px, 2.45cqw)';

  return (
    <div className="stage-card mx-auto w-full">
      <div
        className="letter-card kv-backdrop relative w-full overflow-hidden rounded-[3.2cqw] text-center shadow-[0_30px_70px_-26px_rgba(27,87,171,0.55)] ring-1 ring-white"
        style={{ minHeight: '124.4cqw' }}
      >
        <LightRibbon className="absolute -left-[6cqw] -top-[3cqw] h-[34cqw] w-[70cqw]" />
        <NetworkCorner
          className="absolute right-0 top-0 h-[46cqw] w-[46cqw]"
          style={{ transform: 'scaleX(-1)' }}
        />

        {/* ===== Nội dung chữ ===== */}
        <div
          className="relative z-10 flex flex-col items-center"
          style={{ padding: '5.2cqw 9cqw 58cqw' }}
        >
          <GovitaLogo className="h-[7.6cqw]" />

          <h1
            className="kv-outline font-display-tech uppercase"
            style={{
              marginTop: '1.6cqw',
              fontSize: 'max(25px, 9.4cqw)',
              lineHeight: 1.16,
              fontWeight: 800,
              letterSpacing: '0.01em',
            }}
          >
            <span className="kv-metal">{eventConfig.letterTitle}</span>
          </h1>

          <p
            className="flex items-center justify-center gap-[2cqw]"
            style={{ marginTop: '0.6cqw', fontSize: 'max(11px, 2.65cqw)', lineHeight: 1.35, fontWeight: 600, color: '#2769ab' }}
          >
            <CircuitTrace className="w-[10cqw] shrink-0" />
            <span className="whitespace-nowrap">{eventConfig.letterSubtitle}</span>
            <CircuitTrace flip className="w-[10cqw] shrink-0" />
          </p>

          {/* Kính gửi khách mời */}
          <div style={{ marginTop: '3.4cqw', width: '80cqw' }}>
            <p style={{ fontSize: nameFontSize, lineHeight: 1.28, color: 'var(--color-gv-ink)', fontWeight: 500 }}>
              {eventConfig.greetingPrefix}{' '}
              <span style={{ fontWeight: 600 }}>{name}</span>,
            </p>
            {title && (
              <p
                style={{
                  marginTop: '0.5cqw',
                  fontSize: titleFontSize,
                  lineHeight: 1.3,
                  color: 'var(--color-gv-slate)',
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
              width: '76cqw',
              fontSize: 'max(11.5px, 2.5cqw)',
              lineHeight: 1.58,
              color: 'var(--color-gv-ink)',
            }}
          >
            {eventConfig.invitationText}
          </p>

          {/* Lời chúc */}
          <p
            style={{
              marginTop: '3.2cqw',
              fontSize: 'max(11.5px, 2.55cqw)',
              lineHeight: 1.3,
              color: 'var(--color-gv-ink)',
            }}
          >
            {eventConfig.wishIntro}
          </p>
          <p
            className="font-display-tech flex flex-wrap justify-center uppercase"
            style={{
              marginTop: '1.6cqw',
              maxWidth: '80cqw',
              fontSize: 'max(10.5px, 2.55cqw)',
              lineHeight: 1.3,
              fontWeight: 700,
              letterSpacing: '0.02em',
              color: 'var(--color-gv-royal)',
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
              width: '80cqw',
              paddingTop: '2.2cqw',
              borderTop: '1px solid rgba(47, 151, 218, 0.4)',
            }}
          >
            <p
              className="font-display-tech uppercase"
              style={{
                fontSize: 'max(11px, 2.5cqw)',
                lineHeight: 1.35,
                fontWeight: 700,
                letterSpacing: '0.03em',
                color: 'var(--color-gv-royal)',
              }}
            >
              Tất Niên Govita {year} · <span className="whitespace-nowrap">{hour} – 22:00</span>
            </p>
            <p style={{ marginTop: '0.8cqw', fontSize: 'max(11.5px, 2.4cqw)', lineHeight: 1.4, color: 'var(--color-gv-ink)' }}>
              {eventConfig.weekday}, {dayMonth.replace('.', '/')}/{year} · {eventConfig.venueName}
            </p>
            <p
              className="underline-offset-[0.35cqw] group-hover:underline"
              style={{ marginTop: '0.4cqw', fontSize: 'max(11px, 2.25cqw)', lineHeight: 1.4, color: 'var(--color-gv-slate)' }}
            >
              {eventConfig.venueAddress}
            </p>
          </a>
        </div>

        <YearBlock year={eventConfig.letterYear} />
        <PulseLine />

        <LivingRam
          energy={0.6}
          className="pointer-events-none z-30"
          style={{ position: 'absolute', right: '-1.6cqw', bottom: 0, width: '49cqw' }}
        />
      </div>

      {/* Nút thao tác ngoài thiệp */}
      <div className="card-tools mt-4 flex flex-wrap items-center justify-center gap-2.5">
        <a
          href={eventConfig.mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full bg-gv-royal px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#164a94]"
        >
          <MapPin className="h-3.5 w-3.5" />
          <span>Xem bản đồ</span>
          <ExternalLink className="h-3 w-3 opacity-60" />
        </a>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white/80 px-5 py-2.5 text-sm font-semibold text-gv-royal ring-1 ring-gv-azure/40 transition-colors hover:bg-white"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Đóng thiệp</span>
        </button>
      </div>
      <p className="card-tools mt-3 text-center text-[13px] font-medium text-gv-slate">
        Trang phục: {eventConfig.dressCodeText}
      </p>
    </div>
  );
}
