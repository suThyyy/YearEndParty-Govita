import { eventConfig } from '../data/eventConfig';

/**
 * Hiển thị logo Govita nền trong suốt (/logo.png) thoáng trên mọi nền:
 * - 'watermark': logo gốc giữ nguyên màu, không khung/nền, bóng đổ nhẹ để chìm vào nền đỏ
 * - 'glow': pill kem phía sau (giữ lại cho tương thích)
 * - 'light': hiển thị trực tiếp
 */
export default function GovitaLogo({ variant = 'light', className = 'h-14 sm:h-20' }) {
  if (variant === 'watermark') {
    return (
      <img
        src={eventConfig.logoUrl}
        alt={eventConfig.brandName}
        className={`${className} w-auto object-contain select-none`}
        style={{
          opacity: 0.96,
          filter:
            'saturate(1.2) brightness(1.04) drop-shadow(0 1px 1.2px rgba(40,0,8,0.55)) drop-shadow(0 -1px 0.5px rgba(255,255,255,0.14))',
        }}
      />
    );
  }

  if (variant === 'glow') {
    return (
      <div className="relative inline-flex items-center justify-center">
        <span className="pointer-events-none absolute -inset-x-5 -inset-y-1.5 rounded-full bg-[#FDF8F0]/92 shadow-[0_2px_12px_rgba(0,0,0,0.12)] ring-1 ring-[#D4AF37]/50" />
        <img
          src={eventConfig.logoUrl}
          alt={eventConfig.brandName}
          className={`relative ${className} w-auto object-contain`}
        />
      </div>
    );
  }

  return (
    <img
      src={eventConfig.logoUrl}
      alt={eventConfig.brandName}
      className={`${className} w-auto object-contain`}
    />
  );
}
