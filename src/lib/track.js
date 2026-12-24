/* Tashrif hisoblagichi: faqat sahifa nomi va qayerdan kelgani yuboriladi.
   Cookie yo'q, foydalanuvchi belgisi yo'q, kiritilgan sonlar hech qachon yuborilmaydi. */
import { SITE_DOMAIN } from "../pages.js";
import { read, write } from "./storage.js";

const isApp = /HisoblaApp/.test(navigator.userAgent);
const sameSite = !isApp && (location.href.startsWith(SITE_DOMAIN) || location.hostname === "localhost");
const API = sameSite ? "/api/" : `${SITE_DOMAIN}api/`;

function detectSource() {
  if (isApp) return "ilova";
  const tag = new URLSearchParams(location.search).get("from");
  if (tag && /^[a-z0-9-]{1,20}$/i.test(tag)) return `havola:${tag.toLowerCase()}`;
  let host = "";
  try { host = new URL(document.referrer).hostname; } catch { return "togridan"; }
  if (host === location.hostname) return "togridan";
  const known = [["google", /(^|\.)google\./], ["yandex", /(^|\.)(yandex\.|ya\.ru$)/], ["bing", /(^|\.)bing\.com$/],
    ["telegram", /(^|\.)(t\.me|telegram\.org)$/], ["instagram", /(^|\.)instagram\.com$/], ["facebook", /(^|\.)facebook\.com$/],
    ["youtube", /(^|\.)youtube\.com$/], ["github", /(^|\.)github\.(com|io)$/]];
  return known.find(([, re]) => re.test(host))?.[0] || "boshqa";
}
// Manzil o'zgartirilishidan oldin (modul yuklanganda) aniqlaymiz
export const SOURCE = detectSource();

/* text/plain — boshqa domendan (ilovadan) ortiqcha "preflight" so'rovisiz ishlashi uchun */
export const post = (path, data) => fetch(API + path, { method: "POST", body: JSON.stringify(data), keepalive: true });

export function trackPage(page) {
  if (import.meta.env.DEV) return;
  const today = new Date().toISOString().slice(0, 10);
  const first = read("hisobla-seen") !== today;
  if (first) write("hisobla-seen", today);
  post("hit", { page, source: SOURCE, first }).catch(() => {});
}
