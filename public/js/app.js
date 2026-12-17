import { html, useState, useEffect, Toasts, AskHost, toast } from './ui.js';
import { render } from '../vendor/preact-htm.js';
import { initApi, api, setToken, hasToken, MODE, resetLocalDemo } from './api.js';
import { onSound, toggleSound, setVolume, armAmbient } from './sound.js';
import { GuestNav, GuestSite, Account, LoginModal, Footer } from './guest.js';
import { Admin, AdminLogin } from './admin.js';
import { StaffApp, StaffLogin } from './staff.js';
import { OwnerPage } from './owner.js';
import { Portal, BackToStart } from './portal.js';

const GUEST = ['home', 'stay', 'activities', 'durian', 'gallery', 'info', 'account'];
const parse = () => { const h = location.hash.replace('#', '') || 'portal';
  if (h === 'portal') return { area: 'portal', page: 'portal' }; if (h === 'admin' || h.startsWith('admin-')) return { area: 'admin', page: h.slice(6) || 'overview' };
  if (h === 'owner') return { area: 'owner', page: 'owner' };
  if (h === 'staff' || h.startsWith('staff-')) { const m = /^staff-room-(.+)$/.exec(h); return { area: 'staff', page: m ? 'rooms' : h.slice(6) || 'today', room: m ? decodeURIComponent(m[1]) : null }; } return { area: 'guest', page: GUEST.includes(h) ? h : 'home' }; };

function SoundControl() {
  const [s, setS] = useState({ enabled: true, volume: 0.5, playing: false });
  useEffect(() => onSound(setS), []);
  return html`<div class="sound" aria-label="Ambient sound">
    <button onClick=${toggleSound} aria-pressed=${s.enabled} aria-label=${s.enabled ? 'Mute sound' : 'Turn sound on'} title=${s.enabled ? 'Mute' : 'Sound on'}>
      ${s.enabled ? html`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 8a5 5 0 010 8M19 5a9 9 0 010 14"/></svg>` : html`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>`}
    </button>
    <input type="range" min="0" max="1" step="0.05" value=${s.volume} aria-label="Volume" onInput=${e => setVolume(e.target.value)} />
    ${!s.playing && html`<span>${!s.enabled ? 'Sound off' : 'Tap anywhere for sound'}</span>`}
  </div>`;
}

function App() {
  const [r, setR] = useState(parse());
  const [user, setUser] = useState(null); const [ready, setReady] = useState(false); const [status, setStatus] = useState('Loading the resort…');
  const [login, setLogin] = useState(null); const [access, setAccess] = useState(null);
  const refreshAccess = () => user ? api('GET', '/my/access').then(a => setAccess(prev => ({ ...a, fresh: !!(prev && (prev.fresh || (!prev.eligible && a.eligible))) }))).catch(() => setAccess(null)) : Promise.resolve(setAccess(null));
  useEffect(() => { refreshAccess(); }, [user?.id]);
  useEffect(() => {
    const f = () => { const n = parse(); if (n.area === 'portal') { setToken(null); setUser(null); } setR(n); }; addEventListener('hashchange', f);
    const out = () => { setUser(null); toast('Your session ended. Please sign in again.', 'warn'); }; addEventListener('dm-logout', out);
    armAmbient();
    initApi(setStatus).then(async () => { if (parse().area === 'portal') setToken(null); if (hasToken()) { try { setUser(await api('GET', '/auth/me')); } catch {} } setReady(true); }).catch(e => setStatus('Could not start: ' + e.message));
    return () => { removeEventListener('hashchange', f); removeEventListener('dm-logout', out); };
  }, []);
  if (!ready) return html`<div class="boot"><div class="boot-mark">DurioMira</div><p>${status}</p></div>`;
  const go = p => { location.hash = p; };
  const openLogin = then => setLogin({ then: typeof then === 'function' ? then : null });
  const done = res => { setToken(res.token); setUser(res.user); const t = login?.then; setLogin(null); toast(`Welcome, ${res.user.name}`); if (t) setTimeout(t, 50); };
  const logout = async () => { setToken(null); setUser(null); toast('Signed out'); if (r.area === 'admin') go('admin'); };
  const banner = MODE !== 'server' && html`<div class="demo-banner">${MODE === 'artifact' ? 'Live demo: the rules run in your browser and bookings are saved to this page\'s shared database.' : 'Live demo: everything runs in your browser and your changes are saved on this device. Sample data refreshes each day.'} Sample data for demonstration.${MODE === 'memory' ? html` <button class="btn link" style="min-height:0;padding:0 4px" onClick=${resetLocalDemo}>Reset demo</button>` : ''}</div>`;

  if (['activities', 'durian'].includes(r.page) && r.area === 'guest' && !access?.eligible) { if (!user || access) setTimeout(() => go('home'), 0); }
  if (r.area === 'portal') return html`<${Portal} /><${Toasts} />`;
  if (r.area === 'owner') return html`${banner}<${OwnerPage} user=${user} onDone=${res => { setToken(res.token); setUser(res.user); toast(`Welcome, ${res.user.name}`); }} onLogout=${() => { setToken(null); setUser(null); toast('Signed out'); }} /><${BackToStart} /><${Toasts} /><${AskHost} />`;
  if (r.area === 'staff') return html`${banner}${user && ['staff', 'admin'].includes(user.role) ? html`<${StaffApp} page=${r.page} roomCode=${r.room} onLogout=${() => { setToken(null); setUser(null); }} />` : html`<${StaffLogin} onDone=${res => { setToken(res.token); setUser(res.user); toast(`Welcome, ${res.user.name}`); }} />`}<${BackToStart} /><${Toasts} /><${AskHost} />`;
  if (r.area === 'admin') return html`${banner}${['admin', 'owner'].includes(user?.role) ? html`<${Admin} page=${r.page} user=${user} onLogout=${logout} />` : html`<${AdminLogin} onDone=${res => { setToken(res.token); setUser(res.user); toast('Signed in to the dashboard'); }} />`}<${BackToStart} /><${Toasts} /><${AskHost} />`;
  return html`${banner}<${GuestNav} route=${r.page} user=${user} onLogin=${openLogin} onLogout=${logout} go=${go} access=${access} />
    ${r.page === 'account' ? html`<${Account} user=${user} onLogin=${openLogin} />` : html`<${GuestSite} route=${r.page} user=${user} onLogin=${openLogin} go=${go} access=${access} refreshAccess=${refreshAccess} />`}
    <${Footer} access=${access} /><${SoundControl} /><${BackToStart} />
    ${login && html`<${LoginModal} onClose=${() => setLogin(null)} onDone=${done} />`}
    <${Toasts} /><${AskHost} />`;
}

render(html`<${App} />`, document.getElementById('root'));
