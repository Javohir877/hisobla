/* Tengsizliklar: chiziqli va kvadrat (aniq), ixtiyoriy f(x) ⋚ g(x) (intervallar usuli, sonli).
   Javob — oraliqlar birlashmasi: [{ from, to, fromIn, toIn }], ±Infinity — cheksizlik. */
import { qstr, qnum, qzero, qneg, qdiv, solveQuadratic, polyText } from "./algebra.js";
import { parseFx, evalFx } from "./symbolic.js";
import M from "./math-core.js";

export const OPS = { ">": "&gt;", ">=": "≥", "<": "&lt;", "<=": "≤" };
export const OP_TEXT = { ">": ">", ">=": "≥", "<": "<", "<=": "≤" };
const holds = (sign, op) => (op === ">" ? sign > 0 : op === ">=" ? sign >= 0 : op === "<" ? sign < 0 : sign <= 0);

/* Oraliqlar ro'yxatini matnga: (−∞; 1) ∪ [2; 3] */
export function intervalsText(list, label = p => p.text) {
  if (!list.length) return "∅ (yechim yo'q)";
  return list.map(s => {
    if (s.point) return `{${label(s.from)}}`;
    const l = s.from.v === -Infinity ? "(−∞" : `${s.fromIn ? "[" : "("}${label(s.from)}`;
    const r = s.to.v === Infinity ? "+∞)" : `${label(s.to)}${s.toIn ? "]" : ")"}`;
    return `${l}; ${r}`;
  }).join(" ∪ ");
}

const NEG_INF = { v: -Infinity, text: "−∞" }, POS_INF = { v: Infinity, text: "+∞" };

/* Kritik nuqtalar va ular orasidagi ishoralardan javob yig'ish.
   points: [{ v, text, kind: "zero" | "pole" }] (o'sish tartibida), signAt(x) — oraliq ichidagi ishora (NaN — aniqlanmagan) */
function assemble(points, signAt, op) {
  const bounds = [NEG_INF, ...points, POS_INF];
  const segments = [];
  const signs = [];
  for (let i = 0; i < bounds.length - 1; i++) {
    const a = bounds[i].v, b = bounds[i + 1].v;
    const mid = a === -Infinity ? (b === Infinity ? 0 : b - 1 - Math.abs(b)) : b === Infinity ? a + 1 + Math.abs(a) : (a + b) / 2;
    const s = signAt(mid);
    signs.push(Number.isNaN(s) ? NaN : s);
    if (!Number.isNaN(s) && holds(s, op)) segments.push({ from: bounds[i], to: bounds[i + 1], fromIn: false, toIn: false });
  }
  const strictEq = op === ">=" || op === "<=";
  // Nol nuqtalarni qo'shamiz (≥, ≤) va qo'shni oraliqlarni birlashtiramiz
  const out = [];
  const include = p => strictEq && p.kind === "zero";
  for (const seg of segments) {
    const last = out[out.length - 1];
    if (last && last.to === seg.from && include(seg.from)) { last.to = seg.to; last.toIn = false; continue; }
    out.push({ ...seg });
  }
  for (const s of out) {
    if (s.from.v !== -Infinity && include(s.from)) s.fromIn = true;
    if (s.to.v !== Infinity && include(s.to)) s.toIn = true;
  }
  // Alohida nuqtalar: masalan (x−2)² ≤ 0 → {2}
  if (strictEq) {
    for (const p of points) {
      if (p.kind !== "zero") continue;
      const covered = out.some(s => (s.from.v < p.v && p.v < s.to.v) || (s.from === p && s.fromIn) || (s.to === p && s.toIn));
      if (!covered) out.push({ from: p, to: p, point: true });
    }
    out.sort((a, b) => a.from.v - b.from.v);
  }
  return { intervals: out, signs, bounds };
}

/* ax + b ⋚ 0 */
export function solveLinearIneq(a, b, op) {
  const steps = [];
  if (qzero(a)) {
    const s = Math.sign(qnum(b));
    const all = holds(s, op);
    steps.push(`${qstr(b)} ${OP_TEXT[op]} 0 — ${all ? "har doim to'g'ri" : "hech qachon to'g'ri emas"}`);
    return { intervals: all ? [{ from: NEG_INF, to: POS_INF }] : [], steps, points: [] };
  }
  const x = qdiv(qneg(b), a);
  const flip = a.n < 0n;
  const newOp = flip ? { ">": "<", ">=": "<=", "<": ">", "<=": ">=" }[op] : op;
  steps.push(`${polyText([a, b])} ${OP_TEXT[op]} 0`,
    `${polyText([a, { n: 0n, d: 1n }])} ${OP_TEXT[op]} ${qstr(qneg(b))}`,
    flip ? `Manfiy songa (${qstr(a)}) bo'lamiz — tengsizlik belgisi teskarisiga o'zgaradi` : `${qstr(a)} ga bo'lamiz`,
    `x ${OP_TEXT[newOp]} ${qstr(x)}`);
  const p = { v: qnum(x), text: qstr(x), kind: "zero" };
  const res = assemble([p], t => Math.sign(qnum(a) * t + qnum(b)), op);
  return { ...res, steps, points: [p] };
}

/* ax² + bx + c ⋚ 0 — ildizlar aniq (√ bilan) */
export function solveQuadraticIneq(a, b, c, op) {
  if (qzero(a)) return solveLinearIneq(b, c, op);
  const eq = solveQuadratic(a, b, c);
  const steps = [`${polyText([a, b, c])} = 0 tenglamani yechamiz:`, ...eq.steps.slice(0, 2).map(s => `   ${s}`)];
  const points = eq.complex ? [] : eq.roots.map(r => ({ v: r.approx, text: r.text, kind: "zero" }));
  const A = qnum(a), B = qnum(b), C = qnum(c);
  steps.push(A > 0 ? "a > 0 — parabola shoxlari yuqoriga qaragan" : "a < 0 — parabola shoxlari pastga qaragan");
  if (eq.complex) steps.push(`Ildiz yo'q — ifoda doim ${A > 0 ? "musbat" : "manfiy"}`);
  else steps.push(`Ildizlar: ${points.map(p => p.text).join(" va ")} — son o'qini oraliqlarga bo'lamiz`);
  const res = assemble(points, t => Math.sign(A * t * t + B * t + C), op);
  return { ...res, steps, points };
}

/* ---------- Ixtiyoriy f(x) ⋚ g(x): intervallar usuli ---------- */
/* Sonni chiroyli ko'rinishga: 1,5 → 3/2, 1,41421356… → √2 */
export function niceText(x) {
  if (Math.abs(x) < 1e-10) return "0";
  for (let d = 1; d <= 24; d++) {
    const n = Math.round(x * d);
    if (Math.abs(n / d - x) < 1e-9 * Math.max(1, Math.abs(x))) return n % d === 0 ? `${n / d}`.replace("-", "−") : `${n < 0 ? "−" : ""}${Math.abs(n)}/${d}`;
  }
  const sq = x * x;
  for (let d = 1; d <= 6; d++) {
    const m = Math.round(sq * d * d);
    if (m < 2000 && Math.abs(m / (d * d) - sq) < 1e-8 * Math.max(1, sq) && !Number.isInteger(Math.sqrt(m))) return `${x < 0 ? "−" : ""}√${m}${d > 1 ? `/${d}` : ""}`;
  }
  return `≈${M.formatFloat(Number(x.toPrecision(10)), 6)}`;
}

export function solveGeneralIneq(left, right, op) {
  const lt = parseFx(left), rt = parseFx(right || "0");
  const h = x => evalFx(lt, x) - evalFx(rt, x);
  // Notekis to'r: x = sinh(t) — nolga yaqin zich, ±1500 gacha yetadi
  const N = 24000, T = 8;
  const xs = Array.from({ length: N + 1 }, (_, i) => Math.sinh(-T + (2 * T * i) / N));
  const ys = xs.map(h);
  const raw = [];
  const scale = ys.reduce((m, y) => (Number.isFinite(y) ? Math.max(m, Math.abs(y)) : m), 1);
  const refineSign = (lo, hi) => {
    let ylo = h(lo);
    for (let k = 0; k < 100; k++) {
      const mid = (lo + hi) / 2, ym = h(mid);
      if (ym === 0) return mid;
      if (!Number.isFinite(ym)) { // aniqlanish sohasi chegarasi
        if (Number.isFinite(ylo)) hi = mid; else lo = mid;
        continue;
      }
      if (Number.isFinite(ylo) && Math.sign(ym) === Math.sign(ylo)) { lo = mid; ylo = ym; } else hi = mid;
    }
    return (lo + hi) / 2;
  };
  for (let i = 0; i < N; i++) {
    const y0 = ys[i], y1 = ys[i + 1];
    const f0 = Number.isFinite(y0), f1 = Number.isFinite(y1);
    if (y0 === 0) raw.push(xs[i]);
    else if (f0 && f1 && y0 * y1 < 0) raw.push(refineSign(xs[i], xs[i + 1]));
    else if (f0 !== f1) raw.push(refineSign(xs[i], xs[i + 1]));
    // Urinma ildiz: |h| mahalliy minimumi nolga juda yaqin, ishora o'zgarmaydi — (x−2)²
    if (i > 0 && f0 && Number.isFinite(ys[i - 1]) && f1 && Math.abs(y0) < Math.abs(ys[i - 1]) && Math.abs(y0) <= Math.abs(y1) && y0 !== 0 && Math.sign(ys[i - 1]) === Math.sign(y1)) {
      let lo = xs[i - 1], hi = xs[i + 1];
      for (let k = 0; k < 120; k++) {
        const m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3;
        if (Math.abs(h(m1)) < Math.abs(h(m2))) hi = m2; else lo = m1;
      }
      const x = (lo + hi) / 2;
      if (Math.abs(h(x)) < 1e-10 * scale) raw.push(x);
    }
  }
  raw.sort((a, b) => a - b);
  const points = [];
  for (const x of raw) {
    // Butun yoki oddiy kasrga juda yaqin bo'lsa — aniq qiymatga tortamiz
    // Oddiy kasrga juda yaqin bo'lsa — aniq qiymatga tortamiz (aniqlanish chegarasi uchun muhim: √x da x = 0)
    let snapped = x;
    for (let d = 1; d <= 24; d++) {
      const r = Math.round(x * d) / d;
      if (Math.abs(r - x) < 1e-7 * Math.max(1, Math.abs(x))) { snapped = r; break; }
    }
    const t = niceText(snapped);
    const last = points[points.length - 1];
    if (last && Math.abs(last.v - snapped) < 1e-7 * Math.max(1, Math.abs(snapped))) continue;
    const y = h(snapped);
    const yl = h(snapped - 1e-7 * Math.max(1, Math.abs(snapped))), yr = h(snapped + 1e-7 * Math.max(1, Math.abs(snapped)));
    const kind = Number.isFinite(y) && Math.abs(y) < 1e-6 * Math.max(1, Math.abs(yl), Math.abs(yr))
      ? "zero"
      : Number.isFinite(yl) && Number.isFinite(yr) ? "pole" : "edge";
    points.push({ v: snapped, text: t, kind });
  }
  const signAt = x => { const y = h(x); return Number.isFinite(y) ? Math.sign(y) : NaN; };
  const res = assemble(points, signAt, op);
  // Aniqlanish sohasi chegarasidagi nuqta (masalan √x ≥ 0 da x = 0) qiymati bo'lsa — kiritamiz
  for (const s of res.intervals) {
    if (s.point) continue;
    if (s.from.kind === "edge" && Number.isFinite(h(s.from.v)) && holds(Math.sign(h(s.from.v)), op)) s.fromIn = true;
    if (s.to.kind === "edge" && Number.isFinite(h(s.to.v)) && holds(Math.sign(h(s.to.v)), op)) s.toIn = true;
  }
  const approximate = points.some(p => p.text.startsWith("≈"));
  return { ...res, points, approximate, limited: points.length > 40 };
}
