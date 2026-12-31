/**
 * Hoạ tiết lấy từ key visual "Govita Year End Party 2026 — Tech for Life":
 * mạng lưới điểm nối, dải sáng, kim tuyến bạc/xanh và mạch điện hai bên tagline.
 */

/** Mạng điểm nối, dày ở góc (0,0) và thưa dần. Sinh cố định nên không đổi giữa các lần render. */
function buildNetwork(count, seed) {
  let s = seed;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  const nodes = [];
  let guard = 0;
  while (nodes.length < count && guard < 4000) {
    guard += 1;
    const x = rand() * 400;
    const y = rand() * 400;
    if (x + y > 440 || rand() < (x + y) / 760) continue;
    if (nodes.some((n) => Math.hypot(n.x - x, n.y - y) < 42)) continue;
    nodes.push({ x, y, r: 1.6 + rand() * 2.8 });
  }
  const edges = [];
  nodes.forEach((a, i) => {
    nodes
      .map((b, j) => ({ j, d: Math.hypot(a.x - b.x, a.y - b.y) }))
      .filter((e) => e.j !== i)
      .sort((p, q) => p.d - q.d)
      .slice(0, 3)
      .forEach(({ j, d }) => {
        if (d < 150 && !edges.some((e) => (e.a === j && e.b === i) || (e.a === i && e.b === j))) {
          edges.push({ a: i, b: j });
        }
      });
  });
  return { nodes, edges };
}

const NETWORK = buildNetwork(24, 2027);

export function NetworkCorner({ className = '', style, color = '#ffffff' }) {
  return (
    <svg viewBox="0 0 400 400" aria-hidden="true" className={className} style={style}>
      <g stroke={color} strokeWidth="0.9" opacity="0.75">
        {NETWORK.edges.map(({ a, b }) => (
          <line
            key={`${a}-${b}`}
            x1={NETWORK.nodes[a].x}
            y1={NETWORK.nodes[a].y}
            x2={NETWORK.nodes[b].x}
            y2={NETWORK.nodes[b].y}
          />
        ))}
      </g>
      <g fill={color}>
        {NETWORK.nodes.map((n) => (
          <circle key={`${n.x}`} cx={n.x} cy={n.y} r={n.r} />
        ))}
      </g>
    </svg>
  );
}

/** Các dải sáng mảnh uốn qua góc */
export function LightRibbon({ className = '', style }) {
  return (
    <svg viewBox="0 0 600 260" preserveAspectRatio="none" aria-hidden="true" className={className} style={style} fill="none">
      <path d="M0 190 C 170 190, 330 150, 600 0 L 600 34 C 350 190, 180 236, 0 232 Z" fill="#fff" opacity="0.38" />
      {Array.from({ length: 7 }, (_, i) => (
        <path
          key={i}
          d={`M0 ${186 + i * 9} C 180 ${190 + i * 8}, 340 ${150 + i * 11}, 600 ${i * 6}`}
          stroke="#fff"
          strokeWidth="1"
          opacity={0.85 - i * 0.08}
        />
      ))}
    </svg>
  );
}

/** Ba đường mạch hội tụ về một nút, đặt hai bên tagline */
export function CircuitTrace({ flip = false, className = '', style }) {
  return (
    <svg
      viewBox="0 0 124 58"
      aria-hidden="true"
      className={className}
      style={{ transform: flip ? 'scaleX(-1)' : undefined, ...style }}
      fill="none"
      stroke="#8fbcd8"
      strokeWidth="1.6"
    >
      <path d="M5 29 H113" />
      <path d="M53 6 L69 20 H106" />
      <path d="M53 52 L69 38 H106" />
      <g fill="#8fbcd8" stroke="none">
        <circle cx="4" cy="29" r="3.4" />
        <circle cx="52" cy="5" r="3.2" />
        <circle cx="52" cy="53" r="3.2" />
        <circle cx="106" cy="20" r="2" />
        <circle cx="106" cy="38" r="2" />
      </g>
      <circle cx="117" cy="29" r="4.4" fill="#fff" />
    </svg>
  );
}
