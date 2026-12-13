import test from "node:test";
import assert from "node:assert/strict";
import { q } from "../src/lib/algebra.js";
import { solveLinearIneq, solveQuadraticIneq, solveGeneralIneq, intervalsText, niceText } from "../src/lib/inequality.js";

const ans = r => intervalsText(r.intervals);

test("chiziqli tengsizlik: manfiy koeffitsientda belgi o'zgaradi", () => {
  assert.equal(ans(solveLinearIneq(q(2), q(-6), ">")), "(3; +∞)");
  assert.equal(ans(solveLinearIneq(q(-2), q(6), ">=")), "(−∞; 3]");
  assert.ok(solveLinearIneq(q(-2), q(6), ">=").steps.some(s => s.includes("teskarisiga")));
  assert.equal(ans(solveLinearIneq(q(0), q(1), ">")), "(−∞; +∞)");
  assert.equal(ans(solveLinearIneq(q(0), q(1), "<")), "∅ (yechim yo'q)");
});

test("kvadrat tengsizlik: aniq ildizlar bilan", () => {
  assert.equal(ans(solveQuadraticIneq(q(1), q(-5), q(6), "<")), "(2; 3)");
  assert.equal(ans(solveQuadraticIneq(q(1), q(-5), q(6), ">=")), "(−∞; 2] ∪ [3; +∞)");
  assert.equal(ans(solveQuadraticIneq(q(1), q(0), q(-2), "<=")), "[−√2; √2]");
  assert.equal(ans(solveQuadraticIneq(q(1), q(0), q(1), ">")), "(−∞; +∞)");
  assert.equal(ans(solveQuadraticIneq(q(1), q(0), q(1), "<")), "∅ (yechim yo'q)");
  assert.equal(ans(solveQuadraticIneq(q(1), q(-4), q(4), "<=")), "{2}");
  assert.equal(ans(solveQuadraticIneq(q(1), q(-4), q(4), ">")), "(−∞; 2) ∪ (2; +∞)");
  assert.equal(ans(solveQuadraticIneq(q(-1), q(0), q(4), ">")), "(−2; 2)");
});

test("intervallar usuli: kasr-ratsional va urinma ildizlar", () => {
  assert.equal(ans(solveGeneralIneq("(x-1)/(x+2)", "0", ">=")), "(−∞; −2) ∪ [1; +∞)");
  assert.equal(ans(solveGeneralIneq("(x-1)(x+2)^2(x-3)", "0", "<")), "(1; 3)");
  assert.equal(ans(solveGeneralIneq("(x-1)(x+2)^2(x-3)", "0", "<=")), "{−2} ∪ [1; 3]");
  assert.equal(ans(solveGeneralIneq("x^2", "2x + 3", ">")), "(−∞; −1) ∪ (3; +∞)");
  assert.equal(ans(solveGeneralIneq("1/x", "0", "<")), "(−∞; 0)");
  assert.equal(ans(solveGeneralIneq("sqrt(x)", "2", "<")), "[0; 4)");
  assert.equal(ans(solveGeneralIneq("abs(x-1)", "3", "<=")), "[−2; 4]");
  assert.equal(ans(solveGeneralIneq("x^2 - 2", "0", "<")), "(−√2; √2)");
});

test("son ko'rinishi", () => {
  assert.equal(niceText(1.5), "3/2");
  assert.equal(niceText(-Math.SQRT2), "−√2");
  assert.equal(niceText(Math.sqrt(3) / 2), "√3/2");
  assert.ok(niceText(Math.PI).startsWith("≈"));
});
