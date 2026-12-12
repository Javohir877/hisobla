import test from "node:test";
import assert from "node:assert/strict";
import {
  annuityPayment, loanSchedule, compareLoans, deposit, salary, grossFromNet, vat, turnoverTax, profitTax,
  ratios, grade, scoring, upcomingDeadlines, shiftToWorkday, convertCurrency, parseCbuRates
} from "../src/lib/finance.js";

const near = (a, b, eps = 0.01) => assert.ok(Math.abs(a - b) <= eps, `${a} ≈ ${b}`);

test("annuitet: ma'lum qiymat va 0% stavka", () => {
  // 1 000 000, 12% yillik, 12 oy → 88 848,79
  near(annuityPayment(1_000_000, 12, 12), 88848.79);
  near(annuityPayment(1_200_000, 0, 12), 100000);
});

test("jadval: qoldiq nolga tushadi, asosiy qarz yig'indisi = summa", () => {
  for (const method of ["annuity", "diff"]) {
    const plan = loanSchedule(50_000_000, 24, 36, method);
    assert.equal(plan.months, 36);
    near(plan.rows.at(-1).balance, 0);
    near(plan.rows.reduce((s, r) => s + r.principal, 0), 50_000_000, 0.5);
    near(plan.totalPaid, 50_000_000 + plan.totalInterest, 0.5);
  }
  // Differensial: birinchi to'lov = 1/36 qarz + birinchi oy foizi
  const diff = loanSchedule(36_000_000, 24, 36, "diff");
  near(diff.firstPayment, 1_000_000 + 720_000);
});

test("solishtirish: differensialda foiz kamroq", () => {
  const c = compareLoans(50_000_000, 24, 36);
  assert.ok(c.saving > 0);
  near(c.annuity.totalInterest - c.diff.totalInterest, c.saving);
});

test("muddatidan oldin to'lash: muddat yoki to'lov kamayadi, foiz tejaladi", () => {
  const base = loanSchedule(50_000_000, 24, 36, "annuity");
  const term = loanSchedule(50_000_000, 24, 36, "annuity", { amount: 10_000_000, month: 6, repeat: "once", effect: "term" });
  assert.ok(term.months < 36, "muddat qisqaradi");
  assert.ok(term.totalInterest < base.totalInterest);
  near(term.rows.reduce((s, r) => s + r.principal + r.extra, 0), 50_000_000, 0.5);

  const pay = loanSchedule(50_000_000, 24, 36, "annuity", { amount: 10_000_000, month: 6, repeat: "once", effect: "payment" });
  assert.equal(pay.months, 36, "muddat o'zgarmaydi");
  assert.ok(pay.rows[6].payment < base.rows[6].payment, "to'lov kamayadi");
  near(pay.rows.at(-1).balance, 0);
  // muddatni qisqartirish ko'proq foiz tejaydi
  assert.ok(term.totalInterest < pay.totalInterest);

  const monthly = loanSchedule(50_000_000, 24, 36, "diff", { amount: 1_000_000, month: 1, repeat: "monthly", effect: "term" });
  assert.ok(monthly.months < 36);
  near(monthly.rows.at(-1).balance, 0);
});

test("depozit: oddiy va murakkab foiz", () => {
  // 10 mln, 20%, 12 oy, kapitalizatsiyasiz → 2 mln foiz
  const simple = deposit(10_000_000, 20, 12, "none");
  near(simple.interest, 2_000_000);
  near(simple.final, 12_000_000);
  // oylik kapitalizatsiya → 10 mln · (1 + 0,2/12)^12
  const compound = deposit(10_000_000, 20, 12, "monthly");
  near(compound.final, 10_000_000 * Math.pow(1 + 0.2 / 12, 12), 0.5);
  near(compound.effective, (Math.pow(1 + 0.2 / 12, 12) - 1) * 100, 1e-6);
  // choraklik — oylik va oddiy orasida
  const quarterly = deposit(10_000_000, 20, 12, "quarterly");
  assert.ok(quarterly.final > simple.final && quarterly.final < compound.final);
  // har oy qo'shib borish
  const topped = deposit(0, 12, 12, "monthly", 1_000_000);
  near(topped.topups, 11_000_000);
  assert.ok(topped.final > 11_000_000);
});

test("ish haqi: 88% qo'lga, INPS JShDS ichida, ijtimoiy soliq ish beruvchidan", () => {
  const s = salary(10_000_000);
  near(s.net, 8_800_000);
  near(s.pit, 1_200_000);
  near(s.inps, 10_000);
  near(s.pitBudget, 1_190_000);
  near(s.social, 1_200_000);
  near(s.employerCost, 11_200_000);
  near(salary(10_000_000, { budget: true }).social, 2_500_000);
  near(grossFromNet(8_800_000).gross, 10_000_000);
});

test("QQS, aylanma va foyda solig'i", () => {
  const inside = vat(1_120_000, 12, "inside");
  near(inside.tax, 120_000); near(inside.base, 1_000_000);
  const top = vat(1_000_000, 12, "top");
  near(top.total, 1_120_000);
  near(turnoverTax(100_000_000, 4).tax, 4_000_000);
  near(profitTax(500, 300, 15).tax, 30);
  assert.equal(profitTax(300, 500, 15).tax, 0);
});

test("koeffitsientlar va baholash", () => {
  const r = ratios({ currentAssets: 300, cash: 50, receivables: 100, inventory: 120, totalAssets: 1000,
    currentLiabilities: 150, totalLiabilities: 400, equity: 600, revenue: 2000, cogs: 1500, netIncome: 100 });
  near(r.liquidity.current, 2);
  near(r.liquidity.quick, 1.2);
  near(r.profitability.roe, 100 / 6);
  near(r.turnover.receivableDays, 365 / 20);
  assert.equal(grade("current", 2), "good");
  assert.equal(grade("debtToEquity", 3), "bad");
  assert.equal(ratios({ currentAssets: 1, currentLiabilities: 0 }).liquidity.current, null);
});

test("scoring: qarz yuki 50% dan oshsa — rad", () => {
  const good = scoring({ income: 10_000_000, existingPayments: 0, newPayment: 1_500_000, history: "good", jobMonths: 48, age: 35 });
  assert.equal(good.band, "A");
  const heavy = scoring({ income: 10_000_000, existingPayments: 4_000_000, newPayment: 2_000_000, history: "good", jobMonths: 48, age: 35 });
  assert.ok(heavy.dti > 50);
  assert.equal(heavy.band, "E");
});

test("soliq kalendari: dam olishda keyingi ish kuni, tartiblangan", () => {
  // 2026-11-15 — yakshanba → 16-noyabr dushanba
  assert.equal(shiftToWorkday(new Date(2026, 10, 15)).getDate(), 16);
  const list = upcomingDeadlines(new Date(2026, 10, 1), 45);
  const pit = list.find(e => e.id === "pit-social-2026-11");
  assert.equal(pit.date, "2026-11-16");
  assert.ok(pit.moved);
  assert.equal(pit.period, "2026-yil oktabr uchun");
  const dates = list.map(e => e.date);
  assert.deepEqual(dates, [...dates].sort());
});

test("valyuta: so'm orqali konvertatsiya, nominal hisobga olinadi", () => {
  const rates = Object.fromEntries(parseCbuRates([
    { Ccy: "USD", CcyNm_UZ: "AQSH dollari", Nominal: "1", Rate: "12000", Diff: "10", Date: "12.12.2026" },
    { Ccy: "JPY", CcyNm_UZ: "Yaponiya iyenasi", Nominal: "10", Rate: "800", Diff: "-1", Date: "12.12.2026" }
  ]).map(r => [r.code, r]));
  near(convertCurrency(2, "USD", "UZS", rates), 24000);
  near(convertCurrency(24000, "UZS", "USD", rates), 2);
  near(convertCurrency(1, "USD", "JPY", rates), 150);
});
