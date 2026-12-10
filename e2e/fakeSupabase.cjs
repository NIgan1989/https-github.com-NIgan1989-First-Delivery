// In-memory fake of the Supabase REST + Auth APIs, served through Playwright routing.
// Lets us drive the real app end-to-end without touching the production database.
const crypto = require('crypto');

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const makeJwt = (user) =>
  `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: user.id, email: user.email, role: 'authenticated', aud: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600 * 24 })}.sig`;

const hours = (h) => new Date(Date.now() + h * 3600e3).toISOString();

function seed() {
  const users = [
    { id: 'u-admin', email: 'aidar.karabalayev@firstdelivery.kz', password: 'test1234', name: 'Айдар Карабалаев', role: 'ADMIN', company_name: 'First Delivery', phone: '+77001112233', job_title: 'Директор филиала', city: 'Павлодар' },
    { id: 'u-p1', email: 'partner.pvl@test.kz', password: 'test1234', name: 'Асқар Сұлейменов', role: 'PARTNER', company_name: 'ТОО СпецСтрой', phone: '+77012223344', job_title: 'Прораб', city: 'Павлодар' },
    { id: 'u-p2', email: 'partner.atr@test.kz', password: 'test1234', name: 'Ерлан Жумабаев', role: 'PARTNER', company_name: 'ТОО АтырауМонтаж', phone: '+77023334455', job_title: 'Инженер', city: 'Атырау' },
  ];
  const eq = (id, name, type, price, city, avail = true, extra = {}) => ({
    id, name, type, description: `Гос. номер: ${Math.floor(100 + Math.random() * 800)} AB 14. Описание техники ${name}.`,
    price_per_day: price, image_url: `https://upload.wikimedia.org/fake/${id}.jpg`, is_available: avail,
    ai_summary: null, last_maintenance_date: extra.lm ?? '2025-01-10', maintenance_history: extra.mh ?? [{ date: '2025-01-10', description: 'Замена масла' }],
    city, created_at: new Date(Date.now() - Math.random() * 1e9).toISOString(),
  });
  const equipment = [
    eq('h-zoomlion-700', 'Автокран ZOOMLION ZTV700V (70т)', 'HEAVY', 30000, 'Павлодар'),
    eq('h-xcmg-25', 'Автокран XCMG QY25K5-I (25т)', 'HEAVY', 15000, 'Атырау '),
    eq('l-jcb-3cx', 'Экскаватор-погрузчик JCB 3CX Super', 'LIGHT', 12000, 'Павлодар'),
    eq('l-hitachi-330', 'Гусеничный экскаватор Hitachi ZX330', 'LIGHT', 20000, 'Атырау'),
    eq('l-shantui-sd16', 'Бульдозер Shantui SD16', 'LIGHT', 18000, 'Павлодар', false, { lm: null, mh: [] }),
    eq('c-gazelle-3302', 'ГАЗ-3302 "Газель"', 'HEAVY', 4000, 'Павлодар'),
    eq('c-toyota-hilux', 'Toyota Hilux Pickup', 'CARS', 5000, 'Атырау'),
  ];
  const rq = (id, user_id, equipment_id, status, startH, endH, price, extra = {}) => ({
    id, user_id, equipment_id, status, start_date: hours(startH), end_date: hours(endH), total_price: price,
    rent_details: `${endH - startH} ч.`, waybill_data: extra.waybill ?? null, created_at: hours(-100 + Math.random()),
  });
  const requests = [
    rq('req-active-0001', 'u-p1', 'l-jcb-3cx', 'APPROVED', -2, 6, 96000),
    rq('req-future-0002', 'u-p2', 'l-hitachi-330', 'APPROVED', 48, 56, 160000),
    rq('req-pending-0003', 'u-p1', 'h-zoomlion-700', 'PENDING', 24, 28, 120000),
    rq('req-pending-0004', 'u-p2', 'c-toyota-hilux', 'PENDING', 72, 80, 40000),
    rq('req-reject-0005', 'u-p1', 'h-xcmg-25', 'REJECTED', 10, 14, 60000),
    rq('req-past-00006', 'u-p1', 'c-gazelle-3302', 'APPROVED', -50, -40, 40000, { waybill: { driverName: 'Иванов И.И.', licenseNumber: 'AB123456', mechanicName: 'Петров', dispatcherName: 'Сидоров' } }),
  ];
  return { users, tables: { equipment, requests, equipment_partner_contracts: [], profiles: users.map(({ password, ...p }) => ({ ...p, avatar_url: null })) } };
}

function parseFilters(url) {
  const filters = [];
  let order = null;
  for (const [k, v] of url.searchParams) {
    if (k === 'select' || k === 'columns' || k === 'on_conflict' || k === 'limit') continue;
    if (k === 'order') { const [col, dir] = v.split('.'); order = { col, desc: dir === 'desc' }; continue; }
    const m = v.match(/^(eq|in|neq)\.(.*)$/);
    if (m) filters.push({ col: k, op: m[1], val: m[2] });
  }
  return { filters, order };
}
const match = (row, filters) => filters.every(({ col, op, val }) => {
  const rv = row[col] == null ? '' : String(row[col]);
  if (op === 'eq') return rv === val;
  if (op === 'neq') return rv !== val;
  if (op === 'in') return val.replace(/^\(|\)$/g, '').split(',').map(s => s.replace(/^"|"$/g, '')).includes(rv);
  return true;
});

function createFake(opts = {}) {
  const db = seed();
  const log = [];
  const sessions = new Map(); // token -> user
  const recoveries = []; // emails a reset link was requested for
  const json = (route, status, body, headers = {}) =>
    route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', ...headers }, body: body === undefined ? '' : JSON.stringify(body) });
  const authUser = (u) => ({ id: u.id, aud: 'authenticated', role: 'authenticated', email: u.email, email_confirmed_at: '2025-01-01T00:00:00Z', user_metadata: { full_name: u.name }, app_metadata: { provider: 'email' }, created_at: '2025-01-01T00:00:00Z' });
  const issue = (u) => {
    const access_token = makeJwt(u);
    sessions.set(access_token, u);
    return { access_token, token_type: 'bearer', expires_in: 86400, expires_at: Math.floor(Date.now() / 1000) + 86400, refresh_token: 'r-' + u.id, user: authUser(u) };
  };

  async function handle(route) {
    const req = route.request();
    const url = new URL(req.url());
    const method = req.method();
    if (method === 'OPTIONS') return route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
    const path = url.pathname;
    let body = null;
    try { body = req.postData() ? JSON.parse(req.postData()) : null; } catch { }
    log.push({ method, path: path + url.search, body });

    // ---- AUTH ----
    if (path === '/auth/v1/token') {
      const gt = url.searchParams.get('grant_type');
      if (gt === 'password') {
        const u = db.users.find(x => x.email.toLowerCase() === String(body.email).toLowerCase());
        if (!u || u.password !== body.password) return json(route, 400, { error: 'invalid_grant', error_description: 'Invalid login credentials', msg: 'Invalid login credentials' });
        return json(route, 200, issue(u));
      }
      if (gt === 'refresh_token') {
        const u = db.users.find(x => 'r-' + x.id === body.refresh_token);
        if (!u) return json(route, 400, { error: 'invalid_grant', error_description: 'Invalid Refresh Token' });
        return json(route, 200, issue(u));
      }
    }
    if (path === '/auth/v1/user') {
      const tok = (req.headers()['authorization'] || '').replace('Bearer ', '');
      const u = sessions.get(tok);
      if (!u) return json(route, 401, { msg: 'invalid token' });
      if (method === 'PUT' && body?.password) u.password = body.password;
      return json(route, 200, authUser(u));
    }
    if (path === '/auth/v1/recover') {
      recoveries.push(body.email);
      return json(route, 200, {});
    }
    if (path === '/auth/v1/logout') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' } });
    if (path === '/auth/v1/signup') {
      if (db.users.find(x => x.email === body.email)) return json(route, 400, { msg: 'User already registered', error_code: 'user_already_exists' });
      const u = { id: 'u-' + crypto.randomUUID().slice(0, 8), email: body.email, password: body.password, name: body.data?.name, role: 'PARTNER' };
      db.users.push(u);
      if (opts.confirmEmail === false) return json(route, 200, issue(u));
      return json(route, 200, { ...authUser(u), email_confirmed_at: null, identities: [{ id: u.id }] });
    }

    // ---- REST ----
    const tm = path.match(/^\/rest\/v1\/(\w+)/);
    if (tm) {
      const table = db.tables[tm[1]];
      if (!table) return json(route, 404, { message: 'no table' });
      const { filters, order } = parseFilters(url);
      const single = (req.headers()['accept'] || '').includes('vnd.pgrst.object');
      const wantRep = (req.headers()['prefer'] || '').includes('return=representation');
      const reply = (rows) => single ? (rows.length ? json(route, 200, rows[0]) : json(route, 406, { message: 'no rows' })) : json(route, 200, rows);
      if (tm[1] === 'equipment_partner_contracts') { // mimic RLS: admins only
        const u = sessions.get((req.headers()['authorization'] || '').replace('Bearer ', ''));
        const isAdmin = u && db.tables.profiles.find(p => p.id === u.id)?.role === 'ADMIN';
        if (!isAdmin) return method === 'GET' ? reply([]) : json(route, 403, { code: '42501', message: 'new row violates row-level security policy' });
      }
      if (opts.failWrites && method !== 'GET') return json(route, 403, { code: '42501', message: 'new row violates row-level security policy' });
      if (method === 'GET' || method === 'HEAD') {
        let rows = table.filter(r => match(r, filters));
        if (tm[1] === 'requests') { // mimic RLS: partner sees own + APPROVED, admin sees all
          const u = sessions.get((req.headers()['authorization'] || '').replace('Bearer ', ''));
          const isAdmin = u && db.tables.profiles.find(p => p.id === u.id)?.role === 'ADMIN';
          if (!isAdmin) rows = rows.filter(r => (u && r.user_id === u.id) || r.status === 'APPROVED');
        }
        if (order) rows = [...rows].sort((a, b) => (a[order.col] > b[order.col] ? 1 : -1) * (order.desc ? -1 : 1));
        return reply(rows);
      }
      if (method === 'POST') {
        const items = Array.isArray(body) ? body : [body];
        const out = [];
        for (const it of items) {
          const key = url.searchParams.get('on_conflict') || 'id';
          const row = key === 'id' ? { id: it.id || crypto.randomUUID(), created_at: new Date().toISOString(), ...it } : { ...it };
          const i = table.findIndex(r => r[key] === row[key]);
          if (i >= 0) table[i] = { ...table[i], ...row }; else table.push(row);
          out.push(row);
        }
        return wantRep ? reply(out) : route.fulfill({ status: 201, headers: { 'access-control-allow-origin': '*' } });
      }
      if (method === 'PATCH') {
        const rows = table.filter(r => match(r, filters));
        rows.forEach(r => Object.assign(r, body));
        return wantRep ? reply(rows) : route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' } });
      }
      if (method === 'DELETE') {
        for (let i = table.length - 1; i >= 0; i--) if (match(table[i], filters)) table.splice(i, 1);
        return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' } });
      }
    }
    return json(route, 404, { message: 'unhandled ' + path });
  }
  // Simulates opening the link from the reset email: returns the URL hash Supabase would add.
  const recoveryHash = (email) => {
    const u = db.users.find(x => x.email === email);
    const s = issue(u);
    return `#access_token=${s.access_token}&expires_at=${s.expires_at}&expires_in=86400&refresh_token=${s.refresh_token}&token_type=bearer&type=recovery`;
  };
  return { db, log, handle, recoveries, recoveryHash };
}

const COLORS = ['#f59e0b', '#3b82f6', '#10b981', '#ef4444', '#8b5cf6', '#ec4899'];
function placeholderImage(route) {
  const name = new URL(route.request().url()).pathname.split('/').pop();
  const c = COLORS[name.length % COLORS.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="100%" height="100%" fill="${c}"/><text x="50%" y="50%" font-size="40" text-anchor="middle" fill="#fff" font-family="sans-serif">${name}</text></svg>`;
  return route.fulfill({ status: 200, contentType: 'image/svg+xml', body: svg });
}

module.exports = { createFake, placeholderImage };
