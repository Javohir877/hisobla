import test from "node:test";
import assert from "node:assert/strict";
import { payRow, payroll, peopleFor, fileName, payrollXlsx } from "../src/lib/payroll.js";

test("oylik: JShDS ichida INPS, ushlanma, ijtimoiy soliq", () => {
  const r = payRow({ base: 9_000_000, bonus: 1_000_000, deduction: 500_000 });
  assert.deepEqual([r.gross, r.pit, r.inps, r.net, r.social], [10_000_000, 1_200_000, 10_000, 8_300_000, 1_200_000]);
  assert.equal(payRow({ base: 10_000_000 }, true).social, 2_500_000);
  assert.equal(payRow({ base: 1_234_500 }).inps, 1235); // 1234,5 → yuqoriga, Excel ROUND kabi
});

test("oylik: jami — qatorlar yig'indisi", () => {
  const { rows, total } = payroll([{ base: 3_333_333 }, { base: 7_777_777, bonus: 1 }, { base: 1_234_500, deduction: 7 }]);
  for (const k of ["gross", "pit", "net", "social"]) assert.equal(total[k], rows.reduce((s, r) => s + r[k], 0));
  assert.equal(total.net + total.pit + 7, total.gross);
  assert.equal(total.cost, total.gross + total.social);
});

test("yangi oyga xodimlar ko'chadi, qo'shimchalar ko'chmaydi", () => {
  const months = { "2026-10": [{ id: 1, base: 5, bonus: 2, deduction: 1 }], "2026-12": [] };
  assert.deepEqual(peopleFor(months, "2026-11"), [{ id: 1, base: 5, bonus: 0, deduction: 0 }]);
  assert.deepEqual(peopleFor(months, "2026-12"), []);
  assert.deepEqual(peopleFor(months, "2026-09"), []);
});

test("fayl nomi va xlsx tuzilishi: maxsus belgilar buzmaydi", () => {
  assert.equal(fileName('"Baraka" savdo/MChJ', "2026-12"), "Oylik_Baraka-savdo-MChJ_2026-12");
  const bytes = payrollXlsx({ firm: 'A&B <"x">', month: "2026-12", people: [{ name: "=1+1 \u0001Ғайрат", base: 100 }] });
  const text = new TextDecoder().decode(bytes);
  assert.ok(text.startsWith("PK") && text.includes("A&amp;B &lt;&quot;x&quot;&gt;") && text.includes(">=1+1 Ғайрат<"));
});
