/* Murakkab matematika: tenglamalar, matritsalar, sonlar nazariyasi, statistika.
   Iloji bo'lsa hisob aniq (BigInt kasrlar va ildizlar bilan) olib boriladi, qadamlar matn sifatida qaytariladi. */
import M from "./math-core.js";
import { Q, rational, rootOf, add as radd, sub as rsub, mul as rmul, formatRadical, approx as rapprox } from "./radicals.js";

const rfmt = v => formatRadical(v).replace(/-/g, "−");
export const fail = message => { const e = new Error(message); e.isMath = true; return e; };
const babs = a => (a < 0n ? -a : a);

/* ================= Kasrlar ================= */
export const q = (n, d = 1) => Q(BigInt(n), BigInt(d));
export const qadd = (a, b) => Q(a.n * b.d + b.n * a.d, a.d * b.d);
export const qsub = (a, b) => Q(a.n * b.d - b.n * a.d, a.d * b.d);
export const qmul = (a, b) => Q(a.n * b.n, a.d * b.d);
export const qdiv = (a, b) => { if (b.n === 0n) throw fail("Nolga bo'lish mumkin emas"); return Q(a.n * b.d, a.d * b.n); };
export const qneg = a => ({ n: -a.n, d: a.d });
export const qabs = a => ({ n: babs(a.n), d: a.d });
export const qzero = a => a.n === 0n;
export const qeq = (a, b) => a.n === b.n && a.d === b.d;
export const qnum = a => M.toNum({ exact: true, n: a.n, d: a.d });
/* Matn: "-3/4" → "−3/4" */
export const qstr = a => `${a.n < 0n ? "−" : ""}${babs(a.n)}${a.d === 1n ? "" : `/${a.d}`}`;
/* Qavs bilan (manfiy yoki kasr bo'lsa): ko'paytmalarda ishlatiladi */
export const qpar = a => (a.n < 0n || a.d !== 1n ? `(${qstr(a)})` : qstr(a));

/* "3", "-2,5", "1/3", "0,(3)" → kasr; noto'g'ri bo'lsa null */
export function parseQ(text) {
  const s = String(text).trim().replace(/\s+/g, "").replace(/−/g, "-");
  if (!s) return null;
  try {
    const m = s.match(/^([+-]?[^/]+)\/([+-]?[^/]+)$/);
    if (m) {
      const a = M.parseDecimal(m[1]), b = M.parseDecimal(m[2]);
      if (!a || !b || !a.exact || !b.exact || b.n === 0n) return null;
      return qdiv(Q(a.n, a.d), Q(b.n, b.d));
    }
    const v = M.parseDecimal(s);
    return v && v.exact ? Q(v.n, v.d) : null;
  } catch {
    return null;
  }
}

/* Ko'phad matni: [2, -3, 1] → "2x² − 3x + 1" */
const SUP = { 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
export function polyText(coeffs, v = "x") {
  const deg = coeffs.length - 1;
  let out = "";
  coeffs.forEach((c, i) => {
    if (qzero(c)) return;
    const p = deg - i;
    const neg = c.n < 0n;
    const abs = qabs(c);
    const one = abs.n === 1n && abs.d === 1n;
    const coef = p === 0 ? qstr(abs) : one ? "" : abs.d === 1n ? qstr(abs) : `(${qstr(abs)})`;
    const term = `${coef}${p === 0 ? "" : v}${p > 1 ? String(p).split("").map(d => SUP[d]).join("") : ""}`;
    out += out ? (neg ? ` − ${term}` : ` + ${term}`) : (neg ? `−${term}` : term);
  });
  return out || "0";
}

/* ================= Tenglamalar ================= */
const root = (text, approx, extra = {}) => ({ text, approx, ...extra });

/* ax² + bx + c = 0 (a = 0 bo'lsa — chiziqli) */
export function solveQuadratic(a, b, c) {
  const steps = [];
  if (qzero(a)) {
    if (qzero(b)) return { kind: qzero(c) ? "all" : "none", roots: [], steps: [qzero(c) ? "0 = 0 — har qanday x yechim" : `${qstr(c)} = 0 — yechim yo'q`] };
    const x = qdiv(qneg(c), b);
    steps.push(`${polyText([b, c])} = 0`, `${polyText([b, q(0)])} = ${qstr(qneg(c))}`, `x = ${qstr(qneg(c))} / ${qpar(b)} = ${qstr(x)}`);
    return { kind: "roots", roots: [root(qstr(x), qnum(x), { exact: true })], steps, degree: 1 };
  }
  const D = qsub(qmul(b, b), qmul(q(4), qmul(a, c)));
  steps.push(`D = b² − 4ac = ${qpar(b)}² − 4·${qpar(a)}·${qpar(c)} = ${qstr(D)}`);
  const twoA = qmul(q(2), a);
  const R = qdiv(qneg(b), twoA);
  if (qzero(D)) {
    steps.push("D = 0, demak bitta (ikki karrali) ildiz bor", `x = −b / 2a = ${qstr(qneg(b))} / ${qpar(twoA)} = ${qstr(R)}`);
    return { kind: "roots", roots: [root(qstr(R), qnum(R), { exact: true, double: true })], steps, degree: 2 };
  }
  if (D.n > 0n) {
    const sq = rootOf(2n, rational(D));
    const inv = rational(qdiv(q(1), twoA));
    const x1 = rmul(radd(rational(qneg(b)), sq), inv);
    const x2 = rmul(rsub(rational(qneg(b)), sq), inv);
    steps.push(`D > 0, demak ikkita haqiqiy ildiz bor`, `√D = ${rfmt(sq)}`,
      `x = (−b ± √D) / 2a = (${qstr(qneg(b))} ± ${rfmt(sq)}) / ${qpar(twoA)}`);
    const roots = [x1, x2].map(v => root(rfmt(v), rapprox(v), { exact: true })).sort((p, r) => p.approx - r.approx);
    steps.push(`x₁ = ${roots[0].text}, x₂ = ${roots[1].text}`);
    steps.push(`Tekshiruv (Viyet): x₁ + x₂ = −b/a = ${qstr(qdiv(qneg(b), a))}, x₁·x₂ = c/a = ${qstr(qdiv(c, a))}`);
    return { kind: "roots", roots, steps, degree: 2 };
  }
  const im = rmul(rootOf(2n, rational(qneg(D))), rational(qdiv(q(1), qabs(twoA))));
  const imText = rfmt(im);
  const imPart = imText === "1" ? "i" : /[+−-]/.test(imText.slice(1)) ? `(${imText})i` : /[√/]/.test(imText) ? `${imText}·i` : `${imText}i`;
  const re = qzero(R) ? "" : `${qstr(R)} `;
  steps.push("D < 0, haqiqiy ildiz yo'q — ikkita kompleks ildiz bor (i² = −1)",
    `√D = √(${qstr(D)}) = ${rfmt(rootOf(2n, rational(qneg(D))))}·i`,
    `x = (−b ± √D) / 2a`);
  return {
    kind: "roots", complex: true, degree: 2, steps,
    roots: [root(`${re}${re ? "+ " : ""}${imPart}`, null, { exact: true }), root(`${re}${re ? "− " : "−"}${imPart}`, null, { exact: true })]
  };
}

function divisorsOf(n) {
  n = babs(n);
  if (n === 0n) return null;
  if (n === 1n) return [1n];
  const f = M.primeFactors(n);
  if (!f) return null;
  let list = [1n];
  for (const [p, e] of f) {
    const next = [];
    for (const d of list) { let m = 1n; for (let i = 0; i <= e; i++) { next.push(d * m); m *= BigInt(p); } }
    list = next;
    if (list.length > 5000) return null;
  }
  return list.sort((x, y) => (x < y ? -1 : 1));
}

const evalQ = (coeffs, x) => coeffs.reduce((acc, c) => qadd(qmul(acc, x), c), q(0));

/* ax³ + bx² + cx + d = 0 */
export function solveCubic(a, b, c, d) {
  if (qzero(a)) return solveQuadratic(b, c, d);
  const coeffs = [a, b, c, d];
  const steps = [];
  // Ratsional ildiz: p | ozod had, q | bosh koeffitsient
  const L = coeffs.reduce((l, x) => M.bLcm(l, x.d), 1n);
  const ints = coeffs.map(x => x.n * (L / x.d));
  let found = null;
  if (ints[3] === 0n) found = q(0);
  else {
    const ps = divisorsOf(ints[3]), qs = divisorsOf(ints[0]);
    if (ps && qs) {
      outer: for (const p of ps) for (const qq of qs) for (const s of [1n, -1n]) {
        const r = Q(s * p, qq);
        if (qzero(evalQ(coeffs, r))) { found = r; break outer; }
      }
    }
  }
  if (found) {
    const b2 = a, c2 = qadd(b, qmul(b2, found)), d2 = qadd(c, qmul(c2, found));
    steps.push(ints[3] === 0n ? "Ozod had 0 — x = 0 ildiz, x ni qavsdan chiqaramiz"
      : `Ratsional ildizni qidiramiz: ±(ozod had bo'luvchilari)/(bosh koeffitsient bo'luvchilari)`,
    `x = ${qstr(found)} — ildiz: P(${qstr(found)}) = 0`,
    `(${polyText(coeffs)}) : (x ${found.n < 0n ? "+" : "−"} ${qstr(qabs(found))}) = ${polyText([b2, c2, d2])}`,
    `Endi ${polyText([b2, c2, d2])} = 0 ni yechamiz:`);
    const rest = solveQuadratic(b2, c2, d2);
    steps.push(...rest.steps.map(s => `   ${s}`));
    const roots = [root(qstr(found), qnum(found), { exact: true })];
    for (const r of rest.roots) {
      if (r.approx !== null && Math.abs(r.approx - qnum(found)) < 1e-12 && r.text === qstr(found)) roots[0].double = true;
      else roots.push(r);
    }
    roots.sort((x, y) => (x.approx ?? Infinity) - (y.approx ?? Infinity));
    return { kind: "roots", roots, complex: rest.complex, steps, degree: 3 };
  }
  // Kardano formulasi (taqribiy)
  const [A, B, C, Dd] = coeffs.map(qnum);
  const bb = B / A, cc = C / A, dd = Dd / A;
  const p = cc - bb * bb / 3, qv = 2 * bb ** 3 / 27 - bb * cc / 3 + dd;
  const delta = (qv / 2) ** 2 + (p / 3) ** 3;
  const shift = -bb / 3;
  const fmt = x => M.formatFloat(Number(x.toPrecision(12)), 8);
  steps.push("Ratsional ildiz yo'q — Kardano formulasi bilan taqribiy yechamiz",
    `x = t ${shift >= 0 ? "+" : "−"} ${fmt(Math.abs(shift))} almashtirish: t³ + pt + q = 0, p = ${fmt(p)}, q = ${fmt(qv)}`,
    `Δ = (q/2)² + (p/3)³ = ${fmt(delta)}`);
  const eps = 1e-12 * Math.max(1, Math.abs(qv), Math.abs(p));
  if (delta > eps) {
    const u = Math.cbrt(-qv / 2 + Math.sqrt(delta)), v = Math.cbrt(-qv / 2 - Math.sqrt(delta));
    const x1 = u + v + shift, re = -(u + v) / 2 + shift, im = Math.abs((u - v) * Math.sqrt(3) / 2);
    steps.push("Δ > 0 — bitta haqiqiy va ikkita kompleks ildiz");
    return {
      kind: "roots", complex: true, degree: 3, steps, approximate: true,
      roots: [root(`≈ ${fmt(x1)}`, x1), root(`≈ ${fmt(re)} + ${fmt(im)}i`, null), root(`≈ ${fmt(re)} − ${fmt(im)}i`, null)]
    };
  }
  if (Math.abs(delta) <= eps) {
    const u = Math.cbrt(-qv / 2);
    steps.push("Δ = 0 — karrali ildiz bor");
    const r = [2 * u + shift, -u + shift].sort((x, y) => x - y);
    return { kind: "roots", degree: 3, steps, approximate: true, roots: r.map(x => root(`≈ ${fmt(x)}`, x)) };
  }
  const m = 2 * Math.sqrt(-p / 3);
  const phi = Math.acos(Math.max(-1, Math.min(1, (3 * qv) / (p * m))));
  steps.push("Δ < 0 — uchta har xil haqiqiy ildiz (trigonometrik usul)");
  const xs = [0, 1, 2].map(k => m * Math.cos(phi / 3 - (2 * Math.PI * k) / 3) + shift).sort((x, y) => x - y);
  return { kind: "roots", degree: 3, steps, approximate: true, roots: xs.map(x => root(`≈ ${fmt(x)}`, x)) };
}

/* ================= Matritsalar ================= */
const clone = A => A.map(r => r.slice());
const size = A => `${A.length}×${A[0].length}`;
export const identity = n => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => q(i === j ? 1 : 0)));

export function det(A) {
  const n = A.length;
  if (n !== A[0].length) throw fail("Determinant faqat kvadrat matritsa uchun hisoblanadi");
  const m = clone(A), steps = [];
  let sign = 1;
  for (let col = 0; col < n; col++) {
    let p = col;
    while (p < n && qzero(m[p][col])) p++;
    if (p === n) { steps.push(`${col + 1}-ustunda diagonaldan pastda nolga teng bo'lmagan son yo'q — det = 0`); return { value: q(0), steps, matrix: m }; }
    if (p !== col) { [m[p], m[col]] = [m[col], m[p]]; sign = -sign; steps.push(`Q${col + 1} ↔ Q${p + 1} (satrlar almashdi — ishora o'zgaradi)`); }
    for (let r = col + 1; r < n; r++) {
      if (qzero(m[r][col])) continue;
      const f = qdiv(m[r][col], m[col][col]);
      m[r] = m[r].map((v, j) => qsub(v, qmul(f, m[col][j])));
      steps.push(`Q${r + 1} → Q${r + 1} − ${qpar(f)}·Q${col + 1}`);
    }
  }
  let value = q(sign);
  for (let i = 0; i < n; i++) value = qmul(value, m[i][i]);
  steps.push(`Uchburchak matritsa: det = ${sign < 0 ? "−" : ""}${m.map((r, i) => qpar(r[i])).join("·")} = ${qstr(value)}`);
  return { value, steps, matrix: m };
}

/* Pog'onali (keltirilgan) ko'rinish */
export function rref(A) {
  const m = clone(A), rows = m.length, cols = m[0].length, pivots = [];
  let r = 0;
  for (let c = 0; c < cols && r < rows; c++) {
    let p = r;
    while (p < rows && qzero(m[p][c])) p++;
    if (p === rows) continue;
    [m[p], m[r]] = [m[r], m[p]];
    const pv = m[r][c];
    m[r] = m[r].map(v => qdiv(v, pv));
    for (let i = 0; i < rows; i++) {
      if (i === r || qzero(m[i][c])) continue;
      const f = m[i][c];
      m[i] = m[i].map((v, j) => qsub(v, qmul(f, m[r][j])));
    }
    pivots.push(c);
    r++;
  }
  return { matrix: m, pivots };
}

export const rank = A => rref(A).pivots.length;

export function inverse(A) {
  const n = A.length;
  if (n !== A[0].length) throw fail("Teskari matritsa faqat kvadrat matritsa uchun mavjud");
  if (qzero(det(A).value)) throw fail("Determinant 0 — teskari matritsa mavjud emas");
  const I = identity(n);
  const { matrix } = rref(A.map((row, i) => [...row, ...I[i]]));
  return matrix.map(row => row.slice(n));
}

export function multiply(A, B) {
  if (A[0].length !== B.length) throw fail(`Ko'paytirib bo'lmaydi: A ${size(A)}, B ${size(B)} — A ustunlari soni B satrlari soniga teng bo'lishi kerak`);
  return A.map(row => B[0].map((_, j) => row.reduce((s, v, k) => qadd(s, qmul(v, B[k][j])), q(0))));
}
export function addM(A, B, sign = 1) {
  if (A.length !== B.length || A[0].length !== B[0].length) throw fail(`O'lchamlar teng emas: ${size(A)} va ${size(B)}`);
  return A.map((row, i) => row.map((v, j) => (sign > 0 ? qadd : qsub)(v, B[i][j])));
}
export const transpose = A => A[0].map((_, j) => A.map(row => row[j]));
export function power(A, k) {
  if (A.length !== A[0].length) throw fail("Darajaga faqat kvadrat matritsa ko'tariladi");
  if (!Number.isInteger(k) || Math.abs(k) > 50) throw fail("Daraja −50 dan 50 gacha butun son bo'lsin");
  let base = k < 0 ? inverse(A) : A, out = identity(A.length);
  for (let i = 0; i < Math.abs(k); i++) out = multiply(out, base);
  return out;
}

/* Chiziqli tenglamalar sistemasi: A·x = b */
export function solveSystem(A, b, names = ["x", "y", "z", "t", "u"]) {
  const n = A[0].length;
  const { matrix, pivots } = rref(A.map((row, i) => [...row, b[i]]));
  if (pivots.includes(n)) return { kind: "none" };
  if (pivots.length === n) return { kind: "unique", values: pivots.map((_, i) => matrix[i][n]) };
  const free = [...Array(n).keys()].filter(j => !pivots.includes(j));
  const general = pivots.map((c, i) => {
    let text = qzero(matrix[i][n]) ? "" : qstr(matrix[i][n]);
    for (const f of free) {
      const coef = qneg(matrix[i][f]);
      if (qzero(coef)) continue;
      const abs = qabs(coef), one = abs.n === 1n && abs.d === 1n;
      const term = `${one ? "" : qpar(abs)}${names[f]}`;
      text += text ? (coef.n < 0n ? ` − ${term}` : ` + ${term}`) : (coef.n < 0n ? `−${term}` : term);
    }
    return `${names[c]} = ${text || "0"}`;
  });
  return { kind: "infinite", general, free: free.map(f => names[f]) };
}

/* ================= Sonlar nazariyasi ================= */
const SMALL_PRIMES = [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n];
const modpow = (b, e, m) => { let r = 1n; b %= m; while (e > 0n) { if (e & 1n) r = r * b % m; b = b * b % m; e >>= 1n; } return r; };
export const gcd = (a, b) => M.bGcd(babs(a), babs(b));

export function isPrime(n) {
  n = BigInt(n);
  if (n < 2n) return false;
  for (const p of SMALL_PRIMES) { if (n === p) return true; if (n % p === 0n) return false; }
  let d = n - 1n, s = 0;
  while (d % 2n === 0n) { d /= 2n; s++; }
  for (const a of SMALL_PRIMES) {
    let x = modpow(a, d, n);
    if (x === 1n || x === n - 1n) continue;
    let composite = true;
    for (let i = 1; i < s; i++) { x = x * x % n; if (x === n - 1n) { composite = false; break; } }
    if (composite) return false;
  }
  return true; // 3,3·10²⁴ gacha aniq, undan kattasida ehtimoli juda yuqori
}

function pollard(n, deadline) {
  if (n % 2n === 0n) return 2n;
  for (let c = 1n; c < 50n; c++) {
    let x = 2n, y = 2n, d = 1n, product = 1n, steps = 0;
    const f = v => (v * v + c) % n;
    while (d === 1n) {
      x = f(x); y = f(f(y));
      product = product * babs(x - y) % n;
      if (++steps % 64 === 0) {
        d = gcd(product, n);
        if (Date.now() > deadline) return null;
      }
      if (product === 0n) { d = n; break; }
    }
    if (d !== n && d !== 1n) return d;
    // takrorlanish — bitta-bitta tekshiramiz
    x = 2n; y = 2n; d = 1n;
    for (let i = 0; i < 200000 && d === 1n; i++) { x = f(x); y = f(f(y)); d = gcd(x - y, n); }
    if (d !== n && d !== 1n) return d;
  }
  return null;
}

/* Tub ko'paytuvchilarga ajratish: { factors: [[p, e]], complete } */
export function factorize(n, ms = 2500) {
  n = babs(BigInt(n));
  const map = new Map();
  const put = p => map.set(p, (map.get(p) || 0) + 1);
  let complete = true;
  for (let p = 2n; p < 10000n; p += p === 2n ? 1n : 2n) {
    if (p * p > n) break;
    while (n % p === 0n) { put(p); n /= p; }
  }
  const deadline = Date.now() + ms;
  const stack = n > 1n ? [n] : [];
  const leftovers = [];
  while (stack.length) {
    const m = stack.pop();
    if (m === 1n) continue;
    if (isPrime(m)) { put(m); continue; }
    const d = pollard(m, deadline);
    if (!d) { complete = false; leftovers.push(m); continue; }
    stack.push(d, m / d);
  }
  const factors = [...map.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1));
  return { factors, complete, leftovers };
}

export function divisorStats(factors) {
  let count = 1n, sum = 1n;
  for (const [p, e] of factors) {
    count *= BigInt(e + 1);
    sum *= (p ** BigInt(e + 1) - 1n) / (p - 1n);
  }
  let list = null;
  if (count <= 400n) {
    list = [1n];
    for (const [p, e] of factors) {
      const next = [];
      for (const d of list) { let m = 1n; for (let i = 0; i <= e; i++) { next.push(d * m); m *= p; } }
      list = next;
    }
    list.sort((a, b) => (a < b ? -1 : 1));
  }
  return { count, sum, list };
}

/* Yevklid algoritmi qadamlari */
export function euclidSteps(a, b) {
  a = babs(a); b = babs(b);
  const steps = [];
  while (b !== 0n && steps.length < 200) {
    steps.push(`${M.groupInt(a)} = ${M.groupInt(a / b)} · ${M.groupInt(b)} + ${M.groupInt(a % b)}`);
    [a, b] = [b, a % b];
  }
  return { gcd: a, steps };
}

export function factorialBig(n) {
  if (n < 0 || n > 3000) throw fail("n 0 dan 3000 gacha bo'lsin");
  let r = 1n;
  for (let i = 2n; i <= BigInt(n); i++) r *= i;
  return r;
}
export function nPr(n, k) {
  if (k < 0 || k > n) return 0n;
  let r = 1n;
  for (let i = 0; i < k; i++) r *= BigInt(n - i);
  return r;
}
export function nCr(n, k) {
  if (k < 0 || k > n) return 0n;
  k = Math.min(k, n - k);
  let r = 1n;
  for (let i = 1; i <= k; i++) r = r * BigInt(n - k + i) / BigInt(i);
  return r;
}

const DIGITS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
export function parseBase(text, base) {
  const s = String(text).trim().toUpperCase().replace(/[\s_]/g, "");
  const m = s.match(/^([+-]?)(.+)$/);
  if (!m || !m[2]) return null;
  let v = 0n;
  for (const ch of m[2]) {
    const d = DIGITS.indexOf(ch);
    if (d < 0 || d >= base) return null;
    v = v * BigInt(base) + BigInt(d);
  }
  return m[1] === "-" ? -v : v;
}
export function toBase(n, base) {
  if (n === 0n) return "0";
  const neg = n < 0n;
  let v = babs(n), out = "";
  const B = BigInt(base);
  while (v > 0n) { out = DIGITS[Number(v % B)] + out; v /= B; }
  return (neg ? "−" : "") + out;
}

/* ================= Statistika ================= */
/* Sonlar bo'shliq, yangi qator yoki ";" bilan ajratiladi; "2,5" — o'nli kasr. "1,2,3" (bir nechta vergul) — ro'yxat. */
export function parseNumbers(text) {
  const tokens = String(text).split(/[\s;]+/).filter(Boolean)
    .flatMap(t => ((t.match(/,/g) || []).length > 1 || /,$/.test(t) ? t.split(",").filter(Boolean) : [t]));
  const values = [];
  for (const t of tokens) {
    const v = Number(t.replace(/−/g, "-").replace(",", "."));
    if (!Number.isFinite(v)) return { error: t, values };
    values.push(v);
  }
  return { values };
}

/* Kvantil — chiziqli interpolyatsiya (Excel QUARTILE.INC bilan bir xil) */
const quantile = (sorted, p) => {
  const h = (sorted.length - 1) * p, lo = Math.floor(h);
  return sorted[lo] + (h - lo) * ((sorted[lo + 1] ?? sorted[lo]) - sorted[lo]);
};

export function statistics(xs) {
  const n = xs.length;
  if (!n) return null;
  const sorted = [...xs].sort((a, b) => a - b);
  const sum = xs.reduce((s, x) => s + x, 0);
  const mean = sum / n;
  const ss = xs.reduce((s, x) => s + (x - mean) ** 2, 0);
  const freq = new Map();
  for (const x of xs) freq.set(x, (freq.get(x) || 0) + 1);
  const top = Math.max(...freq.values());
  const modes = top > 1 ? [...freq].filter(([, c]) => c === top).map(([x]) => x).sort((a, b) => a - b) : [];
  const q1 = quantile(sorted, 0.25), q3 = quantile(sorted, 0.75);
  const popVar = ss / n, sampleVar = n > 1 ? ss / (n - 1) : null;
  const geo = sorted[0] > 0 ? Math.exp(xs.reduce((s, x) => s + Math.log(x), 0) / n) : null;
  return {
    n, sum, mean, sorted, min: sorted[0], max: sorted[n - 1], range: sorted[n - 1] - sorted[0],
    median: quantile(sorted, 0.5), q1, q3, iqr: q3 - q1, modes, modeCount: top,
    popVar, sampleVar, popSd: Math.sqrt(popVar), sampleSd: sampleVar === null ? null : Math.sqrt(sampleVar),
    cv: mean !== 0 && sampleVar !== null ? Math.sqrt(sampleVar) / Math.abs(mean) * 100 : null,
    geo, freq: [...freq].sort((a, b) => a[0] - b[0])
  };
}
