/* Oylik hisobi (vedomost): har bir xodim bo'yicha butun so'mgacha yaxlitlanadi, jami — yaxlitlangan qatorlar yig'indisi */
import { RATES, monthName } from "./finance.js";
import { workbook, STYLE as S } from "./xlsx.js";

const share = (sum, rate) => Math.round(Number((sum * rate / 100).toFixed(6)));
export const socialRate = budget => (budget ? RATES.socialBudget : RATES.social);

export function payRow({ base = 0, bonus = 0, deduction = 0 }, budget = false) {
  const gross = base + bonus, pit = share(gross, RATES.pit), inps = share(gross, RATES.inps), social = share(gross, socialRate(budget));
  return { base, bonus, deduction, gross, pit, inps, social, net: gross - pit - deduction };
}
const FIELDS = ["base", "bonus", "gross", "pit", "inps", "deduction", "net", "social"];
export function payroll(people, budget = false) {
  const rows = people.map(p => ({ ...p, ...payRow(p, budget) }));
  const total = Object.fromEntries(FIELDS.map(k => [k, rows.reduce((s, r) => s + r[k], 0)]));
  return { rows, total: { ...total, pitBudget: total.pit - total.inps, cost: total.gross + total.social } };
}

export const monthText = key => { const [y, m] = key.split("-").map(Number); return `${y}-yil ${monthName(m - 1)}`; };
export const fileName = (firm, month) => `Oylik_${firm.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "firma"}_${month}`;

/* Yangi oy: oxirgi to'ldirilgan oyning xodimlari ko'chadi, qo'shimcha va ushlanmalar nolga tushadi */
export function peopleFor(months, month) {
  if (months[month]) return months[month];
  const last = Object.keys(months).filter(m => m < month).sort().at(-1);
  return last ? months[last].map(p => ({ ...p, bonus: 0, deduction: 0 })) : [];
}

export const COLUMNS = ["№", "F.I.Sh.", "Lavozimi", "Oklad", "Qo'shimcha", "Jami hisoblandi", `JShDS ${RATES.pit}%`, `Shundan INPS ${String(RATES.inps).replace(".", ",")}%`, "Boshqa ushlanma", "Qo'lga beriladi", "Ijtimoiy soliq", "Imzo"];

/* Excel: soliqlar formula bilan — oklad o'zgartirilsa, hammasi qayta hisoblanadi */
export function payrollXlsx({ firm, month, people, budget, logo }) {
  const { rows, total } = payroll(people, budget), head = 5, first = head + 1, last = head + rows.length, sum = last + 1;
  const m = (v, f) => ({ v, f, s: S.money }), rate = r => `${r}%`;
  const body = rows.map((r, i) => {
    const n = first + i;
    return [{ v: i + 1, s: S.center }, { v: r.name, s: S.cell }, { v: r.position || "", s: S.cell }, m(r.base), m(r.bonus),
      m(r.gross, `D${n}+E${n}`), m(r.pit, `ROUND(F${n}*${rate(RATES.pit)},0)`), m(r.inps, `ROUND(F${n}*${rate(RATES.inps)},0)`), m(r.deduction),
      m(r.net, `F${n}-G${n}-I${n}`), m(r.social, `ROUND(F${n}*${rate(socialRate(budget))},0)`), { v: "", s: S.cell }];
  });
  const T = (v, c) => ({ v, f: `SUM(${c}${first}:${c}${last})`, s: S.totalMoney });
  const line = (label, v, f) => [null, { v: label, s: S.text }, null, { v, f, s: S.plainMoney }];
  const table = [
    [], // logotip uchun joy
    [{ v: firm, s: S.title }], [{ v: `Oylik hisob-kitob qaydnomasi — ${monthText(month)}`, s: S.bold }], [],
    COLUMNS.map((v, i) => ({ v: i === 10 ? `${v} ${socialRate(budget)}%` : v, s: S.head })), ...body,
    [{ v: "", s: S.totalText }, { v: "Jami", s: S.totalText }, { v: "", s: S.totalText }, T(total.base, "D"), T(total.bonus, "E"), T(total.gross, "F"), T(total.pit, "G"), T(total.inps, "H"), T(total.deduction, "I"), T(total.net, "J"), T(total.social, "K"), { v: "", s: S.totalText }],
    [],
    line("JShDS (INPSsiz), budjetga", total.pitBudget, `G${sum}-H${sum}`), line("INPS", total.inps, `H${sum}`), line("Ijtimoiy soliq", total.social, `K${sum}`),
    line("Korxonaning jami xarajati", total.cost, `F${sum}+K${sum}`), [],
    [null, "Rahbar: ____________________", null, null, null, "Bosh hisobchi: ____________________"]
  ];
  return workbook({
    name: monthText(month), rows: table, widths: [5, 30, 20, 14, 14, 16, 14, 13, 14, 16, 15, 14],
    heights: { 1: logo ? logo.height * 0.75 + 8 : 6, 2: 22, [head]: 34, ...Object.fromEntries(rows.map((_, i) => [first + i, 22])) },
    repeatRow: head, image: logo
  });
}
