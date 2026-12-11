// End-to-end walk through every rental scenario of First Delivery against a fake backend.
const { chromium } = require('playwright');
const { createFake, placeholderImage } = require('./fakeSupabase.cjs');
const fs = require('fs');

const BASE = process.env.BASE || 'http://localhost:5173';
const OUT = process.env.OUT || '/tmp/shots';
for (const d of ['', '/partner', '/admin', '/mobile']) fs.mkdirSync(OUT + d, { recursive: true });
const results = [];
let cur = null;

async function setup(browser, { mobile = false, fakeOpts = {} } = {}) {
  const ctx = await browser.newContext(mobile
    ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, permissions: ['geolocation'], geolocation: { latitude: 52.2873, longitude: 76.9674 } }
    : { viewport: { width: 1440, height: 900 }, permissions: ['geolocation'], geolocation: { latitude: 52.2873, longitude: 76.9674 } });
  const fake = createFake(fakeOpts);
  await ctx.route(/supabase\.co/, r => fake.handle(r));
  await ctx.route(/upload\.wikimedia|freepik|alicdn|grainy-gradients|picsum/, placeholderImage);
  await ctx.route(/\/api\/generate-advice/, r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ advice: 'Тестовый AI-совет: техника подходит для работ.' }) }));
  const page = await ctx.newPage(); page.setDefaultTimeout(6000);
  page.errors = []; page.dialogs = [];
  page.on('console', m => { if (m.type() === 'error' && !/WebSocket|favicon|ERR_TUNNEL|Failed to load resource/.test(m.text())) page.errors.push(m.text().slice(0, 300)); });
  page.on('pageerror', e => page.errors.push('PAGEERROR ' + e.message));
  page.on('dialog', async d => { page.dialogs.push(d.type() + ': ' + d.message()); await d.accept(); });
  page.on('download', d => page.dialogs.push('download: ' + d.suggestedFilename()));
  return { ctx, page, fake };
}

async function step(page, name, fn) {
  const r = { name, ok: true, notes: [] };
  cur = r;
  const e0 = page.errors.length, d0 = page.dialogs.length;
  try { await fn(r); } catch (e) { r.ok = false; r.notes.push('FAIL: ' + e.message.split('\n')[0]); }
  const newErr = page.errors.slice(e0); if (newErr.length) r.notes.push('console errors: ' + newErr.join(' | '));
  const newDlg = page.dialogs.slice(d0); if (newDlg.length) r.notes.push('dialogs: ' + newDlg.join(' | '));
  results.push(r);
  console.log((r.ok ? 'OK  ' : 'FAIL') + ' ' + name + (r.notes.length ? '\n      ' + r.notes.join('\n      ') : ''));
}
const note = (s) => cur.notes.push(s);
const expect = (cond, msg) => { if (!cond) throw new Error(msg); };
const shot = (page, file) => page.screenshot({ path: `${OUT}/${file}.png`, fullPage: false });
const overflow = async (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const text = (page) => page.evaluate(() => document.body.innerText);

async function login(page, email, mobile) {
  await page.goto(BASE);
  await page.waitForSelector('#email', { timeout: 15000 });
  await page.fill('#email', email); await page.fill('#password', 'test1234');
  await page.click('button[type=submit]');
  await page.waitForSelector('main', { timeout: 15000 });
  await page.waitForTimeout(800);
}
async function nav(page, label, mobile) {
  // Desktop: «Профиль» is in the avatar menu, not a tab
  if (label === 'Профиль' && !mobile) {
    if (!(await page.locator('[role=menu]').count())) { await page.getByRole('button', { name: /^(Аккаунт|Account)$/ }).click(); await page.waitForTimeout(200); }
    await page.locator('[role=menu] [role=menuitem]', { hasText: 'Профиль' }).first().click();
    await page.waitForTimeout(500); return;
  }
  // Calendar is now a segment of «Аренды» / «Заявки»
  if (label === 'Календарь') {
    await page.locator('[role=tablist][aria-label="Вид"] [role=tab]', { hasText: 'Календарь' }).first().click().catch(async () => {
      const tab = await page.locator('nav[aria-label=Main]:visible').first().getByRole('button', { name: /^(Аренды|Заявки)$/ }).first();
      await tab.click(); await page.waitForTimeout(300);
      await page.locator('[role=tablist][aria-label="Вид"] [role=tab]', { hasText: 'Календарь' }).first().click();
    });
    await page.waitForTimeout(500); return;
  }
  // desktop: top pill bar; mobile: floating tab bar (icon-only tabs carry aria-label)
  const alias = { 'Мои аренды': 'Аренды', 'Парк техники': 'Парк', 'Каталог': 'Техника' };
  const scope = page.locator('nav[aria-label=Main]:visible').first();
  await scope.getByRole('button', { name: alias[label] || label, exact: true }).first().click();
  await page.waitForTimeout(500);
}

async function partnerFlow(browser, mobile) {
  const P = mobile ? 'mobile/partner-' : 'partner/';
  const { ctx, page, fake } = await setup(browser, { mobile });
  const tag = mobile ? '[моб] ' : '[ПК] ';

  await step(page, tag + 'Экран входа: отображение', async () => {
    await page.goto(BASE); await page.waitForSelector('#email'); await page.waitForTimeout(600);
    await shot(page, P + '01-login');
    const o = await overflow(page); if (o > 0) note('горизонтальная прокрутка ' + o + 'px');
  });
  await step(page, tag + 'Вход с неверным паролем показывает ошибку', async () => {
    await page.fill('#email', 'partner.pvl@test.kz'); await page.fill('#password', 'wrong');
    await page.click('button[type=submit]'); await page.waitForTimeout(2500);
    const t = await text(page); note('сообщение: ' + (t.match(/Invalid[^\n]*|Ошибка[^\n]*/)?.[0] || 'нет'));
    expect(/Invalid login credentials|Ошибка/.test(t), 'нет сообщения об ошибке');
    await shot(page, P + '02-login-error');
  });
  await step(page, tag + 'Переключение на регистрацию и обратно', async () => {
    await page.getByRole('tab').nth(1).click(); await page.waitForTimeout(300);
    expect(await page.locator('#name').isVisible(), 'нет поля имени');
    await shot(page, P + '03-signup');
    await page.fill('#name', 'Тест Тестов'); await page.selectOption('#company', '__other'); await page.fill('#company-other', 'ТОО Тест');
    await page.fill('#email', 'new.user@test.kz'); await page.fill('#password', 'test1234');
    await page.click('button[type=submit]'); await page.waitForTimeout(1500);
    const t = await text(page); expect(/Регистрация успешна/.test(t), 'нет сообщения об успешной регистрации');
  });

  await step(page, tag + 'Забыли пароль: запрос письма', async () => {
    await page.goto(BASE); await page.waitForSelector('#email');
    await page.getByRole('button', { name: 'Забыли пароль?' }).click();
    await page.fill('#reset-email', 'partner.pvl@test.kz');
    await shot(page, P + '02b-reset-request');
    await page.getByRole('button', { name: 'Отправить ссылку' }).click(); await page.waitForTimeout(1000);
    expect(fake.recoveries.includes('partner.pvl@test.kz'), 'запрос на сброс не отправлен');
    expect(/отправили на почту ссылку/.test(await text(page)), 'нет сообщения об отправке');
    await page.getByText('Вернуться ко входу').click();
    expect(await page.locator('#password').count(), 'не вернулись ко входу');
  });
  await step(page, tag + 'Забыли пароль: ссылка из письма → новый пароль → вход', async () => {
    await page.goto('about:blank');
    await page.goto(BASE + '/' + fake.recoveryHash('partner.pvl@test.kz')); await page.waitForTimeout(1500);
    expect(/Новый пароль/.test(await text(page)), 'не открылся экран нового пароля');
    await shot(page, P + '02c-set-new-password');
    await page.fill('#new-password', 'abc'); await page.fill('#confirm-password', 'abc');
    await page.getByRole('button', { name: 'Сохранить пароль' }).click(); await page.waitForTimeout(300);
    expect(/не короче 6/.test(await text(page)), 'нет проверки длины');
    await page.fill('#new-password', 'newpass1'); await page.fill('#confirm-password', 'newpass1');
    await page.getByRole('button', { name: 'Сохранить пароль' }).click(); await page.waitForTimeout(1000);
    const u = fake.db.users.find(x => x.email === 'partner.pvl@test.kz'); note('пароль в базе ' + (u.password === 'newpass1' ? 'обновлён' : 'НЕ обновлён'));
    expect(u.password === 'newpass1', 'пароль не обновлён');
    await page.getByRole('button', { name: 'Продолжить' }).click(); await page.waitForTimeout(1500);
    expect(await page.locator('main').count(), 'после смены пароля не открылось приложение');
    expect(!page.url().includes('access_token'), 'токен остался в адресной строке');
    u.password = 'test1234';
    await page.evaluate(() => localStorage.clear());
  });
  await step(page, tag + 'Вход партнёра → сразу список техники', async () => {
    await login(page, 'partner.pvl@test.kz', mobile);
    const t0 = await text(page); expect(/Каталог техники/.test(t0), 'партнёр не попал в список техники');
    expect(!/Популярное/.test(t0), 'остался старый главный экран');
    await shot(page, P + '03-home');
  });
  await step(page, tag + 'Главная → каталог', async () => {
    await nav(page, 'Каталог', mobile);
    const t = await text(page); expect(/Каталог|Catalog/.test(t), 'каталог не открылся');
    const cards = await page.locator('main h3').count(); note('карточек техники: ' + cards);
    expect(cards >= 7, 'мало карточек: ' + cards);
    await shot(page, P + '04-catalog');
    const o = await overflow(page); if (o > 0) note('горизонтальная прокрутка ' + o + 'px');
  });
  await step(page, tag + 'Каталог: вкладки категорий', async () => {
    for (const [lab, min] of [['ГПМ', 1], ['Спецтехника', 1], ['Машины', 1]]) {
      const b = page.locator('main button', { hasText: new RegExp('^' + lab, 'i') }).first();
      if (!(await b.count())) { note('нет вкладки ' + lab); continue; }
      await b.click(); await page.waitForTimeout(300);
      const names = await page.locator('main h3').allInnerTexts(); note(lab + ': ' + names.length + ' (' + names.join('; ').slice(0, 150) + ')');
    }
    await page.locator('main button', { hasText: /^Все/ }).first().click();
  });
  await step(page, tag + 'Каталог: фильтр по городу (Павлодар/Атырау)', async () => {
    const opts = await page.locator('main select option').allInnerTexts(); note('города в списке: ' + opts.join(', '));
    await page.locator('main select').selectOption({ label: 'Атырау' }); await page.waitForTimeout(300);
    const names = await page.locator('main h3').allInnerTexts(); note('Атырау: ' + names.length + ' шт.');
    expect(names.length === 3, 'ожидалось 3 единицы в Атырау, получено ' + names.length);
    await page.locator('main select').selectOption('ALL');
  });
  await step(page, tag + 'Каталог: поиск', async () => {
    await page.locator('main input[type=search]').first().fill('кран'); await page.waitForTimeout(300);
    const n = await page.locator('main h3').count(); note('по «кран»: ' + n);
    expect(n === 2, 'ожидалось 2');
    await page.locator('main input[type=search]').first().fill('');
  });
  await step(page, tag + 'Каталог: сортировка по цене', async () => {
    const btn = page.locator('main button', { hasText: /По цене/i }).first();
    note('подпись кнопки сортировки: «' + (await btn.innerText()).trim() + '»');
    await btn.click(); await page.waitForTimeout(300);
    const prices = await page.locator('main').evaluate(m => [...m.querySelectorAll('h3')].map(h => { let e = h; while (e && !/₸/.test(e.innerText)) e = e.parentElement; return Number((e?.innerText.match(/(\d[\d\s\u00a0]*)\s?₸/)?.[1] || '').replace(/\D/g, '')); }));
    note('цены после сортировки: ' + prices.join(','));
    expect(prices.every((p, i) => i === 0 || prices[i - 1] <= p), 'не отсортировано по возрастанию');
    await btn.click(); await btn.click();
  });
  await step(page, tag + 'Каталог: «Рядом со мной»', async () => {
    const b = page.locator('main button', { hasText: /Рядом|Near/i }).first();
    const target = (await b.count()) ? b : page.locator('main button:has(svg)').nth(0);
    await target.click(); await page.waitForTimeout(800);
    const n = await page.locator('main h3').count(); note('карточек после «Рядом со мной»: ' + n);
    await shot(page, P + '05-near-me');
    const empty = /Ничего не найдено/.test(await text(page));
    expect(!empty && n === 4, 'ожидалось 4 единицы в Павлодаре, а список ' + (empty ? 'пуст' : n));
    await target.click();
  });
  if (!mobile) await step(page, tag + 'Каталог: режим списка', async () => {
    await page.goto(BASE); await page.waitForSelector('main'); await page.waitForTimeout(800); await nav(page, 'Каталог', mobile);
    const toggles = page.locator('main [aria-label=Grid], main [aria-label=List]');
    await toggles.nth(1).click(); await page.waitForTimeout(400);
    await shot(page, P + '06-catalog-list');
    const o = await overflow(page); if (o > 0) note('горизонтальная прокрутка ' + o + 'px');
    await toggles.nth(0).click();
  });
  await step(page, tag + 'Карточка: AI-совет', async () => {
    // phones open the compact list by default; the AI button lives on grid cards
    const grid = page.locator('main [aria-label=Grid]'); if (await grid.count()) { await grid.first().click(); await page.waitForTimeout(300); }
    const b = page.locator('main button', { hasText: /AI/i }).first();
    expect(await b.count(), 'нет кнопки AI');
    await b.click(); await page.waitForTimeout(1500);
    note('после клика: ' + ((await text(page)).match(/Тестовый AI-совет|Демо-анализ/)?.[0] || 'совет не появился'));
    // close modal if card click opened it
    const close = page.getByRole('button', { name: 'Закрыть', exact: true }); if (await close.count()) await close.first().click();
  });

  // Card tap opens the detail sheet; its main button opens the booking form
  const openRent = async (name) => {
    await page.locator('main h3', { hasText: name }).first().click(); await page.waitForTimeout(400);
    const sheet = page.locator('[role=dialog][aria-labelledby=eq-title]');
    if (await sheet.count()) { await sheet.locator('button', { hasText: /Арендовать|Забронировать/ }).last().click(); await page.waitForTimeout(400); }
  };
  await step(page, tag + 'Карточка: детали, занятость и избранное', async () => {
    await page.locator('main h3', { hasText: 'JCB' }).first().click(); await page.waitForTimeout(400);
    const sheet = page.locator('[role=dialog][aria-labelledby=eq-title]');
    expect(await sheet.count(), 'не открылась карточка техники');
    expect(/Частично занято/.test(await sheet.innerText()), 'нет календаря занятости');
    await shot(page, P + '06b-equipment-sheet');
    await sheet.getByRole('button', { name: 'В избранное' }).click(); await page.waitForTimeout(200);
    await sheet.getByRole('button', { name: 'Закрыть' }).click(); await page.waitForTimeout(300);
    const favChip = page.locator('main button', { hasText: 'Избранное' });
    expect(await favChip.count(), 'нет фильтра «Избранное»');
    await favChip.first().click(); await page.waitForTimeout(300);
    const n = await page.locator('main h3').count(); expect(n === 1, 'в избранном ожидалась 1 единица, а их ' + n);
    await favChip.first().click(); await page.waitForTimeout(200);
  });
  // Booking form helpers: pick a day in the calendar and a time slot
  const dlg = () => page.locator('[role=dialog][aria-labelledby=rent-title]');
  const dayLabel = (d) => page.evaluate((ts) => new Date(ts).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }), d.getTime());
  const pickDay = async (d) => {
    const lab = await dayLabel(d);
    let cell = dlg().locator(`button[aria-label^="${lab}:"]`);
    if (!(await cell.count())) { await dlg().getByRole('button', { name: 'Следующий месяц' }).click(); await page.waitForTimeout(150); }
    await dlg().locator(`button[aria-label^="${lab}:"]`).first().click(); await page.waitForTimeout(150);
  };
  const openTime = async (which) => { await dlg().locator('button[aria-expanded]', { hasText: which }).click(); await page.waitForTimeout(150); };
  const slot = (hhmm) => dlg().getByRole('button', { name: hhmm, exact: true });
  const pad = n => String(n).padStart(2, '0');

  await step(page, tag + 'Бронирование: занятое время закрыто (JCB)', async () => {
    await openRent('JCB');
    expect(/Ближайшие брони/.test(await dlg().innerText()), 'нет списка ближайших броней');
    await shot(page, P + '07-rent-modal-busy');
    const now = new Date(); const h = now.getHours() + 1;
    if (h <= 22) {
      await pickDay(now); await openTime('Начало');
      expect(await slot(pad(h) + ':00').isDisabled(), 'занятый слот ' + pad(h) + ':00 доступен');
      note('слот ' + pad(h) + ':00 закрыт, на день показано: ' + ((await dlg().innerText()).match(/занято: [^\n]+/)?.[0] || '—'));
    } else note('поздний вечер: проверка слотов пропущена');
    await dlg().getByRole('button', { name: 'Закрыть', exact: true }).last().click(); await page.waitForTimeout(300);
  });
  await step(page, tag + 'Бронирование: конец раньше начала недоступен', async () => {
    await openRent('ZOOMLION');
    const d = new Date(Date.now() + 3 * 86400e3); await pickDay(d);
    await openTime('Начало'); await slot('09:00').click();
    await openTime('Окончание');
    await shot(page, P + '07b-rent-time-slots');
    expect(await slot('08:00').isDisabled(), 'окончание раньше начала можно выбрать');
    await slot('14:00').click();
  });
  await step(page, tag + 'Бронирование: создание заявки (Zoomlion, 3 дня вперёд, 5 ч., место работ)', async () => {
    const t = await text(page); note('итого в окне: ' + (t.match(/Итого\s*\n?\s*([\d\s ]+₸)/)?.[1] || '?'));
    expect(/150[\s ]?000/.test(t), 'сумма не 150 000 ₸');
    await dlg().getByRole('button', { name: 'Забронировать' }).click(); await page.waitForTimeout(300);
    expect(/Укажите, где будет работать техника/.test(await dlg().innerText()), 'нет ошибки о месте работ');
    await page.fill('#work-site', 'Павлодар, ПНХЗ, цех 3');
    await shot(page, P + '08-rent-modal-filled');
    await dlg().getByRole('button', { name: 'Забронировать' }).click(); await page.waitForTimeout(1500);
    const req = fake.db.tables.requests.find(r => r.equipment_id === 'h-zoomlion-700' && r.total_price === 150000);
    expect(req, 'заявка не сохранилась в базе'); note('в базе: статус ' + req.status + ', детали «' + req.rent_details + '», место «' + req.work_site + '»');
    expect(req.work_site === 'Павлодар, ПНХЗ, цех 3', 'место работ не сохранилось');
    const t2 = await text(page); expect(/Заявка успешно создана/.test(t2), 'нет уведомления об успехе');
    await shot(page, P + '09-my-requests-after-create');
  });
  await step(page, tag + 'Мои заявки: вкладки и счётчики', async () => {
    const t = await text(page);
    note('видно заявок «ID #»: ' + ((t.match(/ID #/g) || []).length));
    const others = /Ерлан|Hitachi/.test(t); expect(!others, 'партнёр видит чужие заявки');
    for (const lab of ['Ожидание', 'Одобрено', 'Отклонено', 'Все']) {
      const b = page.locator('main button', { hasText: new RegExp('^\\s*' + lab, 'i') }).first();
      if (await b.count()) { await b.click(); await page.waitForTimeout(200); note(lab + ': ' + (await b.innerText()).replace(/\s+/g, ' ')); }
    }
  });
  await step(page, tag + 'Мои заявки: таймер активной аренды', async () => {
    const t = await text(page); note(/Осталось|Активн|до окончания|ч\s*\d+\s*мин/i.test(t) ? 'таймер виден' : 'таймер не найден');
    await shot(page, P + '10-my-requests');
  });
  await step(page, tag + 'Мои заявки: редактирование заявки в ожидании', async () => {
    // rows are collapsed: open them all
    const closed = page.locator('main article > button[aria-expanded=false]');
    for (let i = await closed.count(); i > 0; i--) { await closed.first().click(); await page.waitForTimeout(80); }
    await page.locator('main button', { hasText: /Изменить|Редакт/i }).first().click(); await page.waitForTimeout(400);
    expect(await page.getByRole('button', { name: 'Сохранить' }).count(), 'окно редактирования не открылось');
    if (!(await page.inputValue('#work-site'))) await page.fill('#work-site', 'Атырау, месторождение');
    await openTime('Окончание');
    const free = dlg().locator('.grid button:not([disabled])', { hasText: /^\d\d:\d\d$/ });
    await free.last().click(); await page.waitForTimeout(150);
    await page.getByRole('button', { name: 'Сохранить' }).click(); await page.waitForTimeout(1200);
    expect(/обновлена/.test(await text(page)), 'нет уведомления об обновлении');
  });
  if (!mobile) await step(page, tag + 'Мои заявки: режим таблицы', async () => {
    await page.locator('main [aria-label=Table]').click(); await page.waitForTimeout(400);
    await shot(page, P + '11-my-requests-table');
    const o = await overflow(page); if (o > 0) note('горизонтальная прокрутка страницы ' + o + 'px');
  });
  await step(page, tag + 'Календарь', async () => {
    await nav(page, 'Мои аренды', mobile); await page.waitForTimeout(200); await nav(page, 'Календарь', mobile);
    await shot(page, P + '12-calendar');
    const btns = page.locator('main button');
    note('кнопок в календаре: ' + await btns.count());
    const o = await overflow(page); if (o > 0) note('горизонтальная прокрутка ' + o + 'px');
  });
  await step(page, tag + 'Календарь: листание месяцев и выбор дня', async () => {
    const title0 = (await page.locator('main h3, main h2').allInnerTexts()).join('|');
    await page.getByRole('button', { name: 'Следующий месяц' }).click(); await page.waitForTimeout(200);
    const title1 = (await page.locator('main h3, main h2').allInnerTexts()).join('|');
    expect(title0 !== title1, 'месяц не переключился');
    await page.getByRole('button', { name: 'Предыдущий месяц' }).click(); await page.waitForTimeout(200);
    const today = new Date().getDate();
    await page.locator('main button', { hasText: new RegExp('^' + today + '$') }).first().click().catch(() => note('не удалось кликнуть день'));
    await page.waitForTimeout(300);
    await shot(page, P + '13-calendar-day');
  });
  await step(page, tag + 'Профиль: просмотр и редактирование', async () => {
    await nav(page, 'Профиль', mobile);
    await shot(page, P + '14-profile');
    await page.getByRole('button', { name: /Редактировать профиль|Редактировать/i }).first().click(); await page.waitForTimeout(300);
    const inputs = page.locator('main input:not([type=file])');
    await inputs.nth(0).fill('Асқар Сұлейменов (изм.)');
    await page.getByRole('button', { name: /Сохранить/ }).click(); await page.waitForTimeout(1000);
    const p = fake.db.tables.profiles.find(x => x.id === 'u-p1'); note('имя в базе: ' + p.name);
    expect(p.name.includes('изм.'), 'профиль не сохранён');
  });
  await step(page, tag + 'Профиль: сотрудник группы компаний', async () => {
    expect(await page.getByText('Внешний партнёр').first().isVisible(), 'нет отметки «Внешний партнёр»');
    await page.getByRole('button', { name: /Редактировать профиль|Редактировать/i }).first().click(); await page.waitForTimeout(300);
    expect(await page.locator('#pf-company-other').inputValue() === 'ТОО СпецСтрой', 'своя компания не показана в поле «Другая»');
    await page.selectOption('#pf-company', 'AVC Group'); await page.waitForTimeout(150);
    expect(/Сотрудник группы компаний · AVC Group/.test(await text(page)), 'нет подсказки о группе компаний');
    await shot(page, P + '14b-company-picker');
    await page.getByRole('button', { name: /Сохранить/ }).click(); await page.waitForTimeout(1000);
    const p = fake.db.tables.profiles.find(x => x.id === 'u-p1');
    expect(p.company_name === 'AVC Group', 'компания не сохранена: ' + p.company_name);
    expect(await page.getByTestId('group-badge').isVisible(), 'нет отметки «Сотрудник группы компаний»');
    await shot(page, P + '14c-group-employee');
    // back to the external company
    await page.getByRole('button', { name: /Редактировать профиль|Редактировать/i }).first().click(); await page.waitForTimeout(300);
    await page.selectOption('#pf-company', '__other'); await page.fill('#pf-company-other', 'ТОО СпецСтрой');
    await page.getByRole('button', { name: /Сохранить/ }).click(); await page.waitForTimeout(1000);
    expect(fake.db.tables.profiles.find(x => x.id === 'u-p1').company_name === 'ТОО СпецСтрой', 'компания не вернулась');
  });
  await step(page, tag + 'Профиль: моя статистика', async () => {
    await page.getByText(/Моя статистика|Статистика/).first().click(); await page.waitForTimeout(400);
    await shot(page, P + '15-stats');
    note(((await text(page)).match(/[\d\s ]+₸/g) || []).slice(0, 3).join(', '));
    await page.getByRole('button', { name: /Назад/ }).click();
  });
  if (!mobile) {
    await step(page, tag + 'Смена языка (KZ / EN / RU)', async () => {
      for (const l of ['KZ', 'EN', 'RU']) {
        await page.getByRole('button', { name: /^(Аккаунт|Account)$/ }).click(); await page.waitForTimeout(200);
        const b = page.locator('[role=menu] [aria-label=Language] button', { hasText: new RegExp('^' + l + '$', 'i') }).first();
        await b.click(); await page.waitForTimeout(300);
        await page.keyboard.press('Escape');

        if (l !== 'RU') await shot(page, P + '16-lang-' + l);
        note(l + ': ' + (await page.locator('main h2').first().innerText().catch(() => '?')));
      }
    });
    await step(page, tag + 'Клик по логотипу → список техники', async () => {
      await page.locator('header:visible [aria-label="First Delivery"]').first().click(); await page.waitForTimeout(400);
      expect(/Каталог техники/.test(await text(page)), 'список техники не открылся');
    });
    await step(page, tag + 'Поиск ⌘K: найти технику и открыть', async () => {
      await page.keyboard.press('Control+k'); await page.waitForTimeout(300);
      await page.keyboard.type('Hilux'); await page.waitForTimeout(300);
      await shot(page, P + '16-search');
      await page.keyboard.press('Enter'); await page.waitForTimeout(500);
      expect(await page.locator('[role=dialog]').count() > 0, 'карточка не открылась');
      await page.getByRole('button', { name: 'Закрыть', exact: true }).first().click(); await page.waitForTimeout(300);
    });
  }
  await step(page, tag + 'Уведомления', async () => {
    await page.locator('header:visible button[aria-label^="Уведомления"]').first().click(); await page.waitForTimeout(500);
    expect(/Уведомления/.test(await text(page)), 'экран уведомлений не открылся');
    note(((await text(page)).match(/Заявка [а-яё]+/gi) || []).slice(0, 3).join(', '));
    await shot(page, P + '17-notifications');
  });
  await step(page, tag + 'Настройки: тёмная тема', async () => {
    await nav(page, 'Профиль', mobile);
    await page.locator('main button', { hasText: 'Настройки' }).first().click(); await page.waitForTimeout(400);
    await page.getByRole('radio', { name: 'Тёмная' }).click(); await page.waitForTimeout(300);
    const dark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(dark, 'тёмная тема не включилась'); note('dark=' + dark + ' фон=' + bg);
    await shot(page, P + '18-settings-dark');
    await nav(page, 'Каталог', mobile); await shot(page, P + '18-catalog-dark');
    await nav(page, 'Мои аренды', mobile); await shot(page, P + '18-rentals-dark');
    await nav(page, 'Профиль', mobile);
    await page.locator('main button', { hasText: 'Настройки' }).first().click(); await page.waitForTimeout(300);
    await page.getByRole('radio', { name: 'Светлая' }).click(); await page.waitForTimeout(200);
  });
  await step(page, tag + 'Помощь', async () => {
    await nav(page, 'Профиль', mobile);
    await page.locator('main button', { hasText: 'Помощь' }).first().click(); await page.waitForTimeout(300);
    await page.locator('main summary').first().click(); await shot(page, P + '19-support');
  });
  await step(page, tag + 'Мои аренды: компактный список раскрывается', async () => {
    await nav(page, 'Мои аренды', mobile);
    const rows = page.locator('main article > button[aria-expanded]');
    note('строк: ' + await rows.count());
    await shot(page, P + '20-rentals-collapsed');
    await rows.first().click(); await page.waitForTimeout(300);
    expect(await rows.first().getAttribute('aria-expanded') === 'true', 'не раскрылась');
    await shot(page, P + '21-rentals-expanded');
  });
  await step(page, tag + 'Выход', async () => {
    await nav(page, 'Профиль', mobile);
    await page.locator('main button:visible', { hasText: /Выйти/ }).first().click(); await page.waitForTimeout(1500);
    expect(await page.locator('#email').count(), 'не вернулись на экран входа');
  });
  await ctx.close();
  return fake;
}

async function adminFlow(browser, mobile) {
  const P = mobile ? 'mobile/admin-' : 'admin/';
  const tag = mobile ? '[моб][админ] ' : '[ПК][админ] ';
  const { ctx, page, fake } = await setup(browser, { mobile });
  await step(page, tag + 'Вход администратора', async () => {
    await login(page, 'aidar.karabalayev@firstdelivery.kz', mobile);
    await shot(page, P + '01-after-login');
    note('открылся экран: ' + (await page.locator('main h2').first().innerText().catch(() => '?')));
  });
  await step(page, tag + 'Заявки: все заявки видны', async () => {
    await nav(page, 'Заявки', mobile);
    const t = await text(page); const cnt = Number((t.match(/Все\s*(\d+)/) || [])[1]); note('счётчик «Все»: ' + cnt);
    expect(cnt === 6, 'должно быть 6 заявок');
    await shot(page, P + '02-requests');
  });
  await step(page, tag + 'Заявки: одобрить заявку', async () => {
    await page.locator('main button', { hasText: /^Ожидание/ }).first().click().catch(() => { });
    await page.getByRole('button', { name: /Одобрить/ }).first().click(); await page.waitForTimeout(1200);
    const n = fake.db.tables.requests.filter(r => r.status === 'APPROVED').length; note('одобренных в базе: ' + n);
    expect(n === 4, 'статус не изменился');
    expect(/одобрена/.test(await text(page)), 'нет уведомления');
  });
  await step(page, tag + 'Заявки: отклонить заявку', async () => {
    await page.getByRole('button', { name: /Отклонить/ }).first().click(); await page.waitForTimeout(1200);
    const n = fake.db.tables.requests.filter(r => r.status === 'REJECTED').length; note('отклонённых в базе: ' + n);
    expect(n === 2, 'статус не изменился');
  });
  if (!mobile) await step(page, tag + 'Заявки: таблица', async () => {
    await page.locator('main button', { hasText: /^Все/ }).first().click().catch(() => { });
    await page.locator('main [aria-label=Table]').click(); await page.waitForTimeout(300);
    await shot(page, P + '03-requests-table');
  });
  await step(page, tag + 'Автопарк: список', async () => {
    await nav(page, 'Парк техники', mobile);
    await shot(page, P + '04-park');
    const o = await overflow(page); if (o > 0) note('горизонтальная прокрутка ' + o + 'px');
  });
  await step(page, tag + 'Автопарк: вкл/выкл доступность', async () => {
    const before = fake.db.tables.equipment.find(e => e.id === 'l-shantui-sd16').is_available;
    const row = page.locator('main div').filter({ has: page.locator('text=Shantui') }).filter({ has: page.locator('button[aria-label="Сделать доступным"], button[aria-label="Сделать недоступным"]') }).last();
    await row.locator('button[aria-label="Сделать доступным"], button[aria-label="Сделать недоступным"]').first().click(); await page.waitForTimeout(1000);
    const after = fake.db.tables.equipment.find(e => e.id === 'l-shantui-sd16').is_available;
    note(`Shantui доступна: ${before} → ${after}`); expect(before !== after, 'не переключилось');
  });
  await step(page, tag + 'Автопарк: добавить технику (пустая форма)', async () => {
    await page.locator('main button[aria-label="Добавить технику"]:visible, main button:visible:has-text("Добавить")').first().click(); await page.waitForTimeout(400);
    await shot(page, P + '05-add-form');
    const cnt = fake.db.tables.equipment.length;
    await page.getByRole('button', { name: /Добавить в каталог|Сохранить изменения/ }).click(); await page.waitForTimeout(500);
    note(fake.db.tables.equipment.length === cnt ? 'ничего не создано' : 'создано без данных!');
    const invalid = await page.evaluate(() => !document.querySelector('#eq-name').checkValidity());
    note(invalid ? 'браузер подсвечивает обязательное поле' : 'подсказки нет');
    expect(fake.db.tables.equipment.length === cnt && invalid, 'пустая форма обработана неверно');
  });
  await step(page, tag + 'Автопарк: добавить технику', async () => {
    const inputs = page.locator('main input:not([type=file]), main textarea');
    const n = await inputs.count(); note('полей формы: ' + n);
    const labels = await page.locator('main label').allInnerTexts(); note('подписи: ' + labels.join(' | '));
    await page.fill('#eq-name', 'Манипулятор Hyundai HD120 (тест)');
    await page.fill('#eq-price', '9000');
    await page.selectOption('#eq-type', 'CARS');
    await page.fill('#eq-city', 'Атырау');
    await page.getByRole('button', { name: /Добавить в каталог|Сохранить изменения/ }).click(); await page.waitForTimeout(1200);
    const item = fake.db.tables.equipment.find(e => e.name.includes('Hyundai'));
    expect(item, 'не сохранено'); note(`в базе: тип ${item.type}, цена ${item.price_per_day}, город «${item.city}»`);
  });
  await step(page, tag + 'Автопарк: редактировать технику', async () => {
    const row = page.locator('main div').filter({ has: page.locator('text=Hyundai') }).filter({ has: page.locator('button[aria-label=Редактировать]') }).last();
    await row.locator('button[aria-label=Редактировать]').click(); await page.waitForTimeout(400);
    await page.fill('#eq-price', '9500');
    await page.getByRole('button', { name: /Сохранить изменения|Добавить в каталог/ }).click(); await page.waitForTimeout(1200);
    const item = fake.db.tables.equipment.find(e => e.name.includes('Hyundai')); note('цена: ' + item.price_per_day);
    expect(item.price_per_day === 9500, 'цена не обновилась');
  });
  await step(page, tag + 'Автопарк: добавить технику партнёра (субаренда)', async () => {
    await page.locator('main button[aria-label="Добавить технику"]:visible, main button:visible:has-text("Добавить")').first().click(); await page.waitForTimeout(400);
    await page.fill('#eq-name', 'Автовышка Isuzu 22м (субаренда тест)');
    await page.fill('#eq-price', '11000');
    await page.selectOption('#eq-type', 'PARTNER');
    await page.waitForSelector('#eq-partner');
    const cnt = fake.db.tables.equipment.length;
    await page.getByRole('button', { name: /Добавить в каталог/ }).click(); await page.waitForTimeout(400);
    expect(fake.db.tables.equipment.length === cnt, 'сохранено без партнёра');
    await page.fill('#eq-partner', 'ТОО ВысотСервис');
    await page.fill('#eq-contract', 'СА-15/2026');
    await page.fill('#eq-contract-until', '2027-03-31');
    await page.fill('#eq-city', 'Павлодар');
    await shot(page, P + '05b-partner-form');
    await page.getByRole('button', { name: /Добавить в каталог/ }).click(); await page.waitForTimeout(1200);
    const item = fake.db.tables.equipment.find(e => e.name.includes('Isuzu'));
    const c = item && fake.db.tables.equipment_partner_contracts.find(x => x.equipment_id === item.id);
    expect(item && item.type === 'PARTNER' && item.partner_name === 'ТОО ВысотСервис' && !('partner_contract' in item) && c && c.contract_number === 'СА-15/2026' && c.valid_until === '2027-03-31', 'поля партнёра не сохранились');
    note(`в базе: ${item.type}, ${item.partner_name}; договор (только админ): ${c.contract_number} до ${c.valid_until}`);
    await page.locator('#sec-partner').scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
    await shot(page, P + '05c-partner-section');
    // remove it again so the rest of the run sees the original fleet
    const row = page.locator('main div').filter({ has: page.locator('text=Isuzu') }).filter({ has: page.locator('button[aria-label=Удалить]') }).last();
    await row.locator('button[aria-label=Удалить]').click(); await page.waitForTimeout(1200);
    expect(!fake.db.tables.equipment.find(e => e.name.includes('Isuzu')), 'не удалено');
  });
  await step(page, tag + 'Автопарк: удалить технику', async () => {
    const row = page.locator('main div').filter({ has: page.locator('text=Hyundai') }).filter({ has: page.locator('button[aria-label=Удалить]') }).last();
    await row.locator('button[aria-label=Удалить]').click(); await page.waitForTimeout(1200);
    expect(!fake.db.tables.equipment.find(e => e.name.includes('Hyundai')), 'не удалено');
  });
  await step(page, tag + 'Каталог админа', async () => {
    await nav(page, 'Каталог', mobile).catch(() => note('в меню админа нет пункта «Каталог»'));
    await shot(page, P + '06-catalog');
  });
  await step(page, tag + 'Календарь админа', async () => {
    await nav(page, 'Календарь', mobile); await shot(page, P + '07-calendar');
  });
  await step(page, tag + 'Сегодня: только дела на сегодня', async () => {
    await nav(page, 'Сегодня', mobile); await page.waitForTimeout(400);
    await shot(page, P + '08-today');
    const t = await text(page); expect(/Ждут решения/.test(t), 'нет блока «Ждут решения»');
    expect(!/Общая выручка/.test(t), 'отчёты дублируются на «Сегодня»');
  });
  await step(page, tag + 'Отчёты: выручка', async () => {
    await nav(page, 'Отчёты', mobile); await page.waitForTimeout(400);
    await shot(page, P + '08-dashboard');
    note(((await text(page)).match(/Общая выручка\s*\n?\s*([\d\s ]+)/) || [])[1] || '');
  });
  await step(page, tag + 'Панель: пользователи', async () => {
    await page.locator('main button', { hasText: 'Партнёры' }).click(); await page.waitForTimeout(800);
    await shot(page, P + '09-users');
    const t = await text(page); expect(/Ерлан/.test(t) && /Асқар/.test(t), 'нет партнёров');
  });
  await step(page, tag + 'Панель: обслуживание (ТО)', async () => {
    await page.locator('main button', { hasText: 'Обслуживание' }).click(); await page.waitForTimeout(400);
    await shot(page, P + '10-maintenance');
    await page.locator('main h4', { hasText: 'Hitachi' }).first().click(); await page.waitForTimeout(400);
    await shot(page, P + '11-maintenance-modal');
    await page.locator('.fixed textarea').fill('Тестовое ТО');
    await page.getByRole('button', { name: /Сохранить/ }).last().click(); await page.waitForTimeout(1200);
    const eq = fake.db.tables.equipment.find(e => e.id === 'l-hitachi-330');
    note('история: ' + eq.maintenance_history.map(m => m.description).join(', '));
    expect(eq.maintenance_history[0].description === 'Тестовое ТО', 'ТО не сохранено');
  });
  await step(page, tag + 'Панель: путевые листы', async () => {
    await page.locator('main button', { hasText: 'Путевые листы' }).click(); await page.waitForTimeout(800);
    await shot(page, P + '12-waybills');
    const items = await page.locator('main .card-interactive').count(); note('одобренных заявок в списке: ' + items);
    await page.locator('main .card-interactive', { hasText: /JCB/ }).first().click();
    await page.waitForTimeout(800);
    await shot(page, P + '13-waybill-modal');
  });
  await step(page, tag + 'Путевой лист: заполнить и сохранить', async () => {
    const inputs = page.locator('.fixed input[type=text], .fixed input:not([type])');
    const n = await inputs.count(); note('полей: ' + n);
    expect(n > 0, 'нет полей');
    await inputs.nth(0).fill('Тестов Водитель');
    await page.locator('.fixed button', { hasText: /Сохранить/ }).first().click(); await page.waitForTimeout(1200);
    const withWb = fake.db.tables.requests.filter(r => r.waybill_data && JSON.stringify(r.waybill_data).includes('Тестов Водитель'));
    expect(withWb.length, 'данные не сохранены');
  });
  await step(page, tag + 'Путевой лист: вид для печати', async () => {
    if (mobile) { await page.locator('.fixed button', { hasText: /^\s*Вид\s*$/ }).first().click(); await page.waitForTimeout(600); }
    await shot(page, P + '14-waybill-preview');
    await page.emulateMedia({ media: 'print' }); await page.waitForTimeout(300);
    await page.screenshot({ path: `${OUT}/${P}14b-waybill-print.png`, fullPage: true });
    const visibleDoc = await page.evaluate(() => { const el = document.querySelector('[class*="w-[297mm]"]'); return !!el && el.offsetParent !== null; });
    await page.emulateMedia({ media: 'screen' });
    note(visibleDoc ? 'при печати документ виден' : 'при печати документ скрыт');
    expect(visibleDoc, 'при печати документ не виден');
    if (mobile) { await page.locator('.fixed button', { hasText: /^\s*Ввод\s*$/ }).first().click(); await page.waitForTimeout(300); }
  });
  await step(page, tag + 'Путевой лист: скачать PDF', async () => {
    const dl = page.waitForEvent('download', { timeout: 20000 }).catch(() => null);
    await page.locator('.fixed button[aria-label="Скачать PDF"]').click();
    const d = await dl; note(d ? 'скачан файл ' + d.suggestedFilename() : 'файл не скачан');
    expect(d, 'PDF не скачался');
    if (d) { const fp = `${OUT}/${P}waybill.pdf`; await d.saveAs(fp); note('размер ' + Math.round(fs.statSync(fp).size / 1024) + ' КБ'); }
    await page.locator('.fixed button[title="Закрыть"]').first().click();
  });
  if (!mobile) {
    await step(page, tag + 'Клик по логотипу → обзор', async () => {
      await page.locator('.fixed button', { hasText: /Закрыть|✕|×/ }).first().click().catch(() => { });
      await page.locator('header:visible [aria-label="First Delivery"]').first().click(); await page.waitForTimeout(400);
      const html = await page.locator('main').innerText(); note('текст главной области: ' + html.trim().slice(0, 60).replace(/\n/g, ' ') || '(пусто)');
      await shot(page, P + '15-logo-click');
      expect(html.trim().length > 0, 'пустой экран после клика по логотипу');
    });
  }
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch();
  const only = process.env.ONLY;
  if (!only || only === 'pd') await partnerFlow(browser, false);
  if (!only || only === 'pm') await partnerFlow(browser, true);
  if (!only || only === 'ad') await adminFlow(browser, false);
  if (!only || only === 'am') await adminFlow(browser, true);
  await browser.close();
  fs.writeFileSync(OUT + '/results.json', JSON.stringify(results, null, 2));
  const f = results.filter(r => !r.ok).length;
  console.log(`\n${results.length - f}/${results.length} шагов прошли`);
  if (f > 0) process.exitCode = 1;
})();
