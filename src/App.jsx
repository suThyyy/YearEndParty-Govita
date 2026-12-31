import { useEffect, useState } from 'react';
import { eventConfig } from './data/eventConfig';
import { parseInviteFromLocation } from './utils/inviteLink';
import AdminPage from './components/AdminPage';
import AmbientMusicButton from './components/AmbientMusicButton';
import BokehBackground from './components/BokehBackground';
import EnvelopeStage from './components/EnvelopeStage';

function getBasePath() {
  const base = (import.meta.env.BASE_URL || '/').trim();
  if (!base || base === '/') return '/';
  return base.endsWith('/') ? base : `${base}/`;
}

function stripBasePath(pathname) {
  const raw = pathname || '/';
  const base = getBasePath();
  if (base !== '/' && raw.startsWith(base.slice(0, -1))) {
    const rest = raw.slice(base.length - 1);
    return rest || '/';
  }
  return raw;
}

function isAdminPath(pathname) {
  const normalized = stripBasePath(pathname).replace(/\/+$/, '').toLowerCase() || '/';
  return normalized === '/admin' || normalized === '/quan-ly';
}

export default function App() {
  const [pathname, setPathname] = useState(() => window.location.pathname);
  const [initial] = useState(() => parseInviteFromLocation(window.location));
  const [isOpen, setIsOpen] = useState(false);

  const isAdminRoute = isAdminPath(pathname);

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    document.title = isAdminRoute
      ? `Quản Lý & Tạo Link — ${eventConfig.eventTitle}`
      : `${eventConfig.eventTitle} — Thư Mời Tất Niên 2027`;
  }, [isAdminRoute]);

  if (isAdminRoute) {
    return (
      <AdminPage
        onNavigateHome={() => {
          window.history.pushState({}, '', getBasePath());
          setPathname(getBasePath());
        }}
      />
    );
  }

  return (
    <div className="relative flex min-h-screen min-h-dvh w-full flex-col overflow-x-hidden bg-gradient-to-br from-[#5E0612] via-[#7E0A1B] to-[#4A040D] transition-colors duration-700">
      {/* Ambient Lighting đỏ – vàng ấm */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-[#D4AF37]/14 blur-[110px]" />
        <div className="absolute -right-24 top-1/4 h-96 w-96 rounded-full bg-[#C2182B]/25 blur-[110px]" />
        <div className="absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-[#F0D983]/10 blur-[100px]" />
      </div>

      <BokehBackground />

      {/* Top Utility Bar */}
      <header className="relative z-30 mx-auto flex w-full max-w-5xl shrink-0 items-center justify-between px-4 pt-4 sm:px-6 sm:pt-5">
        <div className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-[11px] font-medium text-[#5E0612] ring-1 ring-[#F3D58A]/40 backdrop-blur-md">
          <span className="h-1.5 w-1.5 rounded-full bg-[#D4AF37]" />
          <span>Govita YEP 2026</span>
        </div>

        <AmbientMusicButton />
      </header>

      {/* Main Centered Invitation Stage */}
      <main className="relative z-20 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-3 pb-3 pt-2 sm:px-6 sm:pb-5">
        <EnvelopeStage
          isOpen={isOpen}
          onOpen={() => setIsOpen(true)}
          onClose={() => setIsOpen(false)}
          recipient={initial.recipient}
        />
      </main>
    </div>
  );
}
