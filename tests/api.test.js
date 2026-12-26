import test from "node:test";
import assert from "node:assert/strict";
import { cleanContact, cleanSource, parseLead, dayKey, isPage } from "../functions/_shared.js";
import { PAGES, routeFrom, pagePath, SUB_PAGES } from "../src/pages.js";

test("manzil: yangi (/kredit/), eski (#loan) va ichki papkadagi sayt", () => {
  assert.deepEqual(routeFrom("/kredit/", "", "/"), { page: "loan" });
  assert.deepEqual(routeFrom("/hisobla/kredit", "", "/hisobla/"), { page: "loan" });
  assert.deepEqual(routeFrom("/kredit/index.html", "", "/"), { page: "loan" });
  assert.deepEqual(routeFrom("/", "#loan", "/"), { page: "loan" });
  assert.deepEqual(routeFrom("/", "#practice", "/"), { page: "fractions", tab: "practice" });
  assert.deepEqual(routeFrom("/biznes/", "#kod-ABCD2345", "/"), { page: "business" });
  for (const p of ["/", "/index.html", "/yoq/"]) assert.equal(routeFrom(p, "", "/"), null);
  assert.equal(routeFrom("/", "#toString", "/"), null);
  for (const key of Object.keys(PAGES)) if (pagePath(key)) assert.equal(routeFrom(`/${pagePath(key)}`, "", "/").page, key);
  assert.equal(new Set(Object.values(PAGES).map(p => p.slug)).size, Object.keys(PAGES).length);
  assert.ok(SUB_PAGES.every(isPage));
});

test("kontakt: telefon va Telegram bir xil ko'rinishga keladi", () => {
  assert.equal(cleanContact("+998 90 123-45-67"), "+998901234567");
  assert.equal(cleanContact("(90) 123 45 67"), "+998901234567");
  assert.equal(cleanContact("https://t.me/Ali_Valiyev"), "@ali_valiyev");
  for (const bad of ["", "salom", "@ab", "12345", "+7 900 123 45 67", null]) assert.equal(cleanContact(bad), null);
});

test("ariza: rozilik va javoblarsiz qabul qilinmaydi", () => {
  const ok = { contact: "@buxgalter", role: "buxgalter", firms: "2-5", pay: "ha", consent: true, source: "telegram" };
  assert.equal(parseLead(ok).lead.contact, "@buxgalter");
  assert.ok(parseLead({ ...ok, consent: "true" }).error);
  assert.ok(parseLead({ ...ok, pay: "" }).error);
  assert.ok(parseLead({ ...ok, contact: "x" }).error);
});

test("hisoblagich: begona qiymatlar bazaga tushmaydi, kun Toshkent vaqtida", () => {
  assert.equal(cleanSource("google"), "google");
  assert.equal(cleanSource("havola:guruh-1"), "havola:guruh-1");
  assert.equal(cleanSource("<script>"), "boshqa");
  assert.equal(isPage("constructor"), false);
  assert.equal(dayKey(Date.UTC(2026, 11, 24, 20)), "2026-12-25");
});
