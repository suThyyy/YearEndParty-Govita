import { eventConfig } from '../data/eventConfig';

/** Logo Govita nguyên bản, đặt trực tiếp trên nền sáng */
export default function GovitaLogo({ className = 'h-14 sm:h-20', style }) {
  return (
    <img
      src={eventConfig.logoUrl}
      alt={eventConfig.brandName}
      className={`${className} w-auto select-none object-contain`}
      style={style}
    />
  );
}

/** Riêng biểu tượng (lá + nhịp tim), lấy từ chính file logo và tô một màu */
export function GovitaMark({ size = 32, color = '#fff', className = '' }) {
  // Biểu tượng chiếm 0–168px chiều ngang của logo 482 x 189px
  const mask = `url("${eventConfig.logoUrl}")`;
  const maskSize = `${(size * 482) / 189}px ${size}px`;
  return (
    <span
      aria-hidden="true"
      className={`block ${className}`}
      style={{
        width: (size * 168) / 189,
        height: size,
        background: color,
        WebkitMaskImage: mask,
        maskImage: mask,
        WebkitMaskSize: maskSize,
        maskSize,
        WebkitMaskRepeat: 'no-repeat',
        maskRepeat: 'no-repeat',
      }}
    />
  );
}
