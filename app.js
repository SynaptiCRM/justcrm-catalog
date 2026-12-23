import { h, html, render, Component } from './vendor/preact.js?v=5ebeda1c6e';
import { Vessel } from './vessel.js?v=5ebeda1c6e';

// ---- словники
const ST = { done: 'Є', partial: 'Частково', missing: 'Немає', unknown: 'Перевірити', template: 'Шаблон' };
const PR = { P0: 'Без цього CRM не використовують щодня', P1: 'Базовий набір enterprise-CRM', P2: 'Глибина й конкурентні переваги', P3: 'Дрібниці й нішеве' };
const ROLE = { admin: 'Адміністратор', editor: 'Редактор', viewer: 'Перегляд' };
const FIELD = { n: 'Назва', d: 'Опис', note: 'Примітка', s: 'Розділ', m: 'Модуль', st: 'Стан', p: 'Пріоритет', who: 'Виконавець', due: 'Термін', sub: 'Підзадачі' };
const QUICK = { all: 'Усі', gaps: 'Прогалини P0', mine: 'Мої', late: 'Протерміновані', tpl: 'Шаблони' };
const FREE = { q: '', st: 'all', p: 'all', m: 'all', who: 'all', quick: 'all' }, KEYS = ['st', 'p', 'm', 'who'];
const MON = ['січ', 'лют', 'бер', 'кві', 'тра', 'чер', 'лип', 'сер', 'вер', 'жов', 'лис', 'гру'];
const DAY = 86400000, EASE = 'cubic-bezier(.16,1,.3,1)', PAGE = 40;
const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const ms = (d) => Date.parse(d + 'T00:00:00Z');
const day = (d) => { const p = String(d).split('-'); return p.length === 3 ? Number(p[2]) + ' ' + MON[Number(p[1]) - 1] : ''; };
const when = (t) => { const d = new Date(t); return d.getDate() + ' ' + MON[d.getMonth()] + ', ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
const ini = (n) => String(n).split(/\s+/).map((x) => x[0] || '').join('').slice(0, 2).toUpperCase();
const short = (t) => t.split(':')[0];
const count = (l, fn) => { let n = 0; for (const x of l) if (fn(x)) n++; return n; };
const plural = (n, a, b, c) => { const d = n % 10, k = n % 100; return d === 1 && k !== 11 ? a : d > 1 && d < 5 && (k < 12 || k > 14) ? b : c; };
// покриття: «частково» рахується за половину, шаблони не враховуються
const cover = (l) => { let n = 0, v = 0; for (const x of l) if (x.st !== 'template') { n++; v += x.st === 'done' ? 1 : x.st === 'partial' ? 0.5 : 0; } return n ? v / n : 0; };
const pref = { get(k) { try { return JSON.parse(localStorage.getItem('justcrm.' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('justcrm.' + k, JSON.stringify(v)); } catch { /* сховище недоступне */ } } };
// адреса API; ключ сесії живе лише в цій вкладці
const API = document.querySelector('meta[name=jc-api]')?.content || 'api';
const key = { get v() { try { return sessionStorage.getItem('justcrm.key') || ''; } catch { return this.m || ''; } }, set v(x) { this.m = x; try { x ? sessionStorage.setItem('justcrm.key', x) : sessionStorage.removeItem('justcrm.key'); } catch { /* сховище недоступне */ } } };
const auth = () => (key.v ? { Authorization: 'Bearer ' + key.v } : {});
async function call(method, path, body) {
  let r; try { r = await fetch(API + path, { method, headers: { ...auth(), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body && JSON.stringify(body), credentials: 'omit', referrerPolicy: 'no-referrer' }); } catch { throw Object.assign(new Error('Немає зв’язку із сервером'), { status: 0 }); }
  const j = await r.json().catch(() => ({})); if (j.token) { key.v = j.token; delete j.token; } if (!r.ok) throw Object.assign(new Error(j.error || 'Помилка сервера'), { status: r.status, item: j.item }); return j;
}

// ---- дрібні компоненти
const Ic = ({ d, s = 20, w = 1.75, ...p }) => html`<svg width=${s} height=${s} viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width=${w} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ...${p}><path d=${d}></path></svg>`;
const X = 'M5 5l10 10M15 5L5 15', DOWN = 'M5 7.500l5 5 5-5';
const Mark = ({ s }) => html`<svg width=${s} height=${s} viewBox="0 0 32 32" aria-hidden="true"><path d="M23 4.500v14.500a7.500 7.500 0 01-15 0v-1.500" fill="none" stroke="var(--link)" stroke-width="6.500" stroke-linecap="round"></path><circle cx="8" cy="9" r="3.250" fill="var(--w500)"></circle></svg>`;
const SI = {
  done: html`<path d="M3 8.500l3.300 3.300L13 5"></path>`, partial: html`<circle cx="8" cy="8" r="5.500"></circle><path d="M8 2.500a5.500 5.500 0 010 11z" fill="currentColor" stroke="none"></path>`,
  missing: html`<circle cx="8" cy="8" r="5.500" stroke-dasharray="2.500 2.400"></circle>`, unknown: html`<path d="M6 6.200a2 2 0 113 1.700c-.7.400-1 .8-1 1.600M8 12v.100"></path>`, template: html`<rect x="3" y="3" width="10" height="10" rx="2"></rect><path d="M3 6.500h10"></path>`
};
const Badge = ({ st }) => html`<span class=${'bdg b-' + st}><svg width="16" height="16" viewBox="0 0 16 16" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SI[st]}</svg>${ST[st]}</span>`;
const Prio = ({ p }) => (p ? html`<span class="pr" data-p=${p} title=${PR[p]}><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">${[0, 1, 2, 3].map((j) => html`<rect x=${1 + j * 4} y=${11 - j * 3} width="2.500" height=${4 + j * 3} rx="1"></rect>`)}</svg>${p}</span>` : html`<span class="nn">—</span>`);
const Check = ({ on, flip, label, off }) => html`<span class="cb"><input type="checkbox" checked=${on} disabled=${off} onChange=${flip} aria-label=${label}/><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><rect width="20" height="20" rx="4"></rect><path d="M5 10.500l3.500 3.500L15 6.500"></path></svg></span>`;
const Opts = ({ o, all }) => html`${all && html`<option value="all">${all}</option>`}${o.map(([v, n]) => html`<option key=${v} value=${v}>${n}</option>`)}`;
const Close = ({ go, id }) => html`<button type="button" class="btn gho ico" id=${id} onClick=${go} aria-label="Закрити"><${Ic} d=${X}/></button>`;

class Row extends Component {
  shouldComponentUpdate(n) { const p = this.props; return n.t !== p.t || n.sel !== p.sel || n.who !== p.who || n.today !== p.today || n.can !== p.can; }
  render({ t, sel, who, today, can, app }) {
    const late = app.late(t);
    return html`<div role="row" class=${'row it' + (sel ? ' sl' : '')} data-flip=${t.id} onClick=${(e) => app.openFrom(t.id, e)}>
      <span role="cell" class="c"><${Check} on=${t.st === 'done'} off=${!can} flip=${() => app.finish(t)} label=${'Є: ' + t.n}/></span><span role="cell" class="mu o2 id">${t.id}</span>
      <span role="rowheader" class="t"><button type="button" class="nm" data-open=${t.id} title=${t.n}>${t.n}</button></span><span role="cell" class="s"><${Badge} st=${t.st}/></span><span role="cell" class="p"><${Prio} p=${t.p}/></span>
      <span role="cell" class="mu o1 md">${t.s}</span><span role="cell" class="o2 w">${who ? html`<span class="pp"><span class="ava" aria-hidden="true">${ini(who)}</span><span class="wn">${who}</span></span>` : html`<span class="nn dk">—</span>`}</span>
      ${t.sub.length > 0 && html`<span role="cell" class="mu sp mb"><${Ic} s="16" d="M3 6l1.500 1.500L7 5M3 14l1.500 1.500L7 13M10.500 6H17M10.500 14H17"/>${count(t.sub, (x) => x.d)}/${t.sub.length}</span>`}
      <span role="cell" class="d" style=${'text-align:right' + (late ? ';color:var(--blocked)' : '')}>${t.due ? day(t.due) : html`<span class="nn dk">—</span>`}</span></div>`;
  }
}
class Card extends Component {
  shouldComponentUpdate(n) { const p = this.props; return n.t !== p.t || n.sel !== p.sel || n.who !== p.who || n.can !== p.can; }
  render({ t, sel, who, can, app }) {
    return html`<article class="crd" draggable=${can} data-flip=${t.id} data-on=${String(sel)} onDragStart=${(e) => { app.dragId = t.id; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', t.id); }} onDragEnd=${() => { app.dragId = null; app.setState({ over: '' }); }} onClick=${(e) => app.openFrom(t.id, e)}>
      <div style="display:flex;justify-content:space-between;gap:8px"><span class="mu">${t.id}</span><span style=${app.late(t) ? 'color:var(--blocked)' : ''}>${day(t.due)}</span></div><button type="button" class="nm" data-open=${t.id}>${t.n}</button>
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><span style="flex:1"><${Prio} p=${t.p}/></span>${who && html`<span class="ava" title=${who}>${ini(who)}</span>`}</div>
      <select class="inp" aria-label=${'Стан: ' + t.n} value=${t.st} disabled=${!can} onChange=${(e) => app.status(t.id, e.target.value)}><${Opts} o=${Object.entries(ST)}/></select></article>`;
  }
}

class App extends Component {
  constructor() {
    super();
    const u = pref.get('ui') || {}, inv = location.hash.match(/^#invite=([\w-]+)$/);
    // запрошення одразу прибирається з адреси та історії браузера
    if (inv) { this.token = inv[1]; history.replaceState(null, '', location.pathname); }
    this.state = {
      boot: 'load', me: null, items: [], modules: [], people: [], theme: u.theme || 'light', view: u.view || 'list', group: u.group || 'm', f: FREE, shut: {}, out: '',
      step: 'mail', mail: '', code: '', err: '', busy: false, inv: null, taskId: null, inspOut: false, ov: '', ovOut: false, n: null, nErr: '', cq: '', ci: 0, toast: null, over: '', menu: false, mods: false, d: FREE,
      hist: null, text: null, feed: null, users: null, link: '', arm: '', uErr: '', more: {}, offline: false
    };
    this.calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.jars = {}; this.els = {}; this.nums = {}; this.refs2 = {};
    const jar = (k, role) => (el) => {
      const e = (this.els[k] = this.els[k] || {});
      if (!el) { e[role] = null; if (this.jars[k]) { this.jars[k].dispose(); delete this.jars[k]; } return; }
      e[role] = el; if (!e.gl || !e.orb || this.jars[k]) return;
      this.jars[k] = new Vessel(e.gl, e.orb, { off: [0.2, 0], small: [0.2, 0], part: this.level(), calm: this.calm, dark: () => this.state.theme === 'dark' });
    };
    this.jr = { auth: [jar('auth', 'gl'), jar('auth', 'orb')], dash: [jar('dash', 'gl'), jar('dash', 'orb')] };
    this.rootRef = (el) => {
      if (!el || el === this.root) return; this.root = el;
      el.addEventListener('pointermove', (e) => { this.pt = e; if (!this.pr) this.pr = requestAnimationFrame(() => { this.pr = 0; this.pointer(this.pt); }); }, { passive: true });
      el.addEventListener('pointerleave', () => { Object.values(this.jars).forEach((j) => j.lean(0, 0)); el.querySelectorAll('.glass').forEach((g) => g.style.setProperty('--near', 0)); });
    };
  }
  componentDidMount() {
    document.addEventListener('keydown', (e) => this.key(e));
    const v = window.visualViewport;
    if (v) v.addEventListener('resize', () => { const kb = window.innerHeight - v.height > 120; this.root.style.setProperty('--vh', kb ? v.height + 'px' : '100dvh'); this.root.dataset.kb = String(kb); });
    if (this.token) this.startInvite(); else if (key.v) this.load(); else this.setState({ boot: 'auth' });
  }
  // ---- сервер
  async load(el) {
    try {
      const d = await call('GET', '/state');
      const set = { boot: 'in', me: d.me, items: d.items, modules: d.modules, people: d.people, offline: false, step: 'mail', mail: '', code: '', err: '', busy: false, inv: null };
      if (this.state.boot === 'in' || this.state.boot === 'load') this.setState(set); else this.wave(el, set);
      this.listen();
    } catch (e) { if (e.status === 401) this.drop(); else if (this.state.boot === 'load') { this.setState({ offline: true }); setTimeout(() => this.load(), 4000); } }
  }
  // потік подій через fetch: EventSource не вміє передавати ключ
  async listen() {
    if (this.es && !this.es.signal.aborted) return;
    const es = this.es = new AbortController(); let first = true, wait = 1000, dog;
    const bark = () => { clearTimeout(dog); dog = setTimeout(() => es.cut && es.cut.abort(), 45e3); }, on = (type, d) => { if (type === 'item') this.merge(d); else if (type === 'people') { this.setState({ people: d }); if (this.state.ov === 'team') this.loadUsers(); } };
    while (!es.signal.aborted) {
      es.cut = new AbortController();
      try {
        bark(); const r = await fetch(API + '/live', { headers: auth(), credentials: 'omit', cache: 'no-store', signal: es.cut.signal });
        if (r.status === 401) { if (!es.signal.aborted) this.drop(); break; } if (!r.ok) throw new Error('live');
        clearTimeout(this.t7); this.t7 = 0; if (!first || this.state.offline) this.load(); first = false; wait = 1000;
        const rd = r.body.pipeThrough(new TextDecoderStream()).getReader(); let buf = '';
        for (;;) { const { value, done } = await rd.read(); if (done) break; bark(); buf += value; const l = buf.split('\n\n'); buf = l.pop(); for (const m of l) { const x = /^event: (\w+)\ndata: (.*)$/s.exec(m); if (x && !es.signal.aborted) on(x[1], JSON.parse(x[2])); } }
      } catch { /* нижче повторне з’єднання */ }
      clearTimeout(dog); if (es.signal.aborted) break;
      if (!this.t7) this.t7 = setTimeout(() => { if (this.state.boot === 'in' && this.es === es) this.setState({ offline: true }); }, 2500);
      await new Promise((ok) => setTimeout(ok, wait)); wait = Math.min(wait * 2, 15e3);
    }
  }
  hangup() { const e = this.es; this.es = null; if (e) { e.abort(); if (e.cut) e.cut.abort(); } clearTimeout(this.t7); this.t7 = 0; }
  // свіжіша версія з сервера не перекривається старішою
  merge(it) {
    this.setState((s) => { const i = s.items.findIndex((x) => x.id === it.id); if (i >= 0 && s.items[i].at > it.at) return null; const items = s.items.slice(); if (it.deleted) { if (i < 0) return null; items.splice(i, 1); } else if (i >= 0) items[i] = it; else { const k = items.findIndex((x) => x.pos > it.pos); items.splice(k < 0 ? items.length : k, 0, it); } return { items }; });
    if (this.state.taskId === it.id) { clearTimeout(this.t8); this.t8 = setTimeout(() => this.history(it.id), 150); }
  }
  drop(el) {
    this.hangup(); key.v = ''; this.nums = {};
    const set = { boot: 'auth', me: null, items: [], people: [], modules: [], f: FREE, shut: {}, taskId: null, ov: '', toast: null, menu: false, mods: false, users: null, feed: null, hist: null, link: '', step: 'mail', mail: '', code: '', err: '', busy: false, offline: false };
    if (this.state.boot === 'in') this.wave(el, set); else this.setState(set);
  }
  async patch(id, set, say, opt = {}) {
    const cur = this.state.items.find((x) => x.id === id) || opt.cur; if (!cur) return;
    const was = {}; for (const k in set) was[k] = k === 'deleted' ? !!cur.deleted : cur[k];
    this.snap('[data-flip]', 'flip'); this.merge({ ...cur, ...set }); if (opt.more) this.setState(opt.more);
    try {
      const it = await call('PATCH', '/items', { id, set, was }); this.merge(it);
      if (say) this.say(say, 'Скасувати', () => { this.hush(); this.patch(id, was, '', { cur: it }); });
    } catch (e) {
      if (e.status === 401) return this.drop();
      this.setState((s) => { const l = s.items.filter((x) => x.id !== id), b = e.item || cur; if (!b.deleted) { const k = l.findIndex((x) => x.pos > b.pos); l.splice(k < 0 ? l.length : k, 0, b); } return { items: l }; });
      this.say(e.message, '');
    }
  }
  status(id, st) { const t = this.state.items.find((x) => x.id === id); if (t && t.st !== st) { this.before = { ...this.before, [id]: t.st }; this.patch(id, { st }, id + ': ' + ST[st].toLowerCase()); } }
  finish(t) { this.status(t.id, t.st === 'done' ? (this.before && this.before[t.id] !== 'done' && this.before[t.id]) || 'partial' : 'done'); }
  async history(id) { try { const hist = await call('GET', '/changes?item=' + encodeURIComponent(id)); if (this.state.taskId === id) this.setState({ hist }); } catch { /* історія не критична */ } }
  async loadUsers() { try { this.setState({ users: await call('GET', '/users') }); } catch (e) { this.setState({ uErr: e.message }); } }
  async userDo(method, body) { this.setState({ uErr: '', arm: '' }); try { const r = await call(method, '/users', body); this.setState({ link: r.link || '' }); await this.loadUsers(); return true; } catch (e) { this.setState({ uErr: e.message }); return false; } }
  // ---- вхід
  async startInvite() { try { this.setState({ inv: await call('POST', '/invite', { token: this.token }), boot: 'auth', step: 'ipass' }); } catch (e) { this.token = null; this.setState({ boot: 'auth', err: e.message }); } }
  async submit(e) {
    e.preventDefault(); const s = this.state, el = this.root.querySelector('#a-go'), fail = (err, more) => { this.setState({ err, busy: false, ...more }); }; if (s.busy) return;
    if (s.step === 'mail') { const mail = s.mail.trim(); if (!/^\S+@\S+\.\S+$/.test(mail)) return fail('Введіть пошту у форматі name@company.com'); this.setState({ mail, step: 'pass', err: '' }); return; }
    if (s.step === 'pass') {
      const f = this.pass, password = f ? f.value : ''; if (!password) return fail('Введіть пароль'); this.setState({ busy: true, err: '' });
      try { const r = await call('POST', '/login', { email: s.mail, password }); this.ticket = r.ticket; if (f) f.value = ''; this.setState({ step: 'code', busy: false }); } catch (x) { if (f) f.value = ''; fail(x.message); } return;
    }
    if (s.step === 'ipass') { const p = this.pass ? this.pass.value : ''; if (p.length < 12) return fail('Щонайменше 12 символів'); this.newPass = p; this.setState({ step: 'iqr', err: '', code: '' }); return; }
    if (s.code.length !== 6) return fail('Потрібно 6 цифр'); this.setState({ busy: true, err: '' });
    try {
      if (s.step === 'iqr') { await call('POST', '/invite/accept', { token: this.token, password: this.newPass, code: s.code }); this.token = this.newPass = null; } else { await call('POST', '/login/code', { ticket: this.ticket, code: s.code }); this.ticket = null; }
      this.load(el);
    } catch (x) { fail(x.message, { code: '', ...(x.status === 410 && s.step === 'code' ? { step: 'pass' } : {}) }); }
  }
  async logout(el) { try { await call('POST', '/logout', {}); } catch { /* сесія все одно закривається в браузері */ } this.drop(el); }
  // ---- рух
  pointer(e) {
    if (e.pointerType === 'touch') return; const n = (v) => Math.max(-1, Math.min(1, v));
    Object.values(this.jars).forEach((j) => { const b = j.cv.getBoundingClientRect(); if (b.bottom > 0) j.lean(n((e.clientX - b.left - b.width / 2) / 700) * 0.07, n((e.clientY - b.top - b.height / 2) / 500) * -0.05); });
    this.root.querySelectorAll('.glass').forEach((g) => { const b = g.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, out = Math.hypot(Math.max(0, -x, x - b.width), Math.max(0, -y, y - b.height)), near = Math.max(0, 1 - (out || Math.min(x, y, b.width - x, b.height - y)) / 72) * 0.6; if (near || g.dataset.near) { g.style.setProperty('--mx', x + 'px'); g.style.setProperty('--my', y + 'px'); g.style.setProperty('--near', near.toFixed(2)); g.dataset.near = near ? '1' : ''; } });
  }
  wave(el, change) {
    if (this.waving || this.calm || !document.startViewTransition) { this.setState(change); return; }
    const b = el && el.isConnected ? el.getBoundingClientRect() : { left: innerWidth / 2, top: 0, width: 0, height: 0 }, x = b.left + b.width / 2, y = b.top + b.height / 2, far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    this.waving = true;
    const vt = document.startViewTransition(() => new Promise((done) => { this.ready = done; this.setState(change); }));
    vt.ready.then(() => document.documentElement.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] }, { duration: 600, easing: EASE, pseudoElement: '::view-transition-new(root)' })).catch(() => {});
    vt.finished.catch(() => {}).then(() => { this.waving = false; });
  }
  snap(sel, key) { if (this.calm || !this.root) return; const m = new Map(), H = innerHeight; this.root.querySelectorAll(sel).forEach((e) => { const b = e.getBoundingClientRect(); if (b.bottom > -400 && b.top < H + 400) m.set(e.dataset[key], b); }); this.flipping = { sel, key, m }; }
  unflip() {
    const f = this.flipping; if (!f) return; this.flipping = null; const moves = [];
    this.root.querySelectorAll(f.sel).forEach((e) => { const a = f.m.get(e.dataset[f.key]); if (!a) return; const b = e.getBoundingClientRect(), x = a.left - b.left, y = a.top - b.top; if ((Math.abs(x) > 1 || Math.abs(y) > 1) && b.width && (b.top < innerHeight || a.top < innerHeight)) moves.push([e, x, y]); });
    moves.forEach(([e, x, y]) => e.animate([{ transform: `translate(${x}px,${y}px)` }, { transform: 'none' }], { duration: 240, easing: EASE }));
  }
  fold(key, shut) { this.snap('.grp', 'g'); this.folding = { key, shut }; this.setState({ shut: { ...this.state.shut, [key]: shut }, out: shut && !this.calm ? key : '' }); clearTimeout(this.t5); if (shut && !this.calm) this.t5 = setTimeout(() => this.setState({ out: '' }), 240); }
  small() { return window.matchMedia('(max-width:767px)').matches; }
  grab(e, done) {
    const g = e.currentTarget, box = g.closest('.glass'), y0 = e.clientY; let y = 0; g.setPointerCapture(e.pointerId);
    const move = (m) => { y = Math.max(0, m.clientY - y0); box.style.transform = `translateY(${y}px)`; };
    const end = () => { ['pointerup', 'pointercancel'].forEach((k) => g.removeEventListener(k, end)); g.removeEventListener('pointermove', move); box.style.transform = ''; if (y > 96) { box.style.setProperty('--from', y + 'px'); done(); } else box.animate([{ transform: `translateY(${y}px)` }, { transform: 'none' }], { duration: this.calm ? 0 : 240, easing: EASE }); };
    g.addEventListener('pointermove', move); ['pointerup', 'pointercancel'].forEach((k) => g.addEventListener(k, end));
  }
  componentDidUpdate() {
    const s = this.state, had = this.was || {}, inn = s.boot === 'in'; this.unflip();
    if (this.folding) { const { key, shut } = this.folding; this.folding = null; const g = [...this.root.querySelectorAll('.grp')].find((e) => e.dataset.g === key), b = g && g.querySelector('.gb'); if (b && !this.calm) { const a = { opacity: 0, clipPath: 'inset(0 0 100% 0)' }, z = { opacity: 1, clipPath: 'inset(0 0 0 0)' }; b.animate(shut ? [z, a] : [a, z], { duration: 240, easing: EASE, fill: shut ? 'forwards' : 'none' }); } }
    const part = this.level(); Object.values(this.jars).forEach((j) => { if (had.theme !== s.theme) j.draw(false); j.set(part); });
    this.root.querySelectorAll('[data-num]').forEach((e) => { const k = e.dataset.num, v = e.textContent; if (this.nums[k] !== undefined && this.nums[k] !== v && !this.calm) e.animate([{ opacity: 0.2, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: EASE }); this.nums[k] = v; });
    if (this.ready) { const f = this.ready; this.ready = null; f(); }
    const focus = (id) => { const e = this.root.querySelector('#' + id); if (e) e.focus({ preventScroll: true }); };
    if (s.boot === 'auth' && (had.step !== s.step || had.boot !== 'auth' || (had.busy && !s.busy))) focus({ mail: 'a-mail', pass: 'a-pass', ipass: 'a-pass', code: 'a-code', iqr: 'a-code' }[s.step]);
    if (inn && had.boot !== 'in') { scrollTo(0, 0); }
    if (s.ov && !s.ovOut && s.ov !== had.ov) focus({ cmd: 'c-q', filt: 'o-t', team: 'o-t', feed: 'o-t', new: this.small() ? 'o-t' : 'n-name' }[s.ov]);
    if (s.nErr && !had.nErr) focus('n-name');
    if (s.menu !== !!had.menu && inn) focus(s.menu ? 'u-1' : 'u-b');
    if (s.taskId && !had.taskId && !s.ov) focus('i-x');
    if (s.taskId && s.taskId !== had.taskId) this.history(s.taskId);
    if (inn && ((had.ov && !s.ov) || (had.taskId && !s.taskId))) { const e = this.opener && this.opener.isConnected ? this.opener : s.taskId ? this.root.querySelector('#i-x') : null; if (e) e.focus({ preventScroll: true }); }
    if (s.ov === 'cmd' && (had.ci !== s.ci || had.cq !== s.cq)) { const e = this.root.querySelector('.opt[aria-selected=true]'); if (e) e.scrollIntoView({ block: 'nearest' }); }
    if (inn && s.view === 'plan' && had.view !== 'plan') { const e = this.root.querySelector('.plan'); if (e) e.scrollLeft = e.scrollWidth; }
    const lock = s.ov || (s.taskId && this.small()) ? 'hidden' : ''; if (document.documentElement.style.overflow !== lock) document.documentElement.style.overflow = lock;
    const ui = JSON.stringify({ theme: s.theme, view: s.view, group: s.group }); if (ui !== this.ui) { this.ui = ui; pref.set('ui', JSON.parse(ui)); }
    this.was = { boot: s.boot, theme: s.theme, step: s.step, busy: s.busy, ov: s.ov, taskId: s.taskId, ci: s.ci, cq: s.cq, nErr: s.nErr, menu: s.menu, view: inn ? s.view : '' };
  }
  // ---- дії
  scope() { const m = this.state.f.m; return m === 'all' ? this.state.items : this.state.items.filter((t) => t.m === m); }
  level() { const s = this.state; if (s.boot !== 'in') return { mail: s.mail.includes('@') ? 0.34 : 0.14, pass: 0.56, code: 0.66 + s.code.length * 0.05, ipass: 0.34, iqr: 0.56 + s.code.length * 0.05 }[s.step]; return cover(this.scope()); }
  late(t) { return !!t.due && t.st !== 'done' && t.due < this.today; }
  say(text, act, run) { clearTimeout(this.t1); clearTimeout(this.t2); this.setState({ toast: { text, act, run, out: false } }); this.t1 = setTimeout(() => this.hush(), 6000); }
  hush() { clearTimeout(this.t1); if (!this.state.toast) return; this.setState({ toast: { ...this.state.toast, out: true } }); this.t2 = setTimeout(() => this.setState({ toast: null }), this.calm ? 0 : 180); }
  openFrom(id, e) { if (e.target.closest('.cb,select')) return; this.openTask(id, e.currentTarget.querySelector('[data-open]') || e.currentTarget); }
  openTask(id, el) { clearTimeout(this.t3); this.opener = el || this.opener; if (id !== this.state.taskId) this.setState({ hist: null, text: null }); this.setState({ taskId: id, inspOut: false }); }
  closeTask() { if (!this.state.taskId || this.state.inspOut) return; const a = document.activeElement; if (a && a.closest('.insp')) a.blur(); this.setState({ inspOut: true }); this.t3 = setTimeout(() => this.setState({ taskId: null, inspOut: false, text: null }), this.calm ? 0 : 180); }
  openOv(ov, el) {
    clearTimeout(this.t6); if (el) this.opener = el; const s = this.state, m = s.f.m !== 'all' ? s.f.m : s.modules[0].id;
    this.setState({ ov, ovOut: false, menu: false, cq: '', ci: 0, d: s.f, link: '', uErr: '', arm: '', ...(ov === 'new' ? { n: { n: '', d: '', m, s: '', st: 'missing', p: 'P1', who: null, due: '' }, nErr: '' } : {}) });
    if (ov === 'team') this.loadUsers(); if (ov === 'feed') { this.setState({ feed: null }); call('GET', '/changes').then((feed) => this.setState({ feed })).catch((e) => this.setState({ uErr: e.message })); }
  }
  closeOv(more) { if (!this.state.ov || this.state.ovOut) return; this.setState({ ovOut: true, ...more }); this.t6 = setTimeout(() => this.setState({ ov: '', ovOut: false, link: '' }), this.calm ? 0 : 180); }
  key(e) {
    const s = this.state; if (s.boot !== 'in') return;
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyK') { e.preventDefault(); if (s.ov === 'cmd') this.closeOv(); else this.openOv('cmd', document.activeElement); } else if (e.key === 'Escape') { if (s.menu) this.setState({ menu: false }); else if (s.ov) this.closeOv(); else if (s.taskId) this.closeTask(); }
  }
  trap(e) { if (e.key !== 'Tab') return; const l = [...e.currentTarget.querySelectorAll('input,select,textarea,button')].filter((x) => x.offsetWidth && !x.disabled), a = l[0], z = l[l.length - 1], f = document.activeElement; if (e.shiftKey && (f === a || !l.includes(f))) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && f === z) { e.preventDefault(); a.focus(); } }
  async create(e) {
    e.preventDefault(); const n = this.state.n; if (!n.n.trim()) return this.setState({ nErr: 'Введіть назву функції' }); if (!n.s.trim()) return this.setState({ nErr: 'Вкажіть розділ' });
    try { const it = await call('POST', '/items', n); this.merge(it); this.closeOv(); this.say(it.id + ' додано', 'Скасувати', () => { this.hush(); this.patch(it.id, { deleted: true }, ''); if (this.state.taskId === it.id) this.closeTask(); }); } catch (x) { this.setState({ nErr: x.message }); }
  }
  csv(list) {
    // клітинки, схожі на формули, екрануються
    const cell = (v) => { let x = String(v ?? ''); if (/^[=+\-@\t\r]/.test(x)) x = "'" + x; return '"' + x.replace(/"/g, '""') + '"'; }, mt = this.names.m;
    const text = '﻿' + [['ID', 'Модуль', 'Розділ', 'Функція', 'Опис', 'Стан', 'Примітка', 'Пріоритет', 'Виконавець', 'Термін', 'Підзадачі']].concat(list.map((t) => [t.id, mt[t.m], t.s, t.n, t.d, ST[t.st], t.note, t.p, this.names.who[t.who], t.due, t.sub.map((x) => (x.d ? '[x] ' : '[ ] ') + x.t).join('\n')])).map((r) => r.map(cell).join(';')).join('\r\n');
    const a = document.createElement('a'), url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' })); a.href = url; a.download = 'justcrm-' + this.today + '.csv'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
    this.say('CSV: ' + list.length + ' ' + plural(list.length, 'рядок', 'рядки', 'рядків'), '');
  }
  copy(t) { navigator.clipboard.writeText(t).then(() => this.say('Скопійовано', ''), () => this.say('Браузер не дозволив копіювання', '')); }

  // ---- екран
  render(_, s) {
    this.today = iso(new Date()); this.names = { m: Object.fromEntries(s.modules.map((m) => [m.id, short(m.title)])), who: Object.fromEntries(s.people.map((p) => [p.id, p.name])) };
    return html`<div class="sg pt" data-theme=${s.theme} ref=${this.rootRef}>${s.boot === 'load' ? html`<div class="boot lit"><${Mark} s="48"/><p class="mu" role="status">${s.offline ? 'Немає зв’язку із сервером. Пробую ще раз…' : 'Завантажую…'}</p></div>` : s.boot === 'auth' ? this.login(s) : this.portal(s)}</div>`;
  }
  themeBtn() { const d = this.state.theme === 'dark'; return html`<button type="button" class="btn gho ico" onClick=${(e) => this.wave(e.currentTarget, { theme: d ? 'light' : 'dark' })} aria-label=${d ? 'Світла тема' : 'Темна тема'}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.750" aria-hidden="true"><circle cx="12" cy="12" r="8"></circle><path d="M12 4a8 8 0 010 16z" fill="currentColor"></path></svg></button>`; }
  login(s) {
    const st = s.step, bad = String(!!s.err), title = { mail: 'Вхід до порталу', pass: 'Введіть пароль', code: 'Підтвердьте вхід', ipass: 'Створіть пароль', iqr: 'Захистіть вхід' }[st];
    const note = { mail: 'Доступ лише для команди JustCRM.', pass: s.mail, code: 'Введіть 6 цифр із застосунку для автентифікації.', ipass: s.inv && s.inv.name + ', ' + s.inv.email, iqr: 'Відскануйте код у Google Authenticator або схожому застосунку, потім введіть 6 цифр.' }[st];
    return html`<div class="cover lit"><main class="auth" data-tall=${String(st === 'iqr')}>
      <div class="scene"><canvas ref=${this.jr.auth[0]} role="img" aria-label="Скляна літера J, яка наповнюється з кожним кроком входу"></canvas><canvas class="orb" ref=${this.jr.auth[1]} aria-hidden="true"></canvas></div>
      <form class="glass edge enter" autocomplete="off" novalidate onSubmit=${(e) => this.submit(e)}>
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:24px"><${Mark} s="32"/><span class="wm" style="font-size:20px;line-height:28px;flex:1">JustCRM</span>${this.themeBtn()}</div>
        <h1 style="font-size:28px;line-height:36px;margin-bottom:8px">${title}</h1><p class="mu" style="margin-bottom:24px;overflow-wrap:anywhere">${note}</p>
        <div class="step">
          ${st === 'mail' && html`<label class="fld" key="m">Робоча пошта<input class="inp" id="a-mail" type="text" inputmode="email" autocomplete="off" autocapitalize="off" spellcheck=${false} name="jc-a" value=${s.mail} onInput=${(e) => this.setState({ mail: e.target.value, err: '' })} aria-invalid=${bad}/></label>`}
          ${(st === 'pass' || st === 'ipass') && html`<label class="fld" key=${st}>${st === 'pass' ? 'Пароль' : 'Новий пароль, від 12 символів'}<input class="inp" id="a-pass" type="password" autocomplete="new-password" name="jc-b" maxlength="200" ref=${(e) => { this.pass = e; }} onInput=${() => s.err && this.setState({ err: '' })} aria-invalid=${bad}/></label>`}
          ${st === 'iqr' && html`<svg class="qr" viewBox=${`0 0 ${s.inv.qr.size} ${s.inv.qr.size}`} shape-rendering="crispEdges" role="img" aria-label="QR-код для застосунку автентифікації"><path d=${s.inv.qr.d}></path></svg><p class="key">${s.inv.secret.match(/.{4}/g).join(' ')}</p>`}
          ${(st === 'code' || st === 'iqr') && html`<label class="fld" key="c">Код підтвердження<input class="inp code" id="a-code" type="text" inputmode="numeric" autocomplete="off" name="jc-c" maxlength="6" value=${s.code} onInput=${(e) => { const code = e.target.value.replace(/\D/g, '').slice(0, 6); e.target.value = code; this.setState({ code, err: '' }); }} aria-invalid=${bad}/></label>`}
          ${s.err && html`<p class="err" role="alert"><${Ic} s="16" d="M10 6v5M10 14v.100M10 2.500a7.500 7.500 0 100 15 7.500 7.500 0 000-15"/>${s.err}</p>`}
          <button type="submit" class="btn pri" id="a-go" disabled=${s.busy}><i></i>${s.busy ? 'Перевіряю…' : { mail: 'Продовжити', pass: 'Далі', code: 'Увійти', ipass: 'Далі', iqr: 'Увійти' }[st]}</button>
          ${(st === 'pass' || st === 'code') && html`<button type="button" class="btn gho" onClick=${() => this.setState({ step: 'mail', code: '', err: '' })}>Змінити пошту</button>`}
        </div></form></main></div>`;
  }
  portal(s) {
    const f = s.f, me = s.me, can = me.role !== 'viewer', { m: MN, who: WN } = this.names, setF = (c) => this.setState({ f: { ...this.state.f, ...c } });
    const quick = { all: () => true, gaps: (t) => t.p === 'P0' && (t.st === 'missing' || t.st === 'partial'), mine: (t) => t.who === me.id, late: (t) => this.late(t), tpl: (t) => t.st === 'template' };
    const hit = (t, q) => !q || (t.id + ' ' + t.n + ' ' + t.d + ' ' + t.s + ' ' + t.note + ' ' + (WN[t.who] || '')).toLowerCase().includes(q), fits = (t, x) => (x.st === 'all' || t.st === x.st) && (x.p === 'all' || t.p === x.p) && (x.m === 'all' || t.m === x.m) && (x.who === 'all' || (x.who === 'none' ? !t.who : t.who === Number(x.who)));
    const q = f.q.trim().toLowerCase(), base = s.items.filter((t) => fits(t, f) && hit(t, q)), found = f.quick === 'all' ? base : base.filter(quick[f.quick]);
    const filtered = Object.keys(FREE).some((k) => f[k] !== FREE[k]), fN = count(KEYS, (k) => f[k] !== 'all'), reset = () => setF(FREE);
    const people = s.people.filter((p) => p.active).map((p) => [String(p.id), p.name]), O = { st: Object.entries(ST), p: Object.keys(PR).map((k) => [k, k]), m: s.modules.map((m) => [m.id, short(m.title)]), who: [['none', 'Без виконавця'], ...people] };
    const ALL = { st: 'Усі стани', p: 'Усі пріоритети', m: 'Усі модулі', who: 'Усі виконавці' }, LB = { st: 'Стан', p: 'Пріоритет', m: 'Модуль', who: 'Виконавець' };
    const sc = this.scope(), real = sc.filter((t) => t.st !== 'template'), pct = Math.round(cover(sc) * 100), nd = count(real, (t) => t.st === 'done'), np = count(real, (t) => t.st === 'partial'), togg = (k, v) => () => setF({ [k]: f[k] === v ? 'all' : v });
    const kpis = [['done', 'done'], ['partial', 'work'], ['missing', 'control'], ['unknown', 'w500']].map(([k, c]) => ({ k, c, n: count(real, (t) => t.st === k) }));
    const by = s.group, order = { m: O.m, st: O.st, p: [...O.p, ['', 'Без пріоритету']], who: [...s.people.map((p) => [p.id, p.name]), [null, 'Без виконавця']], none: [['', 'Усі функції']] }[by];
    const parts = order.map(([k, name]) => ({ k, name, key: by + ':' + k, l: by === 'none' ? found : found.filter((t) => t[by] === k) })).filter((g) => g.l.length);
    const shutOf = (g, i) => by !== 'none' && (s.shut[g.key] ?? !(filtered || i === 0)), allOpen = parts.every((g, i) => !shutOf(g, i));
    const toV = (view) => () => this.setState({ view }), exp = () => this.csv(found), cur = s.items.find((t) => t.id === s.taskId), dark = s.theme === 'dark';
    return html`
<div class="cover lit" style="overflow:visible;padding-bottom:8px"><div style="height:80px"></div>
  <section class="wrap dash" aria-label="Покриття функцій">
    <div class="scene"><canvas ref=${this.jr.dash[0]} role="img" aria-label=${'Покрито ' + pct + '%'}></canvas><canvas class="orb" ref=${this.jr.dash[1]} aria-hidden="true"></canvas></div>
    <div class="sum"><h1 style="font-size:16px;line-height:24px;letter-spacing:0">${f.m === 'all' ? 'Каталог функцій' : MN[f.m]}</h1><div class="pct" data-num="pct" style="margin:8px 0">${pct}%</div><p class="mu">${nd} є, ${np} частково, усього ${real.length}</p></div>
    <div class="wide2" style="min-width:0">
      <div class="kpis">${kpis.map((k) => html`<button key=${k.k} type="button" class="kpi" onClick=${togg('st', k.k)} aria-pressed=${String(f.st === k.k)} style=${`--k:var(--${k.c});--v:${real.length ? k.n / real.length : 0}`}><b data-num=${k.k}>${k.n}</b><span>${ST[k.k]}</span></button>`)}</div>
      <button type="button" class="acc mb" onClick=${() => this.setState({ mods: !s.mods })} aria-expanded=${String(s.mods)} aria-controls="mods"><span>Покриття модулів</span><span class="mu">${s.modules.length}</span><${Ic} s="16" d=${DOWN}/></button>
      <div class="mods" id="mods" data-open=${String(s.mods)}>${s.modules.map((m) => { const v = cover(s.items.filter((t) => t.m === m.id)); return html`<button key=${m.id} type="button" class="mod" title=${m.title} onClick=${togg('m', m.id)} aria-pressed=${String(f.m === m.id)}><span><span>${short(m.title)}</span><span class="mu">${Math.round(v * 100)}%</span></span><span class="meter"><span style=${`transform:scaleX(${v})`}></span></span></button>`; })}</div>
    </div></section></div>
<div class="top" style="position:fixed;left:0;right:0;top:0"><div class="wrap"><header class="glass bar"><${Mark} s="28"/><span class="wm" style="font-size:20px;line-height:28px">JustCRM</span>
  <button type="button" class="find" onClick=${(e) => this.openOv('cmd', e.currentTarget)} aria-label="Пошук і команди"><${Ic} s="16" d="M9 3.500a5.500 5.500 0 100 11 5.500 5.500 0 000-11M13 13l4 4"/><span class="o" style="flex:1">Пошук і команди</span><span class="kbd o">${/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'}</span></button>
  ${this.themeBtn()}<button type="button" class="avb" id="u-b" onClick=${() => this.setState({ menu: !s.menu })} aria-label=${'Профіль: ' + me.name} aria-haspopup="true" aria-expanded=${String(s.menu)}><span class="ava lg" aria-hidden="true">${ini(me.name)}</span></button><button type="button" class="btn sec2 dk" onClick=${(e) => this.logout(e.currentTarget)}>Вийти</button></header></div></div>
${s.menu && html`<div class="mshade" onClick=${() => this.setState({ menu: false })}></div><div class="glass edge menu"><p><b>${me.name}</b><span class="mu">${me.email}</span></p><button type="button" id="u-1" onClick=${() => this.openOv('feed')}>Останні зміни</button>${me.role === 'admin' && html`<button type="button" onClick=${() => this.openOv('team')}>Команда і доступи</button>`}<button type="button" onClick=${(e) => this.logout(e.currentTarget)}>Вийти</button></div>`}
<main class="wrap" style="padding-top:24px;padding-bottom:96px">
  <div class="tools"><h2>Функції</h2><div class="sgm" role="group" aria-label="Вигляд" data-at=${s.view}>${[['list', 'Список'], ['board', 'Дошка'], ['plan', 'План']].map(([k, l]) => html`<button key=${k} type="button" aria-pressed=${String(s.view === k)} onClick=${toV(k)}>${l}</button>`)}</div>
    <button type="button" class="btn sec2 xp" onClick=${exp} aria-label="Експорт у CSV"><${Ic} class="mb" d="M10 3v9M6.500 8.500L10 12l3.500-3.500M4 16h12"/><span class="dk">Експорт</span></button>${can && html`<button type="button" class="btn pri ad" onClick=${(e) => this.openOv('new', e.currentTarget)}><i></i>Додати<span class="dk">функцію</span></button>`}</div>
  <div class="fbar f1"><div class="chips" role="group" aria-label="Швидкі фільтри">${Object.entries(QUICK).map(([k, l]) => html`<button key=${k} type="button" class="chp" onClick=${() => setF({ quick: k })} aria-pressed=${String(f.quick === k)}>${l}<span>${count(base, quick[k])}</span></button>`)}</div>
    <label class="srch"><span class="sr">Пошук у списку</span><input class="inp" type="search" autocomplete="off" placeholder="Назва, опис, код або розділ" value=${f.q} onInput=${(e) => setF({ q: e.target.value })}/></label></div>
  <div class="fbar f2"><button type="button" class="btn sec2 fb mb" onClick=${(e) => this.openOv('filt', e.currentTarget)} data-on=${String(fN > 0)} aria-label=${fN ? 'Фільтри, активних: ' + fN : 'Фільтри'}><${Ic} d="M3 6h14M6 10h8M8.500 14h3"/>Фільтри${fN > 0 && html`<b class="cnt">${fN}</b>`}</button>
    ${KEYS.map((k) => html`<select key=${k} class="inp sel dk" aria-label=${LB[k]} data-on=${String(f[k] !== 'all')} value=${f[k]} onChange=${(e) => setF({ [k]: e.target.value })}><${Opts} o=${O[k]} all=${ALL[k]}/></select>`)}
    ${filtered && html`<button type="button" class="btn gho rs" onClick=${reset}>Скинути</button>`}<span class="mu shw" data-on=${String(filtered)} aria-live="polite">${found.length} з ${s.items.length}</span>
    ${s.view === 'list' && by !== 'none' && parts.length > 1 && html`<button type="button" class="btn gho xa" onClick=${() => this.setState({ shut: Object.fromEntries(parts.map((g) => [g.key, allOpen])) })}>${allOpen ? 'Згорнути все' : 'Розгорнути все'}</button>`}
    ${s.view !== 'board' && html`<select class="inp sel gs" data-view=${s.view} aria-label="Групування" value=${by} onChange=${(e) => this.setState({ group: e.target.value, shut: {} })}><option value="m">За модулем</option><option value="st">За станом</option><option value="p">За пріоритетом</option><option value="who">За виконавцем</option><option value="none">Без групування</option></select>`}</div>
  <div style="margin-top:16px">${!found.length ? html`<div class="none"><h3>${f.quick === 'mine' && base.length ? 'На вас ще нічого не призначено' : f.quick === 'late' && base.length ? 'Протермінованих немає' : 'Нічого не знайдено'}</h3><p class="mu" style="margin:4px 0 16px">${f.quick === 'mine' && base.length ? 'Виберіть себе виконавцем у картці функції.' : f.quick === 'late' && base.length ? 'Усі терміни ще попереду або не задані.' : 'Змініть запит або скиньте фільтри.'}</p><button type="button" class="btn sec2" onClick=${reset}>Скинути фільтри</button></div>` : s.view === 'list' ? this.list(s, parts, by, shutOf, WN, can) : s.view === 'board' ? this.board(s, found, WN, can) : this.plan(s, found, parts, WN)}</div>
</main>
${cur && this.inspector(s, cur, O, WN, can)}${s.ov && this.overlay(s, O, ALL, LB, { exp, reset, setF, toV, dark, fits, hit, quick, q, can, people })}
${s.offline && html`<div class="off" role="status">Немає зв’язку. Відновлюю…</div>`}
${s.toast && html`<div class="glass edge tst" role="status" data-out=${String(s.toast.out)}><span style="flex:1;min-width:0;line-height:20px;padding:10px 0">${s.toast.text}</span>${s.toast.act && html`<button type="button" class="btn sec2" onClick=${() => s.toast.run && s.toast.run()}>${s.toast.act}</button>`}</div>`}`;
  }
  list(s, parts, by, shutOf, WN, can) {
    const row = (t) => html`<${Row} key=${t.id} t=${t} sel=${s.taskId === t.id} who=${WN[t.who]} today=${this.today} can=${can} app=${this}/>`;
    return html`<div role="table" aria-label="Функції"><div role="rowgroup"><div class="row hd" role="row"><span role="columnheader" class="c"><span class="sr">Є</span></span><span role="columnheader" class="o2">Код</span><span role="columnheader">Функція</span><span role="columnheader">Стан</span><span role="columnheader" title="Пріоритет">Пріор.</span><span role="columnheader" class="o1">Розділ</span><span role="columnheader" class="o2 w">Виконавець</span><span role="columnheader" style="text-align:right">Термін</span></div></div>
      ${parts.map((g, i) => { const shut = shutOf(g, i), v = cover(g.l), out = []; if (!shut || s.out === g.key) { let sec = null; for (const t of g.l) { if (by === 'm' && t.s !== sec) { sec = t.s; out.push(html`<div class="sct" key=${'s:' + sec + ':' + t.id}>${sec}</div>`); } out.push(row(t)); } }
        return html`<div class=${by === 'none' ? 'grp solo' : 'grp'} key=${g.key} data-g=${g.key}>${by !== 'none' && html`<button type="button" class="gh" onClick=${() => this.fold(g.key, !shut)} aria-expanded=${String(!shut)}><${Ic} s="16" d=${DOWN}/><span>${g.name}</span><span style="flex:1;font-weight:400;color:var(--muted)">${g.l.length}</span><span class="meter" aria-hidden="true"><span style=${`transform:scaleX(${v})`}></span></span><span style="margin-left:4px;font-weight:400;min-width:40px;text-align:right" title="Покриття">${Math.round(v * 100)}%</span></button>`}${out.length > 0 && html`<div class="gb" role="rowgroup" data-s=${shut ? 'out' : 'open'}>${out}</div>`}</div>`; })}</div>`;
  }
  board(s, found, WN, can) {
    return html`<div class="board">${Object.entries(ST).map(([k, name]) => { const l = found.filter((t) => t.st === k), n = s.more[k] || PAGE;
      return html`<section key=${k} class="col" data-over=${String(s.over === k)} onDragOver=${(e) => { if (!this.dragId) return; e.preventDefault(); if (this.state.over !== k) this.setState({ over: k }); }} onDrop=${(e) => { e.preventDefault(); const id = this.dragId; this.dragId = null; this.setState({ over: '' }); if (id) this.status(id, k); }} aria-label=${name}><h3 style="display:flex;justify-content:space-between;padding:4px 4px 0">${name}<span class="mu" style="font-weight:400">${l.length}</span></h3>
        ${l.slice(0, n).map((t) => html`<${Card} key=${t.id} t=${t} sel=${s.taskId === t.id} who=${WN[t.who]} can=${can} app=${this}/>`)}${l.length > n && html`<button type="button" class="btn sec2 moreb" onClick=${() => this.setState({ more: { ...s.more, [k]: n + PAGE } })}>Показати ще ${Math.min(PAGE, l.length - n)}</button>`}</section>`; })}</div>`;
  }
  plan(s, found, parts, WN) {
    const dated = found.filter((t) => t.due), C = { done: 'var(--done)', partial: 'var(--work)', missing: 'var(--control)', unknown: 'var(--w500)', template: 'var(--review)' };
    if (!dated.length) return html`<div class="none"><h3>Термінів ще немає</h3><p class="mu" style="margin-top:4px">Поставте термін у картці функції, і вона з’явиться на шкалі.</p></div>`;
    const all = dated.map((t) => ms(t.due)).concat(ms(this.today)), to = Math.max(...all) + 3 * DAY, from = Math.min(Math.min(...all) - 9 * DAY, to - 42 * DAY), pos = (v) => ((v - from) / (to - from)) * 100, step = Math.max(7, Math.ceil((to - from) / DAY / 70) * 7) * DAY, ticks = [];
    for (let v = from + ((8 - new Date(from).getUTCDay()) % 7) * DAY; v < to - 2 * DAY; v += step) ticks.push({ x: pos(v), l: Math.abs(v - ms(this.today)) < step * 0.7 ? '' : day(new Date(v).toISOString().slice(0, 10)) });
    const now = pos(ms(this.today)), days = [...dated].sort((a, b) => a.due.localeCompare(b.due)), at = days.findIndex((t) => t.due >= this.today), feed = [...days]; feed.splice(at < 0 ? days.length : at, 0, null);
    return html`<div class="plan dk"><div><div class="lane" style="border-top:0;height:40px"><span></span><div class="axis">${ticks.map((w) => html`<span class="mu" style=${`position:absolute;left:${w.x}%;top:10px;padding-left:4px;font-size:12px;white-space:nowrap`}>${w.l}</span>`)}<span style=${`position:absolute;left:${now}%;top:8px;transform:translateX(-50%);padding:0 8px;line-height:24px;border-radius:4px;background:var(--text);color:var(--surface);font-size:12px`}>Сьогодні</span></div></div>
      ${parts.map((g) => { const ends = [], bars = g.l.filter((t) => t.due).sort((a, b) => a.due.localeCompare(b.due)).map((t) => { const x = pos(ms(t.due)); let i = ends.findIndex((v) => x - v > 21.5); if (i < 0) i = ends.length; ends[i] = x; return html`<button key=${t.id} type="button" class="pill" data-open=${t.id} onClick=${(e) => this.openTask(t.id, e.currentTarget)} title=${t.n + ', ' + day(t.due)} style=${`right:${100 - x}%;top:${8 + i * 48}px;--c:${C[t.st]}`}><span style="overflow:hidden;text-overflow:ellipsis">${t.n}</span></button>`; });
        return bars.length > 0 && html`<div class="lane" key=${g.key}><h3 style="padding:16px">${g.name}</h3><div class="axis" style=${`height:${ends.length * 48 + 12}px`}>${ticks.map((w) => html`<i style=${`left:${w.x}%`}></i>`)}<i class="now" style=${`left:${now}%`}></i>${bars}</div></div>`; })}</div></div>
      <p class="mu dk" style="margin-top:12px">Правий край смужки збігається з терміном. Функції без терміну тут не показані: ${found.length - dated.length}.</p>
      <ol class="tl mb">${feed.map((t) => (t ? html`<li key=${t.id} class=${this.late(t) ? 'late' : ''}><span class="dt">${day(t.due)}</span><i style=${'background:' + C[t.st]}></i><button type="button" data-open=${t.id} onClick=${(e) => this.openTask(t.id, e.currentTarget)}><b>${t.n}</b><span class="mu">${ST[t.st]}${WN[t.who] ? ', ' + WN[t.who] : ''}</span></button></li>` : html`<li key="now" class="now"><span class="dt">Сьогодні, ${day(this.today)}</span><i style="background:var(--w500)"></i></li>`))}</ol>`;
  }
  changeText(c) {
    const { m: MN, who: WN } = this.names, v = (x) => { if (x === null || x === '') return 'порожньо'; if (c.field === 'st') return ST[x] || x; if (c.field === 'm') return MN[x] || x; if (c.field === 'who') return WN[x] || x; if (c.field === 'due') return day(x); return x; };
    if (c.field === 'created') return 'Додано функцію'; if (c.field === 'deleted') return c.now === 'true' ? 'Видалено' : 'Відновлено'; if (c.field === 'sub') { try { const l = JSON.parse(c.now); return 'Підзадачі: ' + count(l, (x) => x.d) + ' з ' + l.length; } catch { return 'Підзадачі змінено'; } }
    const a = v(c.was), b = v(c.now); return FIELD[c.field] + ': ' + (String(a).length + String(b).length > 90 ? 'текст змінено' : a + ' → ' + b);
  }
  inspector(s, t, O, WN, can) {
    const set = (c) => this.patch(t.id, c, ''), done = count(t.sub, (x) => x.d), x = s.text, area = (k, l) => html`<label class="fld">${l}<textarea class="inp tall" value=${x[k]} maxlength=${k === 'n' ? 300 : 4000} onInput=${(e) => this.setState({ text: { ...this.state.text, [k]: e.target.value } })}></textarea></label>`;
    const save = () => { const c = {}; for (const k of ['n', 'd', 'note', 's']) if (x[k].trim() !== t[k]) c[k] = x[k].trim(); if ('n' in c && !c.n) return this.say('Назва не може бути порожньою', ''); if ('s' in c && !c.s) return this.say('Вкажіть розділ', ''); this.setState({ text: null }); if (Object.keys(c).length) this.patch(t.id, c, t.id + ': збережено'); };
    return html`<div class="ishade mb" data-out=${String(s.inspOut)} onClick=${() => this.closeTask()}></div><aside class="glass edge insp" role="dialog" aria-labelledby="i-t" data-out=${String(s.inspOut)}><div class="grab mb" onPointerDown=${(e) => this.grab(e, () => this.closeTask())} aria-hidden="true"><i></i></div>
      <div class="ih"><span class="mu" style="flex:1">${t.id}</span>${can && html`<button type="button" class="btn dan" onClick=${() => { this.opener = null; this.patch(t.id, { deleted: true }, t.id + ' видалено', { more: { taskId: null } }); }}>Видалити</button>`}<${Close} id="i-x" go=${() => this.closeTask()}/></div>
      <div class="in" key=${t.id}>${x ? html`${area('n', 'Назва')}${area('d', 'Опис')}${area('note', 'Примітка про стан')}<label class="fld">Розділ<input class="inp" type="text" maxlength="200" value=${x.s} onInput=${(e) => this.setState({ text: { ...this.state.text, s: e.target.value } })}/></label><div class="ft"><button type="button" class="btn sec2" onClick=${() => this.setState({ text: null })}>Скасувати</button><button type="button" class="btn pri" onClick=${save}><i></i>Зберегти</button></div>`
        : html`<h2 id="i-t" style="font-size:20px;line-height:28px;letter-spacing:-.01em;text-wrap:pretty">${t.n}</h2>${t.d && html`<p class="desc" style="font-size:16px;line-height:24px">${t.d}</p>`}${t.note && html`<div><h3>Примітка про стан</h3><p class="desc">${t.note}</p></div>`}<p class="mu">Розділ: ${t.s}</p>${can && html`<button type="button" class="btn sec2" style="align-self:flex-start" onClick=${() => this.setState({ text: { n: t.n, d: t.d, note: t.note, s: t.s } })}>Редагувати текст</button>`}`}
        <div class="two"><label class="fld">Стан<select class="inp" value=${t.st} disabled=${!can} onChange=${(e) => this.status(t.id, e.target.value)}><${Opts} o=${O.st}/></select></label>
          <label class="fld">Пріоритет<select class="inp" value=${t.p} disabled=${!can} onChange=${(e) => set({ p: e.target.value })}><${Opts} o=${[...O.p, ['', 'Без пріоритету']]}/></select></label>
          <label class="fld">Виконавець<select class="inp" value=${t.who === null ? 'none' : String(t.who)} disabled=${!can} onChange=${(e) => set({ who: e.target.value === 'none' ? null : Number(e.target.value) })}><${Opts} o=${t.who !== null && !O.who.some((o) => o[0] === String(t.who)) ? [...O.who, [String(t.who), WN[t.who]]] : O.who}/></select></label>
          <label class="fld">Термін<input class="inp" type="date" value=${t.due} disabled=${!can} onChange=${(e) => { if (!e.target.validity.badInput) set({ due: e.target.value }); }}/></label></div>
        <label class="fld">Модуль<select class="inp" value=${t.m} disabled=${!can} onChange=${(e) => set({ m: e.target.value })}><${Opts} o=${O.m}/></select></label>
        ${this.late(t) && html`<p class="err">Термін минув. Змініть дату або завершіть функцію.</p>`}
        ${(can || t.sub.length > 0) && html`<div><h3 style="display:flex;justify-content:space-between;margin-bottom:8px">Підзадачі<span class="mu" style="font-weight:400">${t.sub.length ? done + ' з ' + t.sub.length : ''}</span></h3>${t.sub.length > 0 && html`<div class="solid">${t.sub.map((y, i) => html`<div class="subt" key=${i + y.t}><label style="display:flex;align-items:center;gap:12px;flex:1;min-width:0;cursor:pointer"><${Check} on=${y.d} off=${!can} flip=${() => set({ sub: t.sub.map((z, j) => (j === i ? { ...z, d: !z.d } : z)) })}/><span>${y.t}</span></label>${can && html`<button type="button" class="btn gho ico rm" onClick=${() => set({ sub: t.sub.filter((z, j) => j !== i) })} aria-label=${'Прибрати: ' + y.t}><${Ic} s="16" d=${X}/></button>`}</div>`)}</div>`}
          ${can && html`<form class="addsub" onSubmit=${(e) => { e.preventDefault(); const i = e.currentTarget.elements[0], v = i.value.trim(); if (v) { i.value = ''; set({ sub: [...t.sub, { t: v, d: false }] }); } }}><input class="inp" type="text" maxlength="200" placeholder="Нова підзадача" aria-label="Нова підзадача" autocomplete="off"/><button type="submit" class="btn sec2">Додати</button></form>`}</div>`}
        <div><h3>Історія</h3>${!s.hist ? html`<p class="mu">Завантажую…</p>` : !s.hist.length ? html`<p class="mu">Змін ще не було.</p>` : html`<ul class="hist">${s.hist.map((c) => html`<li key=${c.id}>${this.changeText(c)}<span class="mu">${c.author}, ${when(c.at)}</span></li>`)}</ul>`}</div>
      </div></aside>`;
  }
  overlay(s, O, ALL, LB, x) {
    const shell = (cls, title, inner, submit) => html`<div class="scrim" data-out=${String(s.ovOut)} onPointerDown=${(e) => { if (e.target === e.currentTarget) { e.preventDefault(); this.closeOv(); } }}><form class=${'glass edge wide ' + cls} role="dialog" aria-modal="true" aria-labelledby="o-t" autocomplete="off" novalidate onSubmit=${submit || ((e) => e.preventDefault())} onKeyDown=${(e) => this.trap(e)}><div class="grab mb" onPointerDown=${(e) => this.grab(e, () => this.closeOv())} aria-hidden="true"><i></i></div><div class="hd2"><h2 id="o-t" tabindex="-1">${title}</h2><${Close} go=${() => this.closeOv()}/></div>${inner}</form></div>`;
    if (s.ov === 'filt') {
      const n = count(s.items, (t) => x.fits(t, s.d) && x.hit(t, x.q) && x.quick[s.f.quick](t));
      return shell('', 'Фільтри', html`<div class="scr">${KEYS.map((k) => html`<label class="fld" key=${k}>${LB[k]}<select class="inp" value=${s.d[k]} onChange=${(e) => this.setState({ d: { ...this.state.d, [k]: e.target.value } })}><${Opts} o=${O[k]} all=${ALL[k]}/></select></label>`)}</div><div class="ft"><button type="button" class="btn sec2" onClick=${() => this.setState({ d: { ...s.d, st: 'all', p: 'all', m: 'all', who: 'all' } })}>Скинути</button><button type="submit" class="btn pri"><i></i>${'Застосувати (' + n + ')'}</button></div>`, (e) => { e.preventDefault(); const d = this.state.d; this.closeOv({ f: { ...this.state.f, st: d.st, p: d.p, m: d.m, who: d.who } }); });
    }
    if (s.ov === 'new') {
      const n = s.n, on = (k, f = (v) => v) => (e) => this.setState({ n: { ...this.state.n, [k]: f(e.target.value) }, nErr: '' }), secs = [...new Set(s.items.filter((t) => t.m === n.m).map((t) => t.s))];
      return shell('', 'Нова функція', html`<div class="scr"><label class="fld">Назва<input class="inp" id="n-name" type="text" maxlength="300" value=${n.n} onInput=${on('n')} aria-invalid=${String(!!s.nErr)}/></label><label class="fld">Опис<textarea class="inp" maxlength="4000" value=${n.d} onInput=${on('d')}></textarea></label>
        <div class="two"><label class="fld">Модуль<select class="inp" value=${n.m} onChange=${on('m')}><${Opts} o=${O.m}/></select></label><label class="fld">Розділ<input class="inp" type="text" list="secs" maxlength="200" value=${n.s} onInput=${on('s')}/><datalist id="secs">${secs.map((v) => html`<option key=${v} value=${v}></option>`)}</datalist></label>
        <label class="fld">Стан<select class="inp" value=${n.st} onChange=${on('st')}><${Opts} o=${O.st}/></select></label><label class="fld">Пріоритет<select class="inp" value=${n.p} onChange=${on('p')}><${Opts} o=${[...O.p, ['', 'Без пріоритету']]}/></select></label>
        <label class="fld">Виконавець<select class="inp" value=${n.who === null ? 'none' : String(n.who)} onChange=${on('who', (v) => (v === 'none' ? null : Number(v)))}><${Opts} o=${O.who}/></select></label><label class="fld">Термін<input class="inp" type="date" value=${n.due} onChange=${on('due')}/></label></div>${s.nErr && html`<p class="err" role="alert">${s.nErr}</p>`}</div>
        <div class="ft"><button type="button" class="btn sec2" onClick=${() => this.closeOv()}>Скасувати</button><button type="submit" class="btn pri"><i></i>Додати функцію</button></div>`, (e) => this.create(e));
    }
    if (s.ov === 'feed') return shell('', 'Останні зміни', html`<div class="scr">${s.uErr && html`<p class="err">${s.uErr}</p>`}${!s.feed ? html`<p class="mu">Завантажую…</p>` : !s.feed.length ? html`<p class="mu">Змін ще не було.</p>` : html`<ul class="hist">${s.feed.map((c) => html`<li key=${c.id}><button type="button" onClick=${() => { this.opener = null; this.closeOv(); this.openTask(c.item); }}>${c.item} ${c.title}</button><br/>${this.changeText(c)}<span class="mu">${c.author}, ${when(c.at)}</span></li>`)}</ul>`}</div>`);
    if (s.ov === 'team') {
      const arm = (k, label, go, cls = 'sec2') => html`<button type="button" class=${'btn ' + (s.arm === k ? 'dan' : cls)} onClick=${() => (s.arm === k ? go() : this.setState({ arm: k }))}>${s.arm === k ? 'Підтвердити' : label}</button>`;
      return shell('xl', 'Команда і доступи', html`<div class="scr">${s.uErr && html`<p class="err" role="alert">${s.uErr}</p>`}
        ${s.link && html`<div class="lnk"><label class="fld">Посилання для входу, діє 72 години й один раз<input class="inp" type="text" readonly value=${s.link} onFocus=${(e) => e.target.select()}/></label><button type="button" class="btn pri" onClick=${() => this.copy(s.link)}><i></i>Копіювати</button></div>`}
        <div>${(s.users || []).map((u) => html`<div class="usr" key=${u.id}><span><b>${u.name}</b><br/><span class="mu">${u.email}${!u.active ? ', вимкнено' : u.ready ? '' : u.waiting ? ', чекає на вхід' : ', посилання застаріло'}</span></span><select class="inp" aria-label=${'Роль: ' + u.name} value=${u.role} onChange=${(e) => this.userDo('PATCH', { id: u.id, role: e.target.value })}><${Opts} o=${Object.entries(ROLE)}/></select>${arm('r' + u.id, 'Нове посилання', () => this.userDo('PATCH', { id: u.id, reset: true }))}${u.active ? arm('a' + u.id, 'Вимкнути', () => this.userDo('PATCH', { id: u.id, active: false })) : html`<button type="button" class="btn sec2" onClick=${() => this.userDo('PATCH', { id: u.id, active: true })}>Увімкнути</button>`}</div>`)}</div>
        <h3>Додати людину</h3><div class="two"><label class="fld">Ім’я<input class="inp" type="text" name="nm" maxlength="100"/></label><label class="fld">Пошта<input class="inp" type="text" inputmode="email" name="em" maxlength="200" autocapitalize="off"/></label></div><label class="fld">Роль<select class="inp" name="rl"><${Opts} o=${[['editor', 'Редактор: змінює функції'], ['viewer', 'Перегляд: лише читає'], ['admin', 'Адміністратор: керує доступами']]}/></select></label></div>
        <div class="ft"><button type="submit" class="btn pri"><i></i>Створити посилання</button></div>`, async (e) => { e.preventDefault(); const f = e.currentTarget, v = (k) => f.elements[k].value; if (await this.userDo('POST', { name: v('nm'), email: v('em'), role: v('rl') })) { f.elements.nm.value = f.elements.em.value = ''; f.querySelector('.scr').scrollTop = 0; } });
    }
    // палітра команд
    const c = s.cq.trim().toLowerCase(), then = (fn) => () => { this.closeOv(); fn(); };
    const cmds = [...(x.can ? [['Додати функцію', () => this.openOv('new'), 1]] : []), [x.dark ? 'Світла тема' : 'Темна тема', () => this.setState({ theme: x.dark ? 'light' : 'dark' })], ['Показати прогалини P0', () => x.setF({ ...FREE, quick: 'gaps' })], ['Показати мої', () => x.setF({ ...FREE, quick: 'mine' })], ['Показати протерміновані', () => x.setF({ ...FREE, quick: 'late' })], ['Скинути фільтри', x.reset], ['Вигляд: список', x.toV('list')], ['Вигляд: дошка', x.toV('board')], ['Вигляд: план', x.toV('plan')], ['Останні зміни', () => this.openOv('feed'), 1], ...(s.me.role === 'admin' ? [['Команда і доступи', () => this.openOv('team'), 1]] : []), ['Експорт у CSV', x.exp]].map(([l, run, stay]) => ({ k: 'Команда', l, r: '', run: stay ? run : then(run) }));
    const hits = c ? s.items.filter((t) => x.hit(t, c)).sort((a, b) => ((b.id + ' ' + b.n).toLowerCase().includes(c)) - ((a.id + ' ' + a.n).toLowerCase().includes(c))).slice(0, 20).map((t) => ({ k: t.id, l: t.n, r: ST[t.st], run: () => { this.opener = null; this.closeOv(); this.openTask(t.id); } })) : [];
    const items = c ? [...cmds.filter((o) => o.l.toLowerCase().includes(c)), ...hits] : cmds, ci = Math.min(s.ci, Math.max(0, items.length - 1));
    const keys = (e) => { const n = items.length; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (n) this.setState({ ci: (ci + (e.key === 'ArrowDown' ? 1 : n - 1)) % n }); } else if (e.key === 'Enter') { e.preventDefault(); if (items[ci]) items[ci].run(); } };
    return html`<div class="scrim hi" data-out=${String(s.ovOut)} onPointerDown=${(e) => { if (e.target === e.currentTarget) { e.preventDefault(); this.closeOv(); } }}><section class="glass edge cmd" role="dialog" aria-modal="true" aria-label="Пошук і команди" onKeyDown=${(e) => this.trap(e)}><div class="cq"><input class="inp" id="c-q" type="text" autocomplete="off" role="combobox" aria-expanded="true" aria-controls="c-l" aria-activedescendant=${items.length ? 'c-' + ci : ''} placeholder="Функція або команда" value=${s.cq} onInput=${(e) => this.setState({ cq: e.target.value, ci: 0 })} onKeyDown=${keys} style="height:48px;font-size:16px"/><${Close} go=${() => this.closeOv()}/></div>
      <div class="res" id="c-l" role="listbox" aria-label="Результати">${items.map((o, i) => html`<div class="opt" role="option" key=${o.k + o.l} id=${'c-' + i} aria-selected=${String(i === ci)} onPointerMove=${() => { if (this.state.ci !== i) this.setState({ ci: i }); }} onClick=${o.run}><span class="mu" style="flex:0 0 72px">${o.k}</span><span>${o.l}</span><span class="mu">${o.r}</span></div>`)}${!items.length && html`<p class="mu" style="padding:16px 12px">Нічого не знайдено. Спробуйте код, назву або слово з опису.</p>`}</div></section></div>`;
  }
}
// у чужій рамці портал не показується
if (window.top === window.self) render(h(App), document.getElementById('app'));
