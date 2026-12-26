/* Hisobla Telegram boti.
   fetch     — Telegram'dan kelgan xabarlar (/start, /muddatlar …)
   Clock     — har 5 daqiqada uyg'onadi: birinchi sozlash va kunlik eslatmalar */
import { sha256, newCode, later, dayKey, tashkentDate } from "../functions/_shared.js";
import { firmDeadlines, deadlinesText, dueToday } from "../src/lib/firms.js";

const CODE_MS = 10 * 60e3;
const SCAN = 100; // bir martada tekshiriladigan foydalanuvchilar
const SEND = 12;  // bir martada yuboriladigan xabarlar (bepul tarif: 50 ta so'rov chegarasi)
const COMMANDS = [["kirish", "Kabinetga kirish kodi"], ["muddatlar", "Yaqin 30 kundagi muddatlar"], ["toxtat", "Eslatmalarni to'xtatish"], ["yoqish", "Eslatmalarni yoqish"]];

async function telegram(env, method, data) {
  const res = await fetch(`${env.TELEGRAM_API || "https://api.telegram.org"}/bot${env.BOT_TOKEN}/${method}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data)
  });
  const body = await res.json().catch(() => ({}));
  return { ok: body.ok === true, status: res.status, result: body.result, error: body.description };
}

const webhookSecret = env => sha256(`webhook:${env.BOT_TOKEN}`);
const setMeta = (db, key, value) =>
  db.prepare("INSERT INTO meta (key, value) VALUES (?1, ?2) ON CONFLICT (key) DO UPDATE SET value = ?2").bind(key, value);

/* Token kiritilgach (yoki almashtirilganda) bot o'zini o'zi ulaydi */
async function setup(env) {
  const stamp = await sha256(`setup:${env.BOT_TOKEN}:${env.WORKER_URL}`);
  const done = await env.DB.prepare("SELECT value FROM meta WHERE key = 'bot_setup'").first();
  if (done?.value === stamp) return true;
  const steps = [
    ["getMe", {}],
    ["setWebhook", { url: `${env.WORKER_URL}/telegram`, secret_token: await webhookSecret(env), allowed_updates: ["message"] }],
    ["setMyCommands", { commands: COMMANDS.map(([command, description]) => ({ command, description })) }]
  ];
  let username;
  for (const [method, data] of steps) {
    const res = await telegram(env, method, data);
    if (!res.ok) { console.error(`Sozlash: ${method} — ${res.status} ${res.error}`); return false; }
    username ??= res.result.username;
  }
  await env.DB.batch([setMeta(env.DB, "bot_username", username), setMeta(env.DB, "bot_setup", stamp)]);
  console.log(`Bot ulandi: @${username}`);
  return true;
}

async function loadFirms(db, userIds) {
  const { results } = await db.prepare("SELECT user_id, name, taxes FROM firms WHERE user_id IN (SELECT value FROM json_each(?1)) ORDER BY name")
    .bind(JSON.stringify(userIds)).all();
  const map = new Map(userIds.map(id => [id, []]));
  for (const f of results) map.get(f.user_id).push({ name: f.name, taxes: f.taxes.split(",") });
  return map;
}

/* Kunlik eslatmalar: har kim kuniga bir marta tekshiriladi, muddati borlarga bitta xabar boradi */
export async function sendReminders(env, now = Date.now()) {
  const hour = new Date(now + 5 * 3600e3).getUTCHours();
  if (hour < 9 || hour >= 21) return 0;
  const db = env.DB, day = dayKey(now), today = tashkentDate(now);
  const { results: users } = await db.prepare(
    "SELECT id, tg_id FROM users WHERE reminders = 1 AND last_sent < ?1 AND EXISTS (SELECT 1 FROM firms WHERE user_id = users.id) ORDER BY id LIMIT ?2"
  ).bind(day, SCAN).all();
  if (!users.length) return 0;

  const firms = await loadFirms(db, users.map(u => u.id));
  const all = users.map(u => ({ ...u, events: dueToday(firms.get(u.id), today) }));
  const idle = all.filter(u => !u.events.length).map(u => u.id);
  if (idle.length) await db.prepare("UPDATE users SET last_sent = ?1 WHERE id IN (SELECT value FROM json_each(?2))").bind(day, JSON.stringify(idle)).run();

  let sent = 0;
  for (const u of all.filter(x => x.events.length).slice(0, SEND)) {
    // Avval "band qilamiz": ikki jarayon bir vaqtda ishlasa ham xabar ikki marta ketmaydi
    const claim = await db.prepare("UPDATE users SET last_sent = ?1 WHERE id = ?2 AND last_sent < ?1").bind(day, u.id).run();
    if (!claim.meta.changes) continue;
    const res = await telegram(env, "sendMessage", { chat_id: u.tg_id, text: `Soliq muddatlari yaqinlashdi\n\n${deadlinesText(u.events, today)}` })
      .catch(e => ({ ok: false, status: 0, error: String(e) }));
    if (res.ok) { sent++; continue; }
    console.error(`Eslatma yuborilmadi: foydalanuvchi ${u.id}, ${res.status} ${res.error}`);
    if (res.status === 403) await db.prepare("UPDATE users SET reminders = 0 WHERE id = ?1").bind(u.id).run(); // botni bloklagan
    else if (res.status !== 400) { // vaqtinchalik xato: 5 daqiqadan keyin qayta urinamiz
      await db.prepare("UPDATE users SET last_sent = '' WHERE id = ?1").bind(u.id).run();
      break;
    }
  }
  return sent;
}

async function onMessage(env, message) {
  if (message?.chat?.type !== "private" || !message.from || !message.text) return;
  const db = env.DB, chat = message.chat.id;
  const say = (text, buttons) => telegram(env, "sendMessage", { chat_id: chat, text, ...(buttons && { reply_markup: { inline_keyboard: buttons } }) });
  const user = await db.prepare(
    `INSERT INTO users (tg_id, name, created_at) VALUES (?1, ?2, ?3)
     ON CONFLICT (tg_id) DO UPDATE SET name = ?2 RETURNING id`
  ).bind(chat, String(message.from.first_name || "").slice(0, 60), new Date().toISOString()).first();
  const command = message.text.trim().split(/[\s@]/)[0].toLowerCase();
  const reminders = on => db.prepare("UPDATE users SET reminders = ?1 WHERE id = ?2").bind(on, user.id).run();

  if (command === "/start" || command === "/kirish") {
    if (command === "/start") await reminders(1);
    const code = newCode();
    await db.batch([
      db.prepare("DELETE FROM login_codes WHERE user_id = ?1").bind(user.id),
      db.prepare("INSERT INTO login_codes (hash, user_id, expires_at) VALUES (?1, ?2, ?3)").bind(await sha256(code), user.id, later(CODE_MS))
    ]);
    return say(`${command === "/start" ? "Assalomu alaykum! Men soliq muddatidan 3 kun va 1 kun oldin eslataman.\n\nAvval kabinetga kirib, firmalaringizni qo'shing.\n\n" : ""}Kirish kodi: ${code}\n\nKod 10 daqiqa ishlaydi. Uni hech kimga bermang.`,
      [[{ text: "Kabinetni ochish", url: `${env.SITE_URL}biznes/#kod-${code}` }]]);
  }
  if (command === "/muddatlar") {
    const today = tashkentDate(), firms = (await loadFirms(db, [user.id])).get(user.id);
    if (!firms.length) return say("Hali firma qo'shilmagan. /kirish buyrug'i bilan kabinetga kirib, firmalaringizni qo'shing.");
    const events = firmDeadlines(firms, today, 30);
    const text = deadlinesText(events.slice(0, 8), today);
    return say(events.length ? `Yaqin 30 kun\n\n${text}${events.length > 8 ? `\n\nYana ${events.length - 8} tasi kabinetda.` : ""}` : "Yaqin 30 kunda muddat yo'q.");
  }
  if (command === "/toxtat") { await reminders(0); return say("Eslatmalar to'xtatildi. Qayta yoqish: /yoqish"); }
  if (command === "/yoqish") { await reminders(1); return say("Eslatmalar yoqildi. Muddatdan 3 kun va 1 kun oldin yozaman."); }
  return say(COMMANDS.map(([c, d]) => `/${c} — ${d}`).join("\n"));
}

/* Har 5 daqiqalik ish */
export async function tick(env) {
  if (!env.BOT_TOKEN || !env.WORKER_URL) return;
  if (!(await setup(env))) return;
  const now = new Date().toISOString();
  await env.DB.batch(["login_codes", "sessions"].map(t => env.DB.prepare(`DELETE FROM ${t} WHERE expires_at < ?1`).bind(now)));
  const sent = await sendReminders(env);
  if (sent) console.log(`${sent} ta eslatma yuborildi`);
}

/* Budilnik: o'zini har safar qayta qo'yadi. To'xtab qolsa, Worker'ga kelgan istalgan so'rov uni yana yoqadi */
export class Clock {
  constructor(state, env) { this.storage = state.storage; this.env = env; }
  async fetch() {
    if ((await this.storage.getAlarm()) === null) await this.storage.setAlarm(Date.now() + 1000);
    return new Response("ok");
  }
  async alarm() {
    // Keyingisini avval qo'yamiz: ish xato bersa ham budilnik uzilmaydi
    await this.storage.setAlarm(Date.now() + 5 * 60e3);
    try { await tick(this.env); } catch (e) { console.error(`Budilnik: ${e?.stack || e}`); }
  }
}
const wake = env => env.CLOCK.get(env.CLOCK.idFromName("clock")).fetch("https://clock/");

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    if (pathname === "/holat") return wake(env);
    if (request.method !== "POST" || pathname !== "/telegram" || !env.BOT_TOKEN) return new Response("Not found", { status: 404 });
    if (request.headers.get("X-Telegram-Bot-Api-Secret-Token") !== await webhookSecret(env)) return new Response("Forbidden", { status: 403 });
    ctx.waitUntil(wake(env));
    const update = await request.json().catch(() => null);
    await onMessage(env, update?.message);
    return new Response("ok");
  }
};
