import { useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { eventConfig } from './data/eventConfig';
import { parseInviteFromLocation } from './utils/inviteLink';
import AdminPage from './components/AdminPage';
import AmbientMusicButton from './components/AmbientMusicButton';
import Gallery from './components/Gallery';
import InviteExperience from './components/InviteExperience';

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

  // Trang chọn mẫu hiệu ứng: bật/tắt bằng chooseIntro trong eventConfig
  if (eventConfig.chooseIntro) {
    return (
      <MotionConfig reducedMotion="user">
        <Gallery recipient={initial.recipient} />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative flex min-h-screen min-h-dvh w-full flex-col overflow-x-hidden">
        <div className="absolute right-4 top-4 z-[55] sm:right-6 sm:top-5">
          <AmbientMusicButton />
        </div>

        <main className="relative flex w-full flex-1 flex-col">
          <InviteExperience
            isOpen={isOpen}
            onOpen={() => setIsOpen(true)}
            onClose={() => setIsOpen(false)}
            recipient={initial.recipient}
          />
        </main>
      </div>
    </MotionConfig>
  );
}
