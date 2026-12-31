import { useEffect } from 'react';
import { eventConfig } from '../data/eventConfig';

/**
 * Nhạc nền tự mở, không có nút. Đổi bài: thay file ghi ở eventConfig.musicUrl.
 * Trình duyệt chưa cho phát tiếng khi khách chưa chạm gì thì nhạc mở ở lần chạm đầu tiên.
 */
export default function BackgroundMusic() {
  useEffect(() => {
    if (!eventConfig.musicUrl) return undefined;
    const audio = new Audio(eventConfig.musicUrl);
    audio.loop = true;
    audio.volume = eventConfig.musicVolume ?? 0.5;

    const gestures = ['pointerup', 'touchend', 'click', 'keydown'];
    const off = () => gestures.forEach((g) => window.removeEventListener(g, start, true));
    let started = false;
    let gone = false;
    function start() {
      if (started) return;
      audio.play().then(() => {
        started = true;
        off();
        if (gone || document.hidden) audio.pause();
      }).catch(() => {});
    }
    gestures.forEach((g) => window.addEventListener(g, start, true));
    start();

    // Chuyển tab hoặc tắt màn hình thì ngừng, quay lại thì phát tiếp
    const onHide = () => {
      if (!started) return;
      if (document.hidden) audio.pause();
      else audio.play().catch(() => {});
    };
    document.addEventListener('visibilitychange', onHide);
    return () => {
      gone = true;
      off();
      document.removeEventListener('visibilitychange', onHide);
      audio.pause();
    };
  }, []);
  return null;
}
