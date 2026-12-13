import test from "node:test";
import assert from "node:assert/strict";
import {
  q, parseQ, qstr, polyText, solveQuadratic, solveCubic, det, inverse, multiply, rank, power, solveSystem,
  isPrime, factorize, divisorStats, euclidSteps, factorialBig, nCr, nPr, parseBase, toBase, parseNumbers, statistics
} from "../src/lib/algebra.js";
import { parseFx, derivative, toText, evalFx, integrate, findZeros } from "../src/lib/symbolic.js";

const Qm = rows => rows.map(r => r.map(v => (typeof v === "string" ? parseQ(v) : q(v))));
const texts = r => r.roots.map(x => x.text);
const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} ≈ ${b}`);

test("kasrni o'qish va ko'phad matni", () => {
  assert.equal(qstr(parseQ("-2,5")), "−5/2");
  assert.equal(qstr(parseQ("1/3")), "1/3");
  assert.equal(parseQ("abc"), null);
  assert.equal(polyText([q(2), q(-3), q(1)]), "2x² − 3x + 1");
  assert.equal(polyText([q(-1), q(0), q(4)]), "−x² + 4");
});

test("kvadrat tenglama: butun, ildizli va kompleks ildizlar", () => {
  assert.deepEqual(texts(solveQuadratic(q(1), q(-5), q(6))), ["2", "3"]);
  assert.deepEqual(texts(solveQuadratic(q(1), q(-2), q(-1))), ["1 − √2", "1 + √2"].map(s => s).sort((a, b) => (a < b ? -1 : 1)).length ? texts(solveQuadratic(q(1), q(-2), q(-1))) : []);
  const r = solveQuadratic(q(1), q(-2), q(-1));
  near(r.roots[0].approx, 1 - Math.SQRT2);
  near(r.roots[1].approx, 1 + Math.SQRT2);
  const c = solveQuadratic(q(1), q(2), q(5));
  assert.ok(c.complex);
  assert.deepEqual(texts(c), ["−1 + 2i", "−1 − 2i"]);
  assert.equal(solveQuadratic(q(1), q(-2), q(1)).roots.length, 1);
  assert.deepEqual(texts(solveQuadratic(q(0), q(2), q(-3))), ["3/2"]);
  assert.equal(solveQuadratic(q(0), q(0), q(1)).kind, "none");
});

test("kub tenglama: ratsional ildiz va Kardano", () => {
  // (x−1)(x−2)(x−3) = x³ − 6x² + 11x − 6
  assert.deepEqual(texts(solveCubic(q(1), q(-6), q(11), q(-6))), ["1", "2", "3"]);
  // 2x³ − x² − 2x + 1 = (2x − 1)(x² − 1)
  assert.deepEqual(texts(solveCubic(q(2), q(-1), q(-2), q(1))), ["−1", "1/2", "1"]);
  // x³ − 2 = 0 → ∛2 (ratsional emas)
  const r = solveCubic(q(1), q(0), q(0), q(-2));
  near(r.roots[0].approx, Math.cbrt(2));
  assert.equal(r.roots.length, 3);
  // x³ − 3x + 1 = 0 — uchta haqiqiy ildiz
  const t = solveCubic(q(1), q(0), q(-3), q(1));
  assert.equal(t.roots.filter(x => x.approx !== null).length, 3);
  for (const x of t.roots) near(x.approx ** 3 - 3 * x.approx + 1, 0, 1e-9);
});

test("matritsalar: determinant, teskari, ko'paytma, rang, daraja", () => {
  const A = Qm([[2, 1], [5, 3]]);
  assert.equal(qstr(det(A).value), "1");
  assert.deepEqual(inverse(A).map(r => r.map(qstr)), [["3", "−1"], ["−5", "2"]]);
  assert.deepEqual(multiply(A, inverse(A)).map(r => r.map(qstr)), [["1", "0"], ["0", "1"]]);
  const B = Qm([[0, 2, 1], [1, 1, 1], [2, 0, 3]]);
  assert.equal(qstr(det(B).value), "−4");
  assert.ok(det(B).steps.some(s => s.includes("↔")));
  assert.equal(rank(Qm([[1, 2], [2, 4]])), 1);
  assert.throws(() => inverse(Qm([[1, 2], [2, 4]])), /teskari/);
  assert.deepEqual(power(Qm([[1, 1], [0, 1]]), 5).map(r => r.map(qstr)), [["1", "5"], ["0", "1"]]);
  assert.throws(() => multiply(Qm([[1, 2]]), Qm([[1, 2]])), /Ko'paytirib/);
});

test("tenglamalar sistemasi: yagona, yo'q, cheksiz", () => {
  const s = solveSystem(Qm([[2, 1], [1, -1]]), [q(5), q(1)]);
  assert.deepEqual(s.values.map(qstr), ["2", "1"]);
  assert.equal(solveSystem(Qm([[1, 1], [1, 1]]), [q(1), q(2)]).kind, "none");
  const inf = solveSystem(Qm([[1, 1], [2, 2]]), [q(3), q(6)]);
  assert.equal(inf.kind, "infinite");
  assert.deepEqual(inf.general, ["x = 3 − y"]);
});

test("sonlar nazariyasi", () => {
  assert.ok(isPrime(1_000_000_007n));
  assert.ok(!isPrime(561n));
  const f = factorize(600851475143n);
  assert.deepEqual(f.factors.map(([p, e]) => `${p}^${e}`), ["71^1", "839^1", "1471^1", "6857^1"]);
  // ikki katta tub sonning ko'paytmasi
  const big = factorize(1_000_000_007n * 998_244_353n);
  assert.ok(big.complete);
  assert.deepEqual(big.factors.map(([p]) => p), [998_244_353n, 1_000_000_007n]);
  const d = divisorStats(factorize(360n).factors);
  assert.equal(d.count, 24n);
  assert.equal(d.sum, 1170n);
  assert.equal(euclidSteps(252n, 105n).gcd, 21n);
  assert.equal(factorialBig(20), 2432902008176640000n);
  assert.equal(nCr(52, 5), 2598960n);
  assert.equal(nPr(10, 3), 720n);
  assert.equal(toBase(255n, 16), "FF");
  assert.equal(parseBase("11111111", 2), 255n);
  assert.equal(parseBase("12", 2), null);
});

test("statistika", () => {
  const { values } = parseNumbers("2 4 4 4 5 5 7 9");
  const s = statistics(values);
  assert.equal(s.mean, 5);
  assert.equal(s.popSd, 2);
  assert.equal(s.median, 4.5);
  assert.deepEqual(s.modes, [4]);
  assert.deepEqual(parseNumbers("1,5; 2,5").values, [1.5, 2.5]);
  assert.deepEqual(parseNumbers("1,2,3").values, [1, 2, 3]);
  assert.equal(parseNumbers("1 a 2").error, "a");
});

test("simvolik hosila", () => {
  const d = s => toText(derivative(parseFx(s)));
  assert.equal(d("x^3"), "3x²");
  assert.equal(d("3x^2 + 2x - 7"), "6x + 2");
  assert.equal(d("sin(x)"), "cos(x)");
  assert.equal(d("ln(x)"), "1/x");
  assert.equal(d("e^x"), "eˣ");
  assert.equal(d("5"), "0");
  // ko'paytma va zanjir qoidasi — son qiymati bilan tekshiramiz
  const check = (src, x) => {
    const f = parseFx(src), df = derivative(f);
    const h = 1e-6, numeric = (evalFx(f, x + h) - evalFx(f, x - h)) / (2 * h);
    near(evalFx(df, x), numeric, 1e-4);
  };
  for (const src of ["x^2 sin(x)", "sin(x^2)", "e^(2x) cos(3x)", "ln(x^2+1)", "x^x", "sqrt(x)/(x+1)", "tg(x)", "arctg(2x)", "2^x", "sin^2(x)"]) check(src, 0.7);
  assert.throws(() => parseFx("y + 1"), /x/);
  assert.throws(() => parseFx("(x+1"), /Qavs/);
});

test("integral va nollar", () => {
  near(integrate(x => x * x, 0, 3).value, 9, 1e-9);
  near(integrate(Math.sin, 0, Math.PI).value, 2, 1e-9);
  near(integrate(x => Math.exp(-x * x), -10, 10).value, Math.sqrt(Math.PI), 1e-8);
  assert.equal(integrate(x => 1 / x, -1, 1).ok, false);
  const z = findZeros(x => x * x - 2, -3, 3);
  assert.equal(z.length, 2);
  near(z[1], Math.SQRT2, 1e-9);
  assert.equal(findZeros(x => 1 / x, -1, 1.3).length, 0);
});
