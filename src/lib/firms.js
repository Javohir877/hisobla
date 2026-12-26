/* Firmalar va ularning soliq muddatlari — kabinet (sayt), API va Telegram bot uchun umumiy */
import { upcomingDeadlines, daysUntil, monthName } from "./finance.js";

/* Firma nima topshiradi → soliq kalendaridagi qaysi qoidalar */
export const TAX_GROUPS = {
  payroll: { label: "Xodimlar: JShDS va ijtimoiy soliq", rules: ["pit-social", "pit-social-y"] },
  vat: { label: "QQS", rules: ["vat"] },
  turnover: { label: "Aylanmadan olinadigan soliq", rules: ["turnover-q"] },
  profit: { label: "Foyda solig'i (choraklik)", rules: ["profit-q"] },
  advance: { label: "Foyda solig'i bo'nagi (oylik)", rules: ["profit-advance"] },
  annual: { label: "Yillik moliyaviy hisobot", rules: ["annual-fin"] }
};
export const MAX_FIRMS = 50;
export const REMIND_DAYS = [3, 1];

/* { name, taxes } ni tekshiradi; xato bo'lsa { error } */
export function parseFirm(input) {
  const name = String(input.name ?? "").replace(/\s+/g, " ").trim().slice(0, 40);
  const taxes = Object.keys(TAX_GROUPS).filter(k => Array.isArray(input.taxes) && input.taxes.includes(k));
  if (!name) return { error: "Firma nomini kiriting." };
  if (!taxes.length) return { error: "Kamida bitta soliq turini belgilang." };
  return { firm: { name, taxes } };
}

/* Hamma firmalarning muddatlari bitta ro'yxatda: har bir muddatda qaysi firmalar borligi */
export function firmDeadlines(firms, from, days) {
  return upcomingDeadlines(from, days).flatMap(event => {
    const rule = event.id.replace(/-\d+-\d+$/, "");
    const names = firms.filter(f => f.taxes.some(t => TAX_GROUPS[t]?.rules.includes(rule))).map(f => f.name);
    return names.length ? [{ ...event, firms: names }] : [];
  });
}

export const whenText = d => (d === 0 ? "Bugun" : d === 1 ? "Ertaga" : `${d} kundan keyin`);
const WEEKDAYS = ["yakshanba", "dushanba", "seshanba", "chorshanba", "payshanba", "juma", "shanba"];
export function dateText(key) {
  const [y, m, d] = key.split("-").map(Number);
  return `${d}-${monthName(m - 1)}, ${WEEKDAYS[new Date(y, m - 1, d).getDay()]}`;
}

const namesText = names => names.slice(0, 6).join(", ") + (names.length > 6 ? ` va yana ${names.length - 6} ta` : "");

/* Telegram xabari uchun oddiy matn */
export function deadlinesText(events, from) {
  return events.map(e =>
    `📌 ${whenText(daysUntil(e.date, from))} — ${dateText(e.date)}\n${e.title}: ${e.what.toLowerCase()}\n🏢 ${namesText(e.firms)}` +
    (e.verified ? "" : "\n⚠️ Bu muddatni soliq.uz da tekshiring")).join("\n\n");
}

/* Bugun eslatilishi kerak bo'lganlar: muddatga 3 yoki 1 kun qolgan */
export const dueToday = (firms, today) =>
  firmDeadlines(firms, today, Math.max(...REMIND_DAYS)).filter(e => REMIND_DAYS.includes(daysUntil(e.date, today)));
