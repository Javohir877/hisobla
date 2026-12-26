/* Kabinet va bot: haqiqiy migratsiyalar va haqiqiy kod, Telegram o'rniga soxta javoblar */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { onRequestPost } from "../functions/api/cabinet.js";
import { sha256 } from "../functions/_shared.js";
import bot, { sendReminders, tick, Clock } from "../bot/index.js";
import { DEADLINE_RULES } from "../src/lib/finance.js";
import { TAX_GROUPS, dueToday, deadlinesText, firmDeadlines, parseFirm } from "../src/lib/firms.js";

/* D1 ning kerakli qismi node:sqlite ustida */
function fakeD1() {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  for (const f of ["0001_init", "0002_cabinet"]) db.exec(readFileSync(new URL(`../migrations/${f}.sql`, import.meta.url), "utf8"));
  const prepare = sql => {
    let args = {};
    const st = db.prepare(sql);
    const api = {
      bind: (...v) => { args = Object.fromEntries(v.map((x, i) => [`?${i + 1}`, x])); return api; },
      first: async () => st.get(args) ?? null,
      all: async () => ({ results: st.all(args) }),
      run: async () => ({ meta: { changes: Number(st.run(args).changes) } })
    };
    return api;
  };
  return { raw: db, prepare, batch: async list => { for (const s of list) await s.run(); } };
}

function world(answer = () => ({ ok: true, result: { username: "hisobla_test_bot" } })) {
  const env = { DB: fakeD1(), BOT_TOKEN: "1:test", WORKER_URL: "https://bot.test", SITE_URL: "https://hisobla-uz.pages.dev/",
    CLOCK: { idFromName: n => n, get: () => ({ fetch: async () => new Response("ok") }) } };
  const sent = [];
  globalThis.fetch = async (url, init) => {
    const call = { method: String(url).split("/").pop(), ...JSON.parse(init.body) };
    sent.push(call);
    const { status = 200, ...body } = answer(call);
    return new Response(JSON.stringify(body), { status });
  };
  const api = async data => {
    const res = await onRequestPost({ env, request: new Request("https://hisobla-uz.pages.dev/api/cabinet", { method: "POST", body: JSON.stringify(data) }) });
    return { status: res.status, ...(await res.json()) };
  };
  const tell = async (id, text, secret) => bot.fetch(new Request("https://bot.test/telegram", {
    method: "POST", headers: { "X-Telegram-Bot-Api-Secret-Token": secret ?? await sha256("webhook:1:test") },
    body: JSON.stringify({ message: { text, chat: { id, type: "private" }, from: { id, first_name: `U${id}` } } })
  }), env, { waitUntil() {} });
  const enter = async id => {
    await tell(id, "/start");
    const code = sent.at(-1).text.match(/kodi: (\w{8})/)[1];
    return { code, token: (await api({ action: "login", code })).token };
  };
  return { env, sent, api, tell, enter };
}

test("har bir soliq qoidasi biror guruhga kiradi", () => {
  const used = Object.values(TAX_GROUPS).flatMap(g => g.rules);
  assert.deepEqual([...used].sort(), DEADLINE_RULES.map(r => r.id).sort());
});

test("kirish: kod bir marta ishlaydi, eskirgani va begonasi o'tmaydi", async () => {
  const w = world();
  const { code, token } = await w.enter(1);
  assert.equal(token.length, 64);
  assert.equal((await w.api({ action: "login", code })).status, 400);
  assert.equal((await w.api({ action: "login", code: "" })).status, 400);
  await w.tell(1, "/kirish");
  const old = w.sent.at(-1).text.match(/kodi: (\w{8})/)[1];
  w.env.DB.raw.exec("UPDATE login_codes SET expires_at = '2020-01-01'");
  assert.equal((await w.api({ action: "login", code: old })).status, 400);
  assert.equal((await w.api({ action: "get" })).status, 401);
  assert.equal((await w.api({ action: "get", token: "x" })).status, 401);
  assert.equal((await w.api({ action: "get", token })).name, "U1");
  await w.api({ action: "logout", token });
  assert.equal((await w.api({ action: "get", token })).status, 401);
  const dump = JSON.stringify(w.env.DB.raw.prepare("SELECT * FROM sessions").all());
  assert.ok(!dump.includes(token));
});

test("webhook: maxfiy belgisiz so'rov rad etiladi", async () => {
  const w = world();
  assert.equal((await w.tell(1, "/start", "xato")).status, 403);
  assert.equal(w.sent.length, 0);
});

test("firmalar: birovnikini ko'rib, o'zgartirib yoki o'chirib bo'lmaydi; chegara 50 ta", async () => {
  const w = world();
  const a = (await w.enter(1)).token, b = (await w.enter(2)).token;
  const mine = (await w.api({ action: "firm-save", token: a, name: " Ali  savdo ", taxes: ["vat", "yoq"] })).firms[0];
  assert.deepEqual([mine.name, mine.taxes], ["Ali savdo", ["vat"]]);
  assert.equal((await w.api({ action: "firm-save", token: b, id: mine.id, name: "X", taxes: ["vat"] })).status, 400);
  assert.deepEqual((await w.api({ action: "firm-delete", token: b, id: mine.id })).firms, []);
  assert.equal((await w.api({ action: "get", token: a })).firms[0].name, "Ali savdo");
  assert.equal((await w.api({ action: "firm-save", token: a, id: mine.id, name: "Yangi", taxes: ["payroll"] })).firms[0].name, "Yangi");
  for (let i = 0; i < 49; i++) await w.api({ action: "firm-save", token: a, name: `F${i}`, taxes: ["vat"] });
  assert.equal((await w.api({ action: "firm-save", token: a, name: "51", taxes: ["vat"] })).status, 400);
  assert.ok(parseFirm({ name: "", taxes: ["vat"] }).error && parseFirm({ name: "A", taxes: [] }).error);
  await w.api({ action: "delete-account", token: a });
  assert.equal(w.env.DB.raw.prepare("SELECT COUNT(*) AS n FROM firms").get().n, 0);
  assert.equal((await w.api({ action: "get", token: a })).status, 401);
});

// 2027-yil 15-yanvar (juma) — JShDS muddati. Toshkentda soat 10:00
const at = (day, hour = 10) => Date.UTC(2027, 0, day, hour - 5);

test("eslatma: 3 kun va 1 kun oldin, kuniga bitta, faqat kunduzi", async () => {
  const w = world();
  const a = (await w.enter(1)).token, b = (await w.enter(2)).token;
  await w.api({ action: "firm-save", token: a, name: "Bir", taxes: ["payroll"] });
  await w.api({ action: "firm-save", token: a, name: "Ikki", taxes: ["payroll"] });
  await w.api({ action: "firm-save", token: b, name: "Uch", taxes: ["vat"] });
  w.sent.length = 0;
  assert.equal(await sendReminders(w.env, at(12, 8)), 0);
  assert.equal(await sendReminders(w.env, at(11)), 0);
  assert.equal(await sendReminders(w.env, at(12)), 1);
  assert.equal(await sendReminders(w.env, at(12, 11)), 0);
  assert.equal(await sendReminders(w.env, at(13)), 0);
  assert.equal(await sendReminders(w.env, at(14)), 1);
  assert.deepEqual(w.sent.map(s => s.chat_id), [1, 1]);
  assert.match(w.sent[0].text, /3 kundan keyin — 15-yanvar, juma[\s\S]*Bir, Ikki/);
  assert.match(w.sent[1].text, /Ertaga/);
  await w.api({ action: "reminders", token: b, on: false });
  assert.equal(await sendReminders(w.env, at(17)), 0); // 20-yanvar QQS, lekin o'chirilgan
});

test("eslatma: vaqtinchalik xatoda qayta uriniladi, bloklaganga boshqa yozilmaydi", async () => {
  let answer = { ok: false, status: 500 };
  const w = world(call => (call.text?.startsWith("Soliq") ? answer : { ok: true, result: {} }));
  const token = (await w.enter(1)).token;
  await w.api({ action: "firm-save", token, name: "Bir", taxes: ["payroll"] });
  assert.equal(await sendReminders(w.env, at(12)), 0);
  answer = { ok: true, result: {} };
  assert.equal(await sendReminders(w.env, at(12)), 1);
  answer = { ok: false, status: 403 };
  assert.equal(await sendReminders(w.env, at(14)), 0);
  assert.equal((await w.api({ action: "get", token })).reminders, false);
});

test("ko'p foydalanuvchi: hammaga bittadan yetib boradi", async () => {
  const w = world();
  for (let i = 1; i <= 30; i++) await w.api({ action: "firm-save", token: (await w.enter(i)).token, name: "F", taxes: ["payroll"] });
  w.sent.length = 0;
  for (let i = 0; i < 4; i++) await sendReminders(w.env, at(12));
  assert.equal(w.sent.length, 30);
  assert.equal(new Set(w.sent.map(s => s.chat_id)).size, 30);
});

test("eng uzun xabar Telegram chegarasidan oshmaydi", () => {
  const firms = Array.from({ length: 50 }, (_, i) => ({ name: `${i}`.padEnd(40, "x"), taxes: Object.keys(TAX_GROUPS) }));
  for (let d = 0; d < 366; d++) {
    const day = new Date(2027, 0, 1 + d);
    for (const list of [dueToday(firms, day), firmDeadlines(firms, day, 30).slice(0, 8)]) assert.ok(deadlinesText(list, day).length < 4000);
  }
});

test("sozlash: bot o'zini bir marta ulaydi, sayt nomini biladi", async () => {
  const w = world();
  assert.equal((await w.api({ action: "status" })).bot, null);
  await tick(w.env);
  const setup = w.sent.map(s => s.method);
  assert.deepEqual(setup.slice(0, 3), ["getMe", "setWebhook", "setMyCommands"]);
  assert.equal((await w.api({ action: "status" })).bot, "hisobla_test_bot");
  await tick(w.env);
  assert.equal(w.sent.length, setup.length);
});

test("bot buyruqlari: muddatlar, to'xtatish, yordam", async () => {
  const w = world();
  const { token } = await w.enter(1);
  await w.tell(1, "/muddatlar"); assert.match(w.sent.at(-1).text, /firma qo'shilmagan/);
  await w.api({ action: "firm-save", token, name: "Bir", taxes: ["payroll", "vat"] });
  await w.tell(1, "/muddatlar"); assert.match(w.sent.at(-1).text, /Bir/);
  await w.tell(1, "/toxtat"); assert.equal((await w.api({ action: "get", token })).reminders, false);
  await w.tell(1, "salom"); assert.match(w.sent.at(-1).text, /\/kirish/);
});

test("budilnik: ish xato bersa ham keyingisi qo'yiladi, ortiqcha qo'yilmaydi", async () => {
  let alarm = null;
  const storage = { getAlarm: async () => alarm, setAlarm: async t => { alarm = t; } };
  const clock = new Clock({ storage }, { BOT_TOKEN: "1:test", WORKER_URL: "x", DB: null });
  await clock.fetch(); const first = alarm;
  await clock.fetch(); assert.equal(alarm, first);
  alarm = null;
  await clock.alarm();
  assert.ok(alarm > Date.now() + 4 * 60e3);
});
