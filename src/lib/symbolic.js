/* f(x) ifodalari: tahlil, simvolik hosila, soddalashtirish, son qiymati, aniq integral (taqribiy).
   Daraxt tugunlari: {t:"num",v} {t:"x"} {t:"const",name} {t:"neg",a} {t:"fn",name,a}
   {t:"add"|"sub"|"mul"|"div"|"pow", a, b}. Burchaklar radianda. */
import M from "./math-core.js";

const fail = message => { const e = new Error(message); e.isMath = true; return e; };

/* ---------- Tugunlar ---------- */
const num = v => ({ t: "num", v });
const X = { t: "x" };
const E = { t: "const", name: "e" };
const bin = (t, a, b) => ({ t, a, b });
const fn = (name, a) => ({ t: "fn", name, a });
const isNum = (n, v) => n.t === "num" && (v === undefined || n.v === v);
const hasX = n => n.t === "x" || (n.a && hasX(n.a)) || (n.b && hasX(n.b));

const FUNCS = {
  sin: "sin", cos: "cos", tg: "tan", tan: "tan", ctg: "cot", cot: "cot",
  arcsin: "asin", asin: "asin", arccos: "acos", acos: "acos", arctg: "atan", arctan: "atan", atan: "atan",
  ln: "ln", lg: "log", log: "log", sqrt: "sqrt", exp: "exp", abs: "abs"
};
const FUNC_NAMES = Object.keys(FUNCS).sort((a, b) => b.length - a.length);

/* ---------- Tokenlash ---------- */
function tokenize(src) {
  const s = String(src).replace(/\s+/g, "").replace(/[−–]/g, "-").replace(/[×·∙]/g, "*").replace(/[÷:]/g, "/").replace(/π/g, "pi").toLowerCase();
  if (!s) throw fail("Funksiyani kiriting, masalan: x^2·sin(x)");
  const out = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    const supers = { "²": 2, "³": 3 };
    if (/[0-9.,]/.test(ch)) {
      let j = i;
      while (j < s.length && /[0-9.,]/.test(s[j])) j++;
      const text = s.slice(i, j).replace(",", ".");
      if (!/^\d*\.?\d+$|^\d+\.$/.test(text)) throw fail(`Noto'g'ri son: ${s.slice(i, j)}`);
      out.push({ k: "num", v: Number(text) });
      i = j;
    } else if (ch in supers) {
      out.push({ k: "op", v: "^" }, { k: "num", v: supers[ch] }); i++;
    } else if (ch === "√") {
      out.push({ k: "fn", v: "sqrt" }); i++;
    } else if ("+-*/^()".includes(ch)) {
      out.push({ k: ch === "(" || ch === ")" ? ch : "op", v: ch }); i++;
    } else if (/[a-z]/.test(ch)) {
      const name = FUNC_NAMES.find(f => s.startsWith(f, i));
      if (name) { out.push({ k: "fn", v: FUNCS[name] }); i += name.length; }
      else if (s.startsWith("pi", i)) { out.push({ k: "const", v: "pi" }); i += 2; }
      else if (ch === "e") { out.push({ k: "const", v: "e" }); i++; }
      else if (ch === "x") { out.push({ k: "x" }); i++; }
      else throw fail(`Noma'lum belgi: "${s.slice(i).match(/^[a-z]+/)[0]}". O'zgaruvchi faqat x.`);
    } else throw fail(`Noma'lum belgi: "${ch}"`);
  }
  // Yashirin ko'paytirish: 2x, 3(x+1), x sin(x), )( ...
  const withMul = [];
  const ends = t => t.k === "num" || t.k === "x" || t.k === "const" || t.k === ")";
  const starts = t => t.k === "num" || t.k === "x" || t.k === "const" || t.k === "(" || t.k === "fn";
  out.forEach((t, idx) => {
    if (idx && ends(out[idx - 1]) && starts(t) && !(out[idx - 1].k === "num" && t.k === "num")) withMul.push({ k: "op", v: "*", implicit: true });
    withMul.push(t);
  });
  return withMul;
}

/* ---------- Tahlil (rekursiv tushish) ---------- */
export function parseFx(src) {
  const tokens = tokenize(src);
  let pos = 0;
  const peek = () => tokens[pos];
  const isOp = v => peek()?.k === "op" && peek().v === v;

  function expr() {
    let node = term();
    while (isOp("+") || isOp("-")) {
      const op = tokens[pos++].v;
      node = bin(op === "+" ? "add" : "sub", node, term());
    }
    return node;
  }
  function term() {
    let node = unary();
    while (isOp("*") || isOp("/")) {
      const op = tokens[pos++].v;
      node = bin(op === "*" ? "mul" : "div", node, unary());
    }
    return node;
  }
  function unary() {
    if (isOp("-")) { pos++; return { t: "neg", a: unary() }; }
    if (isOp("+")) { pos++; return unary(); }
    return power();
  }
  function power() {
    const base = primary();
    if (isOp("^")) { pos++; return bin("pow", base, unary()); }
    return base;
  }
  function primary() {
    const t = tokens[pos++];
    if (!t) throw fail("Ifoda tugallanmagan");
    if (t.k === "num") return num(t.v);
    if (t.k === "x") return X;
    if (t.k === "const") return t.v === "e" ? E : { t: "const", name: "pi" };
    if (t.k === "(") {
      const inner = expr();
      if (peek()?.k !== ")") throw fail("Qavs yopilmagan");
      pos++;
      return inner;
    }
    if (t.k === "fn") {
      // sin^2(x) → (sin x)^2
      let exponent = null;
      if (isOp("^")) { pos++; exponent = primary(); if (peek()?.implicit) pos++; }
      const arg = peek()?.k === "(" ? primary() : power();
      const node = fn(t.v, arg);
      return exponent ? bin("pow", node, exponent) : node;
    }
    throw fail(t.k === ")" ? "Ortiqcha yopuvchi qavs" : `Kutilmagan belgi: ${t.v}`);
  }

  const tree = expr();
  if (pos < tokens.length) throw fail(tokens[pos].k === ")" ? "Ortiqcha yopuvchi qavs" : "Ifodada xato bor");
  return tree;
}

/* ---------- Son qiymati ---------- */
const FN_EVAL = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, cot: x => 1 / Math.tan(x),
  asin: Math.asin, acos: Math.acos, atan: Math.atan,
  ln: Math.log, log: Math.log10, sqrt: Math.sqrt, exp: Math.exp, abs: Math.abs
};
export function evalFx(n, x) {
  switch (n.t) {
    case "num": return n.v;
    case "x": return x;
    case "const": return n.name === "e" ? Math.E : Math.PI;
    case "neg": return -evalFx(n.a, x);
    case "fn": return FN_EVAL[n.name](evalFx(n.a, x));
    case "add": return evalFx(n.a, x) + evalFx(n.b, x);
    case "sub": return evalFx(n.a, x) - evalFx(n.b, x);
    case "mul": return evalFx(n.a, x) * evalFx(n.b, x);
    case "div": return evalFx(n.a, x) / evalFx(n.b, x);
    case "pow": {
      const b = evalFx(n.a, x), e = evalFx(n.b, x);
      // manfiy sonning toq maxrajli kasr darajasi: (−8)^(1/3) = −2
      if (b < 0 && !Number.isInteger(e)) {
        const k = Math.round(1 / e);
        if (Math.abs(1 / e - k) < 1e-9 && k % 2) return -Math.pow(-b, e);
      }
      return Math.pow(b, e);
    }
    default: return NaN;
  }
}

/* ---------- Soddalashtirish ---------- */
const same = (a, b) => toText(a) === toText(b);
const niceNum = v => Number.isFinite(v) && Math.abs(v) < 1e15 && Number(v.toPrecision(12)) === v;

export function simplify(n) {
  if (n.t === "num" || n.t === "x" || n.t === "const") return n;
  if (n.t === "neg") {
    const a = simplify(n.a);
    if (a.t === "num") return num(-a.v);
    if (a.t === "neg") return a.a;
    return { t: "neg", a };
  }
  if (n.t === "fn") {
    const a = simplify(n.a);
    if (n.name === "ln" && same(a, E)) return num(1);
    if (n.name === "ln" && isNum(a, 1)) return num(0);
    if (n.name === "exp" && isNum(a, 0)) return num(1);
    return fn(n.name, a);
  }
  const a = simplify(n.a), b = simplify(n.b);
  const both = a.t === "num" && b.t === "num";
  switch (n.t) {
    case "add":
      if (both && niceNum(a.v + b.v)) return num(Number((a.v + b.v).toPrecision(12)));
      if (isNum(a, 0)) return b;
      if (isNum(b, 0)) return a;
      if (b.t === "neg") return simplify(bin("sub", a, b.a));
      if (b.t === "num" && b.v < 0) return bin("sub", a, num(-b.v));
      if (a.t === "neg") return simplify(bin("sub", b, a.a));
      if (same(a, b)) return simplify(bin("mul", num(2), a));
      return bin("add", a, b);
    case "sub":
      if (both && niceNum(a.v - b.v)) return num(Number((a.v - b.v).toPrecision(12)));
      if (isNum(b, 0)) return a;
      if (isNum(a, 0)) return simplify({ t: "neg", a: b });
      if (b.t === "neg") return simplify(bin("add", a, b.a));
      if (b.t === "num" && b.v < 0) return bin("add", a, num(-b.v));
      if (same(a, b)) return num(0);
      return bin("sub", a, b);
    case "mul": {
      if (both && niceNum(a.v * b.v)) return num(Number((a.v * b.v).toPrecision(12)));
      if (isNum(a, 0) || isNum(b, 0)) return num(0);
      if (isNum(a, 1)) return b;
      if (isNum(b, 1)) return a;
      if (isNum(a, -1)) return simplify({ t: "neg", a: b });
      if (isNum(b, -1)) return simplify({ t: "neg", a });
      if (a.t === "neg") return simplify({ t: "neg", a: bin("mul", a.a, b) });
      if (b.t === "neg") return simplify({ t: "neg", a: bin("mul", a, b.a) });
      if (b.t === "num" && a.t !== "num") return simplify(bin("mul", b, a));
      if (a.t === "num" && a.v < 0) return simplify({ t: "neg", a: bin("mul", num(-a.v), b) });
      // x ko'paytuvchini oldinga: cos(x²)·x → x·cos(x²)
      const xish = u => u.t === "x" || (u.t === "pow" && u.a.t === "x" && u.b.t === "num");
      if (xish(b) && !xish(a) && a.t !== "num" && a.t !== "mul") return simplify(bin("mul", b, a));
      if (a.t === "num" && b.t === "mul" && b.a.t === "num") return simplify(bin("mul", num(a.v * b.a.v), b.b));
      if (a.t === "num" && b.t === "div" && b.a.t === "num") return simplify(bin("div", num(a.v * b.a.v), b.b));
      if (b.t === "mul" && b.a.t === "num" && a.t !== "num") return simplify(bin("mul", b.a, bin("mul", a, b.b)));
      if (a.t === "mul" && a.a.t === "num") return simplify(bin("mul", a.a, bin("mul", a.b, b)));
      // u·u = u², uⁿ·u = uⁿ⁺¹, uᵃ·uᵇ = uᵃ⁺ᵇ
      const [ba, ea] = a.t === "pow" ? [a.a, a.b] : [a, num(1)];
      const [bb, eb] = b.t === "pow" ? [b.a, b.b] : [b, num(1)];
      if (same(ba, bb) && ba.t !== "num") return simplify(bin("pow", ba, bin("add", ea, eb)));
      if (b.t === "div" && isNum(b.a, 1)) return simplify(bin("div", a, b.b));
      return bin("mul", a, b);
    }
    case "div":
      if (isNum(b, 0)) return bin("div", a, b);
      if (both && niceNum(a.v / b.v)) return num(Number((a.v / b.v).toPrecision(12)));
      if (isNum(a, 0)) return num(0);
      if (isNum(b, 1)) return a;
      if (same(a, b)) return num(1);
      if (a.t === "neg") return simplify({ t: "neg", a: bin("div", a.a, b) });
      if (b.t === "neg") return simplify({ t: "neg", a: bin("div", a, b.a) });
      if (a.t === "mul" && a.a.t === "num" && b.t === "num") return simplify(bin("mul", num(a.a.v / b.v), a.b));
      if (a.t === "div") return simplify(bin("div", a.a, bin("mul", a.b, b)));
      return bin("div", a, b);
    case "pow":
      if (both && niceNum(a.v ** b.v)) return num(a.v ** b.v);
      if (isNum(b, 0)) return num(1);
      if (isNum(b, 1)) return a;
      if (isNum(a, 1)) return num(1);
      if (a.t === "pow" && a.b.t === "num" && b.t === "num") return simplify(bin("pow", a.a, num(a.b.v * b.v)));
      if (same(a, E)) return fn("exp", b);
      return bin("pow", a, b);
    default:
      return n;
  }
}

/* ---------- Hosila ---------- */
export function derive(n) {
  const d = derive;
  switch (n.t) {
    case "num": case "const": return num(0);
    case "x": return num(1);
    case "neg": return { t: "neg", a: d(n.a) };
    case "add": return bin("add", d(n.a), d(n.b));
    case "sub": return bin("sub", d(n.a), d(n.b));
    case "mul":
      if (!hasX(n.a)) return bin("mul", n.a, d(n.b));
      if (!hasX(n.b)) return bin("mul", n.b, d(n.a));
      return bin("add", bin("mul", d(n.a), n.b), bin("mul", n.a, d(n.b)));
    case "div":
      if (!hasX(n.b)) return bin("div", d(n.a), n.b);
      if (!hasX(n.a)) return { t: "neg", a: bin("div", bin("mul", n.a, d(n.b)), bin("pow", n.b, num(2))) };
      return bin("div", bin("sub", bin("mul", d(n.a), n.b), bin("mul", n.a, d(n.b))), bin("pow", n.b, num(2)));
    case "pow": {
      const u = n.a, v = n.b;
      if (!hasX(v)) return bin("mul", bin("mul", v, bin("pow", u, bin("sub", v, num(1)))), d(u));
      if (!hasX(u)) return bin("mul", bin("mul", n, fn("ln", u)), d(v));
      return bin("mul", n, bin("add", bin("mul", d(v), fn("ln", u)), bin("div", bin("mul", v, d(u)), u)));
    }
    case "fn": {
      const u = n.a, du = d(u);
      const chain = outer => bin("mul", outer, du);
      switch (n.name) {
        case "sin": return chain(fn("cos", u));
        case "cos": return chain({ t: "neg", a: fn("sin", u) });
        case "tan": return chain(bin("div", num(1), bin("pow", fn("cos", u), num(2))));
        case "cot": return chain({ t: "neg", a: bin("div", num(1), bin("pow", fn("sin", u), num(2))) });
        case "asin": return chain(bin("div", num(1), fn("sqrt", bin("sub", num(1), bin("pow", u, num(2))))));
        case "acos": return chain({ t: "neg", a: bin("div", num(1), fn("sqrt", bin("sub", num(1), bin("pow", u, num(2))))) });
        case "atan": return chain(bin("div", num(1), bin("add", num(1), bin("pow", u, num(2)))));
        case "ln": return bin("div", du, u);
        case "log": return bin("div", du, bin("mul", u, fn("ln", num(10))));
        case "sqrt": return bin("div", du, bin("mul", num(2), fn("sqrt", u)));
        case "exp": return chain(fn("exp", u));
        case "abs": return chain(bin("div", u, fn("abs", u)));
        default: throw fail("Bu funksiyaning hosilasi qo'llab-quvvatlanmaydi");
      }
    }
    default: throw fail("Noma'lum ifoda");
  }
}

export const derivative = tree => simplify(derive(simplify(tree)));

/* ---------- Matn ko'rinishi ---------- */
const PREC = { add: 1, sub: 1, neg: 2, mul: 3, div: 3, pow: 4, fn: 5, num: 6, x: 6, const: 6 };
const SUPD = { 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹", "-": "⁻" };
const FN_LABEL = { tan: "tg", cot: "ctg", asin: "arcsin", acos: "arccos", atan: "arctg", log: "lg" };
const numText = v => M.formatFloat(v, 6).replace(/-/g, "−");
const prec = n => (n.t === "num" && n.v < 0 ? 2 : PREC[n.t]);

function wrap(n, min) {
  const s = toText(n);
  return prec(n) < min ? `(${s})` : s;
}
const atomic = n => n.t === "x" || n.t === "const" || (n.t === "num" && n.v >= 0);

export function toText(n) {
  switch (n.t) {
    case "num": return numText(n.v);
    case "x": return "x";
    case "const": return n.name === "pi" ? "π" : "e";
    case "neg": return `−${wrap(n.a, 3)}`;
    case "fn": {
      if (n.name === "sqrt") return atomic(n.a) ? `√${toText(n.a)}` : `√(${toText(n.a)})`;
      if (n.name === "exp") return n.a.t === "x" ? "eˣ" : `e^(${toText(n.a)})`;
      if (n.name === "abs") return `|${toText(n.a)}|`;
      const name = FN_LABEL[n.name] || n.name;
      return `${name}(${toText(n.a)})`;
    }
    case "add": return `${toText(n.a)} + ${wrap(n.b, 1)}`;
    case "sub": return `${toText(n.a)} − ${wrap(n.b, 2)}`;
    case "mul": {
      const left = wrap(n.a, 3), right = wrap(n.b, 3);
      // 2x, 3sin(x), 2(x+1), x·sin(x)
      if (n.a.t === "num" && n.a.v >= 0 && !/^[0-9(]/.test(right) && !/^[−-]/.test(right)) return `${left}${right}`;
      if (n.a.t === "num" && n.a.v >= 0 && right.startsWith("(")) return `${left}${right}`;
      return `${left}·${right}`;
    }
    case "div": return `${wrap(n.a, 3)}/${wrap(n.b, 4)}`;
    case "pow": {
      const intExp = n.b.t === "num" && Number.isInteger(n.b.v) && Math.abs(n.b.v) < 1000;
      const sup = intExp ? String(n.b.v).split("").map(c => SUPD[c]).join("") : "";
      // sin²(x)
      if (intExp && n.b.v > 0 && n.a.t === "fn" && !["sqrt", "abs", "exp"].includes(n.a.name)) return `${FN_LABEL[n.a.name] || n.a.name}${sup}(${toText(n.a.a)})`;
      const base = n.a.t === "fn" && n.a.name !== "abs" ? `(${toText(n.a)})` : wrap(n.a, 5);
      if (intExp) return base + sup;
      return `${base}^${wrap(n.b, 6)}`;
    }
    default: return "?";
  }
}

/* ---------- Aniq integral: adaptiv Simpson ---------- */
export function integrate(f, a, b, tol = 1e-10) {
  if (a === b) return { value: 0, ok: true };
  if (a > b) { const r = integrate(f, b, a, tol); return { ...r, value: -r.value }; }
  let evals = 0, ok = true;
  const F = x => { evals++; const y = f(x); if (!Number.isFinite(y)) ok = false; return y; };
  const simpson = (x0, x2, y0, y1, y2) => (x2 - x0) / 6 * (y0 + 4 * y1 + y2);
  function rec(x0, x2, y0, y1, y2, whole, eps, depth) {
    const x1 = (x0 + x2) / 2;
    const ya = F((x0 + x1) / 2), yb = F((x1 + x2) / 2);
    const left = simpson(x0, x1, y0, ya, y1), right = simpson(x1, x2, y1, yb, y2);
    if (!ok || evals > 400000) return left + right;
    if (depth <= 0 || Math.abs(left + right - whole) <= 15 * eps) return left + right + (left + right - whole) / 15;
    return rec(x0, x1, y0, ya, y1, left, eps / 2, depth - 1) + rec(x1, x2, y1, yb, y2, right, eps / 2, depth - 1);
  }
  // Oraliqni bo'laklarga bo'lamiz — tebranuvchi funksiyalar uchun ishonchliroq
  const parts = 64, h = (b - a) / parts;
  let total = 0;
  for (let i = 0; i < parts && ok; i++) {
    const x0 = a + i * h, x2 = x0 + h, y0 = F(x0), y2 = F(x2), y1 = F((x0 + x2) / 2);
    total += rec(x0, x2, y0, y1, y2, simpson(x0, x2, y0, y1, y2), tol / parts, 40);
  }
  return { value: total, ok: ok && Number.isFinite(total) };
}

/* ---------- Nollar va ekstremumlar (oraliqda) ---------- */
export function findZeros(f, a, b, samples = 800) {
  const zeros = [];
  const h = (b - a) / samples;
  let x0 = a, y0 = f(a);
  const push = x => { if (!zeros.some(z => Math.abs(z - x) < h / 2)) zeros.push(x); };
  if (y0 === 0) push(a);
  for (let i = 1; i <= samples; i++) {
    const x1 = a + i * h, y1 = f(x1);
    if (y1 === 0) push(x1);
    else if (Number.isFinite(y0) && Number.isFinite(y1) && y0 * y1 < 0) {
      let lo = x0, hi = x1, ylo = y0;
      for (let k = 0; k < 80; k++) {
        const mid = (lo + hi) / 2, ym = f(mid);
        if (!Number.isFinite(ym)) break;
        if (ylo * ym <= 0) hi = mid; else { lo = mid; ylo = ym; }
      }
      const x = (lo + hi) / 2;
      // Uzilish nuqtalarini (masalan, 1/x da 0) chiqarib tashlaymiz
      if (Math.abs(f(x)) < 1e-6 * (1 + Math.abs(y0) + Math.abs(y1))) push(x);
    }
    x0 = x1; y0 = y1;
  }
  return zeros.slice(0, 30);
}
