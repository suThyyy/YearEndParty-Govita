import { GUEST_PRESETS, eventConfig } from '../data/eventConfig';

/**
 * Mã hóa chuỗi Unicode (tiếng Việt) sang Base64URL gọn nhẹ
 */
function encodeBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * Giải mã Base64URL về chuỗi Unicode
 */
function decodeBase64Url(token) {
  const padded = token.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const base64 = padded + '='.repeat(padLen);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function getBasePath() {
  const base = (import.meta.env.BASE_URL || '/').trim();
  if (!base || base === '/') return '/';
  return base.endsWith('/') ? base : `${base}/`;
}

function withBase(path = '/') {
  const base = getBasePath();
  const clean = String(path || '/').replace(/^\/+/, '');
  return clean ? `${base}${clean}` : base;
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

/**
 * Tạo đường dẫn thiệp:
 * - Compact token: /i/<base64url> (chứa tên, chức vụ, loại thiệp)
 * - Slug tùy chỉnh: /g/<slug>
 * - Mặc định: /
 */
export function buildCompactInviteUrl({ origin, name = '', title = '', type = 'vip', customSlug = '' }) {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const slug = customSlug.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '');

  if (slug) {
    return `${cleanOrigin}${withBase(`/g/${slug}`)}`;
  }

  if (type === 'internal' && !name.trim()) {
    return `${cleanOrigin}${withBase('/')}`;
  }

  const payload = {};
  if (name.trim()) payload.n = name.trim();
  if (title.trim()) payload.c = title.trim();
  if (type === 'internal') payload.m = 'in';

  if (Object.keys(payload).length === 0) {
    return `${cleanOrigin}${withBase('/')}`;
  }

  const token = encodeBase64Url(JSON.stringify(payload));
  return `${cleanOrigin}${withBase(`/i/${token}`)}`;
}

/**
 * Phân tích URL hiện tại (hỗ trợ /i/<token>, /g/<slug>, ?i=<token>, và ?name=...)
 */
export function parseInviteFromLocation(locationObj = window.location) {
  const pathname = stripBasePath(locationObj.pathname).replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(locationObj.search);

  let name = '';
  let title = '';
  let mode = '';

  // 1. Đường dẫn /g/<slug>
  if (pathname.startsWith('/g/')) {
    const slug = pathname.slice(3).toLowerCase();
    const preset = GUEST_PRESETS[slug];
    if (preset) {
      name = preset.name;
      title = preset.title || '';
      mode = preset.type || 'vip';
    }
  }

  // 2. Đường dẫn /i/<token> hoặc query ?i=<token>
  const tokenFromPath = pathname.startsWith('/i/') ? pathname.slice(3) : '';
  const token = tokenFromPath || params.get('i') || '';
  if (token) {
    try {
      const parsed = JSON.parse(decodeBase64Url(token));
      if (parsed.n) name = String(parsed.n);
      if (parsed.c) title = String(parsed.c);
      if (parsed.m) mode = String(parsed.m);
    } catch {
      // Bỏ qua nếu token không hợp lệ
    }
  }

  // 3. Fallback query ngắn hoặc đầy đủ
  if (!name) {
    name = (params.get('n') || params.get('name') || '').trim();
  }
  if (!title) {
    title = (params.get('c') || params.get('title') || '').trim();
  }
  if (!mode) {
    mode = (params.get('m') || params.get('mode') || params.get('type') || '').trim();
  }

  const hasPersonalName = Boolean(name);
  const isVip = mode === 'internal' || mode === 'in' ? false : mode === 'vip' || hasPersonalName;

  const recipient = hasPersonalName
    ? { name, title }
    : {
        name: eventConfig.defaultRecipient.name,
        title: eventConfig.defaultRecipient.title,
      };

  return { isVip, recipient };
}
