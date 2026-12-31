import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Monitor, RotateCcw, Smartphone } from 'lucide-react';
import { INTROS } from '../goat3d/directors';
import { eventConfig } from '../data/eventConfig';
import AmbientMusicButton from './AmbientMusicButton';
import InviteExperience from './InviteExperience';
import './gallery.css';

const models = [
  { id: 'jade', name: 'Ngọc lam', file: 'jade-head.png' },
  { id: 'original', name: 'Bản gốc', file: 'goat3d-head.png' },
  { id: 'ibex', name: 'Dê núi', file: 'ibex-head.png' },
];
const short = ['Hộ mệnh', 'Từ trên trời', 'Nước đại', 'Tụ sáng', 'Hiện sẵn'];

function readSelection() {
  const [, n, id] = location.hash.match(/^#mau-([1-5])(?:-([a-z]+))?$/) || [];
  // Preserve old #mau-1 ... #mau-5 bookmarks, including the original ram portrait.
  const model = models.find(m => m.id === id)?.id ??
    (n ? (n === '5' ? 'jade' : 'original') : (eventConfig.goatModel ?? 'jade'));
  return { index: n ? Number(n) - 1 : 0, model };
}

export default function Gallery({ recipient }) {
  const [{index, model}, setSelection] = useState(readSelection);
  const [round, setRound] = useState(0);
  const [phone, setPhone] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState('');
  const timer = useRef();
  const intro = INTROS[index];
  const goat = models.find(m => m.id === model) || models[0];

  useEffect(() => {
    const onHash = () => {
      setIsOpen(false);
      setSelection(readSelection());
      setManual('');
      setCopied(false);
    };
    window.addEventListener('hashchange', onHash);
    return () => {
      window.removeEventListener('hashchange', onHash);
      clearTimeout(timer.current);
    };
  }, []);

  function choose(i, id) {
    setIsOpen(false);
    setCopied(false);
    setManual('');
    setSelection({index: i, model: id});
    setRound(r => r + 1);
    const hash = '#mau-' + (i + 1) + '-' + id;
    try { history.replaceState(null, '', hash); }
    catch { location.hash = hash; }
  }

  async function copyChoice() {
    const hash = '#mau-' + (index + 1) + '-' + model;
    const text = 'Govita · Mẫu ' + (index + 1) + ' – ' + intro.name + ' · Tạo hình ' + goat.name +
      (location.protocol === 'https:' ? '\n' + location.origin + location.pathname + hash : '');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2500);
    } catch {
      setManual(text);
    }
  }

  return (
    <main className={'gallery' + (phone ? ' is-phone' : '')}>
      <div className="gallery-view">
        <div className="absolute right-4 top-4 z-30"><AmbientMusicButton /></div>
        <InviteExperience key={[intro.id, model, round, phone].join('-')} intro={intro.id} model={model}
          isOpen={isOpen} onOpen={() => setIsOpen(true)} onClose={() => setIsOpen(false)} recipient={recipient}/>
      </div>
      <div className="picker" aria-label="Chọn mẫu thiệp">
        <section aria-labelledby="animation-title">
          <h2 id="animation-title"><span>01</span>Hiệu ứng xuất hiện<b>{intro.name}</b></h2>
          <div className="choices motions">
            {INTROS.map((it,i) => (
              <button key={it.id} aria-pressed={i===index} aria-label={'Mẫu ' + (i+1) + ' · ' + it.name}
                title={it.name} onClick={() => choose(i, model)}>
                <span className="full">{it.name}</span>
                <span className="short">{short[i]}</span>
                <span className="number">{i+1}</span>
              </button>
            ))}
          </div>
        </section>
        <section aria-labelledby="model-title">
          <h2 id="model-title"><span>02</span>Tạo hình dê</h2>
          <div className="choices goats">
            {models.map(it => (
              <button key={it.id} aria-pressed={it.id===model} onClick={() => choose(index, it.id)}>
                <img width="44" height="44" alt="" src={import.meta.env.BASE_URL + it.file}/>{it.name}
              </button>
            ))}
          </div>
        </section>
        <div className="picker-tools">
          <button className="device" title={phone ? 'Màn rộng' : 'Điện thoại'} aria-pressed={phone}
            aria-label="Xem bản điện thoại" onClick={() => {setPhone(v=>!v);setIsOpen(false);}}>
            {phone ? <Monitor size={16}/> : <Smartphone size={16}/>}
          </button>
          <button onClick={() => choose(index,model)}><RotateCcw size={15}/>Xem lại</button>
          <button className="copy" aria-live="polite" onClick={copyChoice}>
            {copied ? <Check size={16}/> : <Copy size={16}/>}{copied ? 'Đã sao chép' : 'Sao chép lựa chọn'}
          </button>
          {manual && <div className="copy-fallback">
            <label>Sao chép nội dung này<textarea readOnly value={manual} autoFocus onFocus={e=>e.target.select()}/></label>
            <button onClick={()=>setManual('')}>Đóng</button>
          </div>}
        </div>
      </div>
    </main>
  );
}
