/* API uchun umumiy qoidalar (testlanadi: tests/api.test.js) */
import { PAGES } from "../src/pages.js";

const ORIGINS = ["https://hisobla-uz.pages.dev", "https://javohir877.github.io", "https://appassets.androidplatform.net"];
const SOURCES = ["ilova", "togridan", "google", "yandex", "bing", "telegram", "instagram", "facebook", "youtube", "github", "boshqa"];

export function reply(request, status, data) {
  const headers = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", Vary: "Origin" };
  const origin = request.headers.get("Origin");
  if (ORIGINS.includes(origin)) headers["Access-Control-Allow-Origin"] = origin;
  return new Response(JSON.stringify(data), { status, headers });
}

export async function readBody(request) {
  const text = await request.text();
  if (text.length > 2000) return null;
  try {
    const data = JSON.parse(text);
    return data && typeof data === "object" && !Array.isArray(data) ? data : null;
  } catch { return null; }
}

/* Toshkent vaqti bo'yicha kun */
export const dayKey = (now = Date.now()) => new Date(now + 5 * 3600e3).toISOString().slice(0, 10);

export const cleanSource = s => (SOURCES.includes(s) || /^havola:[a-z0-9-]{1,20}$/.test(s) ? s : "boshqa");
export const isPage = p => typeof p === "string" && Object.hasOwn(PAGES, p);

/* "+998 90 123-45-67", "901234567" → "+998901234567"; "@Nomi", "t.me/nomi" → "@nomi"; xato bo'lsa null */
export function cleanContact(text) {
  const s = String(text ?? "").trim();
  const user = s.match(/^(?:@|(?:https?:\/\/)?t\.me\/)([a-z][a-z0-9_]{4,31})$/i);
  if (user) return `@${user[1].toLowerCase()}`;
  if (!/^\+?[\d\s()-]+$/.test(s)) return null;
  const d = s.replace(/\D/g, "");
  if (d.length === 9) return `+998${d}`;
  return d.length === 12 && d.startsWith("998") ? `+${d}` : null;
}

const ROLES = ["buxgalter", "yatt", "firma", "boshqa"];
const FIRMS = ["1", "2-5", "6-15", "16+"];
const PAY = ["ha", "balki", "yoq"];

export function parseLead(b) {
  const contact = cleanContact(b.contact);
  if (!contact) return { error: "Telefon raqam yoki Telegram nomini to'g'ri kiriting." };
  if (b.consent !== true) return { error: "Ma'lumotni saqlashga rozilik kerak." };
  if (!ROLES.includes(b.role) || !FIRMS.includes(b.firms) || !PAY.includes(b.pay)) return { error: "Barcha savollarga javob bering." };
  return { lead: { contact, name: String(b.name ?? "").trim().slice(0, 60), role: b.role, firms: b.firms, pay: b.pay, source: cleanSource(b.source) } };
}

/* ---------- Kabinet: kirish kodi va seanslar ---------- */
export async function sha256(text) {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
  return [...bytes].map(b => b.toString(16).padStart(2, "0")).join("");
}

/* 8 belgi, 32 xil harf/raqam (0/O va 1/I yo'q): 10 daqiqada topib bo'lmaydi */
const CODE_CHARS = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
export const newCode = () => [...crypto.getRandomValues(new Uint8Array(8))].map(b => CODE_CHARS[b & 31]).join("");
export const newToken = () => [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, "0")).join("");
export const cleanCode = text => String(text ?? "").toUpperCase().replace(/[\s-]/g, "");
export const later = ms => new Date(Date.now() + ms).toISOString();

/* Toshkentdagi bugungi kun — vaqt mintaqasidan qat'i nazar mahalliy Date ko'rinishida */
export function tashkentDate(now = Date.now()) {
  const [y, m, d] = dayKey(now).split("-").map(Number);
  return new Date(y, m - 1, d);
}
