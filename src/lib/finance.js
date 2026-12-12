/* Moliyaviy hisob-kitoblar: kredit, depozit, ish haqi, soliqlar, koeffitsientlar, scoring, soliq kalendari.
   Faqat sof funksiyalar — sahifalardan alohida, tests/finance.test.js bilan tekshiriladi. */

/* ---------- Soliq stavkalari (2026-yil holatiga) ----------
   Manbalar: Soliq kodeksi, 2026-yil soliq siyosati (kun.uz, gazeta.uz, tashkenttimes.uz). */
export const RATES = {
  pit: 12,            // JShDS — jismoniy shaxslar daromad solig'i
  inps: 0.1,          // INPS — jamg'arib boriladigan pensiya hisobvarag'i (JShDS ichidan)
  social: 12,         // ijtimoiy soliq (ish beruvchi)
  socialBudget: 25,   // byudjet tashkilotlari uchun ijtimoiy soliq
  vat: 12,            // QQS
  turnover: 4,        // aylanmadan olinadigan soliq (yuridik shaxslar)
  turnoverSmall: 1,   // YaTT — yillik aylanma 1 mlrd so'mgacha
  profit: 15,         // foyda solig'i (bazaviy)
  profitBank: 20      // tijorat banklari
};

const round2 = x => Math.round(x * 100) / 100;

/* ================= KREDIT ================= */

/* Annuitet oylik to'lovi */
export function annuityPayment(amount, annualRate, months) {
  const r = annualRate / 1200;
  if (months <= 0) return 0;
  if (r === 0) return amount / months;
  return amount * r / (1 - Math.pow(1 + r, -months));
}

/* To'lov jadvali.
   method: "annuity" | "diff"
   extra: { amount, month, repeat: "once" | "monthly", effect: "term" | "payment" } — muddatidan oldin to'lash.
   Qo'shimcha to'lov o'sha oyning odatdagi to'lovidan keyin asosiy qarzni kamaytiradi. */
export function loanSchedule(amount, annualRate, months, method = "annuity", extra = null) {
  const r = annualRate / 1200;
  const rows = [];
  let balance = amount;
  let payment = annuityPayment(amount, annualRate, months);
  let principalBase = amount / months;
  let totalInterest = 0, totalPaid = 0, totalExtra = 0;

  for (let m = 1; m <= months && balance > 0.005; m++) {
    const interest = balance * r;
    let principal = method === "annuity" ? payment - interest : principalBase;
    if (principal > balance || m === months) principal = balance;
    balance -= principal;

    let extraPaid = 0;
    const extraDue = extra && extra.amount > 0 && (extra.repeat === "monthly" ? m >= extra.month : m === extra.month);
    if (extraDue && balance > 0.005) {
      extraPaid = Math.min(extra.amount, balance);
      balance -= extraPaid;
      const left = months - m;
      if (extra.effect === "payment" && left > 0) {
        payment = annuityPayment(balance, annualRate, left);
        principalBase = balance / left;
      }
    }
    if (balance < 0.005) balance = 0;

    const paid = principal + interest;
    totalInterest += interest;
    totalPaid += paid + extraPaid;
    totalExtra += extraPaid;
    rows.push({ month: m, payment: paid, principal, interest, extra: extraPaid, balance });
  }

  return {
    rows,
    months: rows.length,
    totalPaid,
    totalInterest,
    totalExtra,
    firstPayment: rows[0]?.payment ?? 0,
    lastPayment: rows.at(-1)?.payment ?? 0,
    maxPayment: Math.max(0, ...rows.map(row => row.payment))
  };
}

/* Annuitet va differensialni solishtirish */
export function compareLoans(amount, annualRate, months) {
  const annuity = loanSchedule(amount, annualRate, months, "annuity");
  const diff = loanSchedule(amount, annualRate, months, "diff");
  return { annuity, diff, saving: annuity.totalInterest - diff.totalInterest };
}

/* ================= DEPOZIT =================
   capitalization: "none" (oddiy foiz, oxirida to'lanadi), "monthly", "quarterly"
   topup — har oy oxirida qo'shiladigan summa (birinchi oydan boshlab, oxirgi oyda ham). */
export function deposit(amount, annualRate, months, capitalization = "monthly", topup = 0) {
  const r = annualRate / 1200;
  const step = capitalization === "monthly" ? 1 : capitalization === "quarterly" ? 3 : Infinity;
  let balance = amount;      // foiz hisoblanadigan summa
  let pending = 0;           // hali qo'shilmagan (kapitalizatsiya qilinmagan) foiz
  let interestTotal = 0, topups = 0;
  const rows = [];
  for (let m = 1; m <= months; m++) {
    const interest = balance * r;
    pending += interest;
    interestTotal += interest;
    if (m % step === 0) { balance += pending; pending = 0; }
    if (topup > 0 && m < months) { balance += topup; topups += topup; }
    rows.push({ month: m, interest, interestTotal, balance: balance + pending });
  }
  const final = balance + pending;
  const invested = amount + topups;
  // Samarali yillik stavka (faqat qo'shimcha summasiz holat uchun ma'noli)
  const effective = topup === 0 && amount > 0 && months > 0 ? (Math.pow(final / amount, 12 / months) - 1) * 100 : null;
  return { rows, final, interest: interestTotal, topups, invested, effective };
}

/* ================= ISH HAQI =================
   JShDS 12% hisoblangan ish haqidan ushlanadi; INPS (0,1%) shu JShDS summasining ichida —
   ya'ni xodim qo'liga 88% oladi, budjetga JShDS − INPS o'tadi. Ijtimoiy soliqni ish beruvchi to'laydi. */
export function salary(gross, { budget = false, pit = RATES.pit, inps = RATES.inps, social } = {}) {
  const socialRate = social ?? (budget ? RATES.socialBudget : RATES.social);
  const pitAmount = gross * pit / 100;
  const inpsAmount = gross * inps / 100;
  const net = gross - pitAmount;
  const socialAmount = gross * socialRate / 100;
  return {
    gross, net,
    pit: pitAmount,
    inps: inpsAmount,
    pitBudget: pitAmount - inpsAmount,
    social: socialAmount,
    socialRate,
    employerCost: gross + socialAmount
  };
}

/* Qo'lga tegadigan summadan hisoblangan ish haqini topish */
export function grossFromNet(net, opts = {}) {
  const pit = opts.pit ?? RATES.pit;
  return salary(net / (1 - pit / 100), opts);
}

/* ================= SOLIQLAR ================= */

/* QQS: "inside" — summa ichida, "top" — summa ustiga */
export function vat(amount, rate = RATES.vat, mode = "inside") {
  if (mode === "inside") {
    const tax = amount * rate / (100 + rate);
    return { base: amount - tax, tax, total: amount };
  }
  const tax = amount * rate / 100;
  return { base: amount, tax, total: amount + tax };
}

export function turnoverTax(revenue, rate = RATES.turnover) {
  return { revenue, tax: revenue * rate / 100, rate };
}

/* Foyda solig'i: soliq solinadigan foyda = daromad − chegiriladigan xarajatlar (zarar bo'lsa soliq yo'q) */
export function profitTax(income, expenses, rate = RATES.profit) {
  const profit = income - expenses;
  const tax = profit > 0 ? profit * rate / 100 : 0;
  return { profit, tax, net: profit - tax, rate };
}

/* ================= MOLIYAVIY TAHLIL =================
   Kiruvchi qiymatlar (bir xil birlikda): currentAssets, cash, receivables, inventory, totalAssets,
   currentLiabilities, totalLiabilities, equity, revenue, cogs, netIncome. Bo'sh/0 maxraj → null. */
const div = (a, b) => (Number.isFinite(a) && Number.isFinite(b) && b !== 0 ? a / b : null);

export function ratios(v) {
  const receivableTurnover = div(v.revenue, v.receivables);
  const inventoryTurnover = div(v.cogs, v.inventory);
  return {
    liquidity: {
      current: div(v.currentAssets, v.currentLiabilities),
      quick: div(v.currentAssets - (v.inventory || 0), v.currentLiabilities),
      absolute: div(v.cash, v.currentLiabilities)
    },
    profitability: {
      roa: pct(div(v.netIncome, v.totalAssets)),
      roe: pct(div(v.netIncome, v.equity)),
      ros: pct(div(v.netIncome, v.revenue)),
      gross: pct(div(v.revenue - v.cogs, v.revenue))
    },
    turnover: {
      assets: div(v.revenue, v.totalAssets),
      receivables: receivableTurnover,
      receivableDays: receivableTurnover ? 365 / receivableTurnover : null,
      inventory: inventoryTurnover,
      inventoryDays: inventoryTurnover ? 365 / inventoryTurnover : null
    },
    stability: {
      autonomy: div(v.equity, v.totalAssets),
      debtToEquity: div(v.totalLiabilities, v.equity)
    }
  };
}
function pct(x) { return x === null ? null : x * 100; }

/* Koeffitsientni umumiy qabul qilingan chegaralar bilan baholash: "good" | "warn" | "bad" | null */
export const NORMS = {
  current: { good: 1.5, warn: 1, hint: "≥ 1,5 yaxshi; 1–1,5 o'rtacha; < 1 xavfli" },
  quick: { good: 1, warn: 0.7, hint: "≥ 1 yaxshi; 0,7–1 o'rtacha" },
  absolute: { good: 0.2, warn: 0.1, hint: "≥ 0,2 yaxshi" },
  roa: { good: 5, warn: 0, hint: "> 5% yaxshi; manfiy — zarar" },
  roe: { good: 10, warn: 0, hint: "> 10% yaxshi" },
  ros: { good: 10, warn: 0, hint: "> 10% yaxshi" },
  gross: { good: 20, warn: 0, hint: "Sohaga bog'liq" },
  autonomy: { good: 0.5, warn: 0.3, hint: "≥ 0,5 — moliyaviy mustaqil" },
  debtToEquity: { good: 1, warn: 2, reverse: true, hint: "≤ 1 yaxshi; > 2 qarz yuki yuqori" }
};

export function grade(key, value) {
  const n = NORMS[key];
  if (!n || value === null || !Number.isFinite(value)) return null;
  if (n.reverse) return value <= n.good ? "good" : value <= n.warn ? "warn" : "bad";
  return value >= n.good ? "good" : value >= n.warn ? "warn" : "bad";
}

/* ================= KREDIT SCORING (o'quv prototipi) =================
   Haqiqiy bank modeli emas: oddiy, tushunarli ballar yig'indisi (0–100). */
export const HISTORY = {
  good: { label: "Ijobiy, kechikishlarsiz", points: 30 },
  none: { label: "Kredit tarixi yo'q", points: 15 },
  minor: { label: "30 kungacha kechikishlar bo'lgan", points: 8 },
  bad: { label: "30 kundan ortiq kechikish / muddati o'tgan", points: 0 }
};

export function scoring({ income, existingPayments = 0, newPayment = 0, history = "none", jobMonths = 0, age = 30 }) {
  const dti = income > 0 ? (existingPayments + newPayment) / income * 100 : Infinity;
  const factors = [];
  // Qarz yuki (DTI) — eng muhim omil, 40 ball
  const dtiPoints = dti <= 20 ? 40 : dti <= 35 ? 32 : dti <= 50 ? 20 : dti <= 60 ? 8 : 0;
  factors.push({ key: "dti", label: "Qarz yuki (DTI)", points: dtiPoints, max: 40 });
  const historyPoints = (HISTORY[history] || HISTORY.none).points;
  factors.push({ key: "history", label: "Kredit tarixi", points: historyPoints, max: 30 });
  const jobPoints = jobMonths >= 36 ? 15 : jobMonths >= 12 ? 11 : jobMonths >= 6 ? 6 : 2;
  factors.push({ key: "job", label: "Ish staji (joriy joyda)", points: jobPoints, max: 15 });
  const agePoints = age < 21 || age > 65 ? 4 : age < 25 ? 9 : 15;
  factors.push({ key: "age", label: "Yosh", points: agePoints, max: 15 });

  const score = factors.reduce((s, f) => s + f.points, 0);
  const blocked = dti > 50 || history === "bad";
  const band = blocked ? "E" : score >= 85 ? "A" : score >= 70 ? "B" : score >= 55 ? "C" : score >= 40 ? "D" : "E";
  return { score, band, dti, factors, blocked };
}

/* ================= SOLIQ KALENDARI =================
   Har bir qoida: qaysi oylarda, nechanchi kuni, qaysi davr uchun. verified — manbalarda tasdiqlangan. */
export const DEADLINE_RULES = [
  { id: "pit-social", day: 15, months: "all", title: "JShDS va ijtimoiy soliq", what: "Oylik hisobot va to'lov", period: "prevMonth", verified: true },
  { id: "vat", day: 20, months: "all", title: "QQS", what: "Hisobot va to'lov", period: "prevMonth", verified: true },
  { id: "profit-advance", day: 23, months: "all", title: "Foyda solig'i — bo'nak", what: "Oylik bo'nak to'lovi (bo'nak to'lovchilar uchun)", period: "month", verified: false },
  { id: "profit-q", day: 20, months: [4, 7, 10], title: "Foyda solig'i", what: "Choraklik hisobot", period: "prevQuarter", verified: true },
  { id: "turnover-q", day: 15, months: [1, 4, 7, 10], title: "Aylanmadan olinadigan soliq", what: "Choraklik hisobot va to'lov", period: "prevQuarter", verified: false },
  { id: "pit-social-y", day: 15, months: [2], title: "JShDS va ijtimoiy soliq — yillik", what: "Yillik hisobot", period: "prevYear", verified: true },
  { id: "annual-fin", day: 1, months: [3], title: "Yillik moliyaviy hisobot va foyda solig'i", what: "Yillik hisobotlar", period: "prevYear", verified: false }
];

const MONTHS_UZ = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
export const monthName = i => MONTHS_UZ[i];

function periodText(kind, year, month) {
  // month: 1..12 — muddat qaysi oyda
  const prev = new Date(year, month - 2, 1);
  if (kind === "prevMonth") return `${prev.getFullYear()}-yil ${MONTHS_UZ[prev.getMonth()]} uchun`;
  if (kind === "month") return `${year}-yil ${MONTHS_UZ[month - 1]} uchun`;
  if (kind === "prevQuarter") {
    const q = Math.floor(prev.getMonth() / 3) + 1;
    return `${prev.getFullYear()}-yil ${q}-chorak uchun`;
  }
  return `${year - 1}-yil uchun`;
}

/* Dam olish kuniga (shanba/yakshanba) to'g'ri kelsa — keyingi ish kuniga ko'chadi */
export function shiftToWorkday(date) {
  const d = new Date(date);
  while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1);
  return d;
}

const dayKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/* from (Date) dan boshlab `days` kun ichidagi muddatlar, sana bo'yicha tartiblangan */
export function upcomingDeadlines(from, days = 60, custom = []) {
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const end = new Date(start); end.setDate(end.getDate() + days);
  const events = [];
  for (let y = start.getFullYear(); y <= end.getFullYear(); y++) {
    for (let m = 1; m <= 12; m++) {
      for (const rule of DEADLINE_RULES) {
        if (rule.months !== "all" && !rule.months.includes(m)) continue;
        const original = new Date(y, m - 1, rule.day);
        const date = shiftToWorkday(original);
        if (date < start || date > end) continue;
        events.push({
          id: `${rule.id}-${y}-${m}`, date: dayKey(date), title: rule.title, what: rule.what,
          period: periodText(rule.period, y, m), verified: rule.verified, moved: date.getTime() !== original.getTime()
        });
      }
    }
  }
  for (const c of custom) {
    const d = new Date(`${c.date}T00:00:00`);
    if (d >= start && d <= end) events.push({ id: c.id, date: c.date, title: c.title, what: "Shaxsiy eslatma", period: "", custom: true, verified: true });
  }
  return events.sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
}

export function daysUntil(dateKey, from = new Date()) {
  const today = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  return Math.round((new Date(`${dateKey}T00:00:00`) - today) / 864e5);
}

/* ================= VALYUTA =================
   Markaziy bank (cbu.uz) javobini oddiy ko'rinishga keltirish */
export function parseCbuRates(list) {
  return list.map(item => ({
    code: item.Ccy,
    name: item.CcyNm_UZ,
    nominal: Number(item.Nominal) || 1,
    rate: Number(item.Rate),
    diff: Number(item.Diff),
    date: item.Date // "12.12.2026"
  })).filter(item => Number.isFinite(item.rate) && item.rate > 0);
}

/* So'mga nisbatan konvertatsiya: rates — { USD: {rate, nominal}, ... }, UZS = 1 */
export function convertCurrency(value, from, to, rates) {
  const perUnit = code => (code === "UZS" ? 1 : rates[code] ? rates[code].rate / rates[code].nominal : NaN);
  return value * perUnit(from) / perUnit(to);
}

export { round2 };
