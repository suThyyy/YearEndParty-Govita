import { GovitaMark } from './GovitaLogo';

/** Các lớp của phong bì, tách rời để nắp lật và thiệp rút ra được từ bên trong */
const FOLD = '#b5d2e6';

export const EnvelopeBack = () => (
  <svg viewBox="0 0 640 400" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id="eLining" x1="0" y1="0" x2="1" y2="0.4">
        <stop offset="0" stopColor="#1b57ab" />
        <stop offset="0.55" stopColor="#2f97da" />
        <stop offset="1" stopColor="#3dbfb3" />
      </linearGradient>
    </defs>
    <rect width="640" height="400" rx="12" fill="url(#eLining)" />
    <path d="M0 12 Q0 0 12 0 H628 Q640 0 640 12 V60 H0Z" fill="#0d3478" opacity="0.18" />
  </svg>
);

export const EnvelopeFront = () => (
  <svg className="env-pocket" viewBox="0 0 640 400" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id="eL" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#e2f3f5" />
        <stop offset="1" stopColor="#f6fbfd" />
      </linearGradient>
      <linearGradient id="eR" x1="1" y1="0" x2="0" y2="0">
        <stop offset="0" stopColor="#dcedf8" />
        <stop offset="1" stopColor="#f4fafd" />
      </linearGradient>
      <linearGradient id="eF" x1="0" y1="1" x2="1" y2="0.6">
        <stop offset="0" stopColor="#e6f5f8" />
        <stop offset="0.5" stopColor="#ffffff" />
        <stop offset="1" stopColor="#dff0fa" />
      </linearGradient>
    </defs>
    <g stroke={FOLD}>
      <path d="M0 0 L322 214 L0 400Z" fill="url(#eL)" />
      <path d="M640 0 L318 214 L640 400Z" fill="url(#eR)" />
      <path d="M0 400 L308 194 Q320 186 332 194 L640 400Z" fill="url(#eF)" strokeWidth="1.2" />
      <rect x="0.5" y="0.5" width="639" height="399" rx="12" fill="none" />
    </g>
  </svg>
);

export const EnvelopeFlap = () => (
  <>
    <svg className="flap-out" viewBox="0 0 640 236" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="eFlap" x1="0" y1="0" x2="1" y2="0.35">
          <stop offset="0" stopColor="#d6eef2" />
          <stop offset="0.45" stopColor="#f7fcff" />
          <stop offset="1" stopColor="#c5e2f5" />
        </linearGradient>
        <linearGradient id="eEdge" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#3dbfb3" />
          <stop offset="0.5" stopColor="#2f97da" />
          <stop offset="1" stopColor="#1b57ab" />
        </linearGradient>
      </defs>
      <path d="M0 12 Q0 0 12 0 H628 Q640 0 640 12 L332 226 Q320 234 308 226Z" fill="url(#eFlap)" />
      <path d="M0 12 L308 226 Q320 234 332 226 L640 12" fill="none" stroke="url(#eEdge)" strokeWidth="2.6" />
    </svg>
    <svg className="flap-in" viewBox="0 0 640 236" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 12 Q0 0 12 0 H628 Q640 0 640 12 L332 226 Q320 234 308 226Z" fill="url(#eLining)" />
      <path d="M0 12 L308 226 Q320 234 332 226 L640 12" fill="none" stroke="#d9f0fb" strokeWidth="3" />
    </svg>
  </>
);

export const EnvelopeFace = () => (
  <span className="env-text">
    <b>Thư mời Tất Niên</b>
    <span>Xuân Đinh Mùi 2027</span>
  </span>
);

export const EnvelopeSeal = () => (
  <span className="env-seal">
    <span>
      <GovitaMark size={36} color="linear-gradient(160deg, #ffffff, #cfe9f7)" />
    </span>
  </span>
);

/** Phong bì đóng, dùng khi linh dương đang ngậm */
export default function Envelope() {
  return (
    <span className="env">
      <span className="env-layer"><EnvelopeBack /></span>
      <span className="env-layer"><EnvelopeFront /></span>
      <span className="env-layer env-flap"><span className="env-hinge"><EnvelopeFlap /></span></span>
      <span className="env-layer"><EnvelopeFace /><EnvelopeSeal /></span>
    </span>
  );
}
