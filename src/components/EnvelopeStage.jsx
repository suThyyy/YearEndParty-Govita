import { AnimatePresence, motion } from 'framer-motion';
import GovitaLogo from './GovitaLogo';
import InvitationCard from './InvitationCard';
import WaxSeal from './WaxSeal';

const GOLD = '#E7C45B';
const EASE_OUT = [0.22, 1, 0.36, 1];
const EASE_SOFT = [0.16, 1, 0.3, 1];

const SPARKLES = [
  { x: -120, y: -145, size: 9, delay: 0.52, dur: 0.9 },
  { x: -60, y: -185, size: 7, delay: 0.56, dur: 0.85 },
  { x: -10, y: -205, size: 11, delay: 0.5, dur: 1.0 },
  { x: 50, y: -190, size: 8, delay: 0.58, dur: 0.85 },
  { x: 115, y: -150, size: 9, delay: 0.54, dur: 0.95 },
  { x: -145, y: -95, size: 6, delay: 0.62, dur: 0.8 },
  { x: 145, y: -100, size: 6, delay: 0.64, dur: 0.8 },
  { x: 0, y: -225, size: 6, delay: 0.66, dur: 0.9 },
];

function GoldBurst() {
  return (
    <div className="pointer-events-none absolute left-1/2 top-[14%] z-40 -translate-x-1/2">
      <motion.div
        initial={{ opacity: 0, scale: 0.4 }}
        animate={{ opacity: [0, 0.65, 0], scale: [0.4, 1.1, 1.45] }}
        transition={{ duration: 0.9, delay: 0.42, ease: 'easeOut' }}
        className="absolute left-1/2 top-0 h-36 w-60 -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(255,236,170,0.9) 0%, rgba(255,214,110,0.45) 28%, rgba(255,170,80,0.14) 55%, transparent 72%)',
        }}
      />
      {SPARKLES.map((s, i) => (
        <motion.span
          key={i}
          initial={{ opacity: 0, x: 0, y: 0, scale: 0.5 }}
          animate={{ opacity: [0, 1, 0], x: s.x, y: s.y, scale: [0.5, 1, 0.35] }}
          transition={{ duration: s.dur, delay: s.delay, ease: 'easeOut' }}
          className="absolute left-0 top-0 block"
          style={{
            width: s.size,
            height: s.size,
            marginLeft: -s.size / 2,
            marginTop: -s.size / 2,
            background:
              i % 3 === 0
                ? 'radial-gradient(circle, #FFF9D8 0%, #F7D77A 60%, #D8A93A 100%)'
                : 'linear-gradient(180deg, #FFF6C9 0%, #F0C96A 100%)',
            borderRadius: i % 2 === 0 ? '999px' : '2px',
            boxShadow: '0 0 8px rgba(255, 220, 120, 0.8)',
            willChange: 'transform, opacity',
          }}
        />
      ))}
    </div>
  );
}

function EnvelopeGraphic({ flapOpen = false, showFront = true, onOpen }) {
  return (
    <div className="group relative min-h-[260px] w-full overflow-hidden rounded-xl border-2 border-[#E7C45B]/75 bg-gradient-to-br from-[#9E1428] via-[#8C0F22] to-[#6F0716] shadow-[0_24px_50px_-12px_rgba(0,0,0,0.55)] sm:aspect-[16/10] sm:h-full sm:min-h-0">
      {/* Inner lining */}
      <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-[#E7C45B] to-[#B88E2A]" />
      <div className="texture-linen pointer-events-none absolute inset-0 opacity-30" />

      {!flapOpen && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-y-6 -left-1/3 w-1/3 rotate-[18deg]"
          style={{
            background:
              'linear-gradient(90deg, transparent, rgba(255,244,200,0.0) 20%, rgba(255,244,200,0.22) 50%, rgba(255,244,200,0.0) 80%, transparent)',
            willChange: 'transform',
          }}
          animate={{ x: ['0%', '420%'] }}
          transition={{ duration: 4.4, repeat: Infinity, ease: 'linear', repeatDelay: 1.8 }}
        />
      )}

      {/* Fold lines */}
      <svg viewBox="0 0 680 425" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full">
        <polygon points="0,0 340,212 0,425" fill="#941226" stroke={GOLD} strokeWidth="0.8" opacity="0.95" />
        <polygon points="680,0 340,212 680,425" fill="#9E1628" stroke={GOLD} strokeWidth="0.8" opacity="0.95" />
        <polygon points="0,425 340,185 680,425" fill="#A81A2C" stroke={GOLD} strokeWidth="1" opacity="0.95" />
      </svg>

      {/* Flap */}
      <motion.div
        initial={false}
        animate={flapOpen ? { rotateX: -175 } : { rotateX: 0 }}
        transition={{ duration: 0.75, ease: EASE_OUT }}
        className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[54%]"
        style={{ transformOrigin: '50% 0%', transformStyle: 'preserve-3d', willChange: 'transform' }}
      >
        <svg viewBox="0 0 680 230" preserveAspectRatio="none" className="h-full w-full drop-shadow-[0_4px_8px_rgba(40,0,8,0.35)]">
          <polygon points="0,0 680,0 340,220" fill="#A4182B" stroke={GOLD} strokeWidth="1.4" />
          <defs>
            <linearGradient id="flapGradMain" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="white" stopOpacity="0.14" />
              <stop offset="100%" stopColor="black" stopOpacity="0.08" />
            </linearGradient>
          </defs>
          <polygon points="0,0 680,0 340,220" fill="url(#flapGradMain)" />
        </svg>
      </motion.div>

      {/* Corners */}
      <span className="pointer-events-none absolute left-2 top-2 z-30 h-4 w-4 border-l border-t border-[#F3D58A]/60" />
      <span className="pointer-events-none absolute right-2 top-2 z-30 h-4 w-4 border-r border-t border-[#F3D58A]/60" />
      <span className="pointer-events-none absolute bottom-2 left-2 z-30 h-4 w-4 border-b border-l border-[#F3D58A]/60" />
      <span className="pointer-events-none absolute bottom-2 right-2 z-30 h-4 w-4 border-b border-r border-[#F3D58A]/60" />

      {/* Front content (đặt trên nắp flap để logo/tiêu đề không bị che) */}
      <motion.div
        initial={false}
        animate={showFront ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.97 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
        className="absolute inset-0 z-30 flex flex-col items-center justify-center px-4 py-3 sm:px-7 sm:py-4"
        style={{ willChange: 'transform, opacity' }}
      >
        <div className="absolute inset-x-0 top-3 flex flex-col items-center gap-1 sm:top-4">
          <GovitaLogo variant="watermark" className="h-9 sm:h-12 md:h-14" />
          <span
            className="text-[9px] font-bold uppercase tracking-[0.18em] sm:text-[11px]"
            style={{ color: '#FBE08A', textShadow: '0 1px 6px rgba(40,0,8,0.55)' }}
          >
            Thư Mời Tất Niên Đinh Mùi 2027
          </span>
        </div>

        <div className="flex flex-col items-center gap-1.5">
          <motion.div
            animate={!flapOpen ? { y: [0, -2, 0], scale: [1, 1.012, 1] } : { y: 0, scale: 1 }}
            transition={!flapOpen ? { duration: 2.4, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.2 }}
            style={{ willChange: 'transform' }}
          >
            <WaxSeal
              onClick={(e) => {
                e.stopPropagation();
                onOpen?.();
              }}
            />
          </motion.div>
          <motion.span
            animate={!flapOpen ? { opacity: [0.72, 1, 0.72] } : { opacity: 0 }}
            transition={!flapOpen ? { duration: 1.8, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.2 }}
            className="text-[10px] tracking-wide text-[#F5EFD0]/90 sm:text-[11px]"
          >
            Chạm để mở thiệp
          </motion.span>
        </div>
      </motion.div>
    </div>
  );
}

/**
 * Chuyển cảnh liền mạch: phong bì mở nắp -> thiệp rút lên -> phong bì lùi xuống.
 */
export default function EnvelopeStage({ isOpen, onOpen, onClose, recipient }) {
  return (
    <div className="relative flex w-full flex-col items-center justify-center py-1 sm:py-2">
      <AnimatePresence mode="wait" initial={false}>
        {!isOpen ? (
          <motion.div
            key="envelope-closed"
            initial={{ opacity: 0, y: 16, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 1, scale: 1, y: 0, transition: { duration: 0.05 } }}
            transition={{ duration: 0.5, ease: EASE_OUT }}
            className="perspective-1600 relative min-h-[260px] w-[92vw] max-w-[640px] select-none sm:aspect-[16/10] sm:min-h-0"
          >
            <motion.div
              animate={{ scaleX: [1, 1.03, 1], opacity: [0.32, 0.42, 0.32] }}
              transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
              className="pointer-events-none absolute -bottom-4 left-1/2 h-8 w-3/4 -translate-x-1/2 rounded-full bg-black/35 blur-xl"
            />
            <motion.div
              onClick={onOpen}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onOpen();
                }
              }}
              aria-label="Mở thư mời Tất Niên Govita"
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.996 }}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              className="h-full w-full cursor-pointer"
            >
              <EnvelopeGraphic flapOpen={false} showFront onOpen={onOpen} />
            </motion.div>
          </motion.div>
        ) : (
          <motion.div
            key="envelope-opening"
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.2 } }}
            className="perspective-1600 relative w-[92vw] max-w-[640px]"
          >
            <GoldBurst />

            <div className="relative mx-auto w-full">
              {/* Envelope pocket - same envelope, opens then slides down away */}
              <motion.div
                initial={{ opacity: 1, y: 0, scale: 1 }}
                animate={{ opacity: [1, 1, 0], y: [0, 0, 70], scale: [1, 1, 0.96] }}
                transition={{ duration: 1.0, delay: 0.4, times: [0, 0.35, 1], ease: EASE_OUT }}
                className="pointer-events-none absolute left-1/2 top-0 z-10 min-h-[260px] w-full max-w-[640px] -translate-x-1/2 sm:aspect-[16/10] sm:min-h-0"
                style={{ willChange: 'transform, opacity' }}
              >
                <EnvelopeGraphic flapOpen showFront={false} />
              </motion.div>

              {/* Soft glow behind card */}
              <motion.div
                initial={{ opacity: 0, scale: 0.85, y: 30 }}
                animate={{ opacity: [0, 0.55, 0.2], scale: [0.85, 1.02, 1], y: [30, -6, 0] }}
                transition={{ duration: 0.9, delay: 0.35, ease: 'easeOut' }}
                className="pointer-events-none absolute left-1/2 top-[16%] z-10 h-56 w-[78%] -translate-x-1/2 rounded-full"
                style={{
                  background:
                    'radial-gradient(ellipse at center, rgba(255,228,140,0.42) 0%, rgba(255,190,90,0.2) 35%, transparent 72%)',
                  willChange: 'transform, opacity',
                }}
              />

              {/* Card rises out */}
              <motion.div
                initial={{ y: 140, opacity: 0, scale: 0.965 }}
                animate={{ y: 0, opacity: 1, scale: 1 }}
                transition={{ duration: 0.9, delay: 0.35, ease: EASE_SOFT }}
                className="relative z-20 mx-auto w-full max-w-[600px]"
                style={{ transformOrigin: '50% 85%', willChange: 'transform, opacity' }}
              >
                <InvitationCard recipient={recipient} onClose={onClose} />
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
