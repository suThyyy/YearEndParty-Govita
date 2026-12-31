import { useEffect, useState } from 'react';
import { MonitorSmartphone, RotateCcw } from 'lucide-react';
import { INTROS } from '../goat3d/directors';
import AmbientMusicButton from './AmbientMusicButton';
import InviteExperience from './InviteExperience';

const fromHash = () => Math.max(0, Math.min(INTROS.length - 1, Number(window.location.hash.match(/^#mau-(\d)$/)?.[1] || 1) - 1));

/** Trang chọn mẫu: đổi kiểu xuất hiện, xem lại, và xem bản điện thoại ngay trên máy tính */
export default function Gallery({ recipient }) {
  const [index, setIndex] = useState(fromHash);
  const [round, setRound] = useState(0);
  const [phone, setPhone] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [wideScreen, setWideScreen] = useState(() => window.innerWidth >= window.innerHeight * 1.3);

  useEffect(() => {
    const onHash = () => (setIsOpen(false), setIndex(fromHash()));
    const onSize = () => setWideScreen(window.innerWidth >= window.innerHeight * 1.3);
    window.addEventListener('hashchange', onHash);
    window.addEventListener('resize', onSize);
    return () => {
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('resize', onSize);
    };
  }, []);

  const show = (i) => {
    setIsOpen(false);
    setIndex(i);
    setRound((n) => n + 1);
    window.history.replaceState(null, '', `#mau-${i + 1}`);
  };
  const intro = INTROS[index];
  const tall = phone || !wideScreen;

  return (
    <div className={`gallery ${phone ? 'is-phone' : ''}`}>
      <div className="gallery-view">
        <div className="absolute right-4 top-4 z-30">
          <AmbientMusicButton />
        </div>
        <InviteExperience
          key={`${intro.id}-${round}-${phone}`}
          intro={intro.id}
          isOpen={isOpen}
          onOpen={() => setIsOpen(true)}
          onClose={() => setIsOpen(false)}
          recipient={recipient}
        />
      </div>
      <nav className="picker" aria-label="Chọn mẫu hiệu ứng">
        <div className="picker-list">
          {INTROS.map((it, i) => (
            <button key={it.id} type="button" aria-pressed={i === index} aria-label={`Mẫu ${i + 1}: ${it.name}`} onClick={() => show(i)}>
              {i + 1}
              <span>. {it.name}</span>
            </button>
          ))}
        </div>
        <p className="picker-note">
          <b>{intro.name}</b>
          {tall ? intro.tall : intro.wide}
        </p>
        <div className="picker-tools">
          <button type="button" className="picker-device" aria-pressed={phone} onClick={() => (setIsOpen(false), setPhone((v) => !v))}>
            <MonitorSmartphone size={18} className="mr-2 inline" />
            {phone ? 'Xem bản màn rộng' : 'Xem bản điện thoại'}
          </button>
          <button type="button" onClick={() => show(index)}>
            <RotateCcw size={17} className="mr-2 inline" />
            Xem lại
          </button>
        </div>
      </nav>
    </div>
  );
}
