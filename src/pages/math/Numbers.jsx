/* Sonlar nazariyasi: tub ko'paytuvchilar (katta sonlar ham), EKUB/EKUK, kombinatorika, sanoq sistemalari */
import { useDeferredValue, useMemo, useState } from "react";
import { isPrime, factorize, divisorStats, euclidSteps, factorialBig, nCr, nPr, parseBase, toBase, gcd } from "../../lib/algebra.js";
import { useStored } from "../../lib/storage.js";
import { Card, Stat, Tabs, SelectField } from "../../components/Form.jsx";
import M from "../../lib/math-core.js";
import { QField, Steps, ErrorNote } from "./parts.jsx";

const TABS = [["factor", "Tub ko'paytuvchilar"], ["gcd", "EKUB / EKUK"], ["comb", "Kombinatorika"], ["base", "Sanoq sistemalari"]];
const SUP = { 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
const sup = e => String(e).split("").map(c => SUP[c]).join("");
const big = n => M.groupInt(n).replace(/^-/, "−");
const parseBig = text => {
  const s = String(text).replace(/[\s  _]/g, "").replace(/−/g, "-");
  return /^[+-]?\d+$/.test(s) ? BigInt(s) : null;
};

/* Juda uzun sonlar: qisqa ko'rinish + raqamlar soni */
function BigValue({ value }) {
  const text = big(value);
  const digits = value.toString().replace("-", "").length;
  if (digits <= 40) return <strong className="big-value">{text}</strong>;
  return (
    <div className="big-number">
      <strong className="big-value">{text}</strong>
      <small>{digits} ta raqam</small>
    </div>
  );
}

function Factor() {
  const [text, setText] = useStored("hisobla-nt-factor", "600851475143");
  const deferred = useDeferredValue(text);
  const n = parseBig(deferred);
  const tooBig = n !== null && n.toString().length > 40;
  const res = useMemo(() => {
    if (n === null || n < 2n || tooBig) return null;
    const f = factorize(n, 2000);
    return { prime: isPrime(n), ...f, div: f.complete ? divisorStats(f.factors) : null };
  }, [deferred]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Card title="Tub ko'paytuvchilarga ajratish" label="40 xonali songacha">
      <QField id="nt-n" label="Natural son" wide value={text} onChange={setText} invalid={text.trim() !== "" && (n === null || n < 2n)} />
      <div className="example-chips">
        {["360", "1001", "600851475143", "998244353", "18446744073709551617"].map(e => <button key={e} type="button" className="chip-button" onClick={() => setText(e)}>{e}</button>)}
      </div>
      {tooBig && <ErrorNote>Son juda katta — 40 xonagacha kiriting.</ErrorNote>}
      {res && <>
        <div className={`verdict-line${res.prime ? "" : " neutral"}`}>{res.prime ? <><b>{big(n)}</b> — tub son.</> : <><b>{big(n)}</b> — murakkab son.</>}</div>
        <div className="factor-formula">
          {big(n)} = {res.factors.map(([p, e]) => `${big(p)}${e > 1 ? sup(e) : ""}`).join(" · ")}
          {res.leftovers.length > 0 && ` · ${res.leftovers.map(big).join(" · ")} (ajratilmadi)`}
        </div>
        {!res.complete && <div className="result-note">Bu ko'paytuvchini qisqa vaqtda ajratib bo'lmadi (juda katta tub sonlar ko'paytmasi).</div>}
        {res.div && (
          <div className="stat-row">
            <Stat label="Bo'luvchilar soni" value={big(res.div.count)} />
            <Stat label="Bo'luvchilar yig'indisi" value={big(res.div.sum)} />
            <Stat label="Mukammal sonmi?" value={res.div.sum === 2n * n ? "Ha" : "Yo'q"} hint="Bo'luvchilar yig'indisi = 2n" />
          </div>
        )}
        {res.div?.list && (
          <details className="math-steps">
            <summary>Barcha bo'luvchilar ({res.div.list.length})</summary>
            <div className="divisor-list">{res.div.list.map(d => <span key={d}>{big(d)}</span>)}</div>
          </details>
        )}
      </>}
    </Card>
  );
}

function Gcd() {
  const [text, setText] = useStored("hisobla-nt-gcd", "252 105 84");
  const nums = text.split(/[\s,;]+/).filter(Boolean).map(parseBig);
  const ok = nums.length >= 2 && nums.every(v => v !== null && v !== 0n);
  let g = null, l = null, steps = null;
  if (ok) {
    g = nums.reduce((acc, v) => gcd(acc, v));
    l = nums.reduce((acc, v) => (acc < 0n ? -acc : acc) * (v < 0n ? -v : v) / gcd(acc, v));
    if (nums.length === 2) steps = euclidSteps(nums[0], nums[1]).steps;
  }
  return (
    <Card title="EKUB va EKUK" label="Ikki yoki undan ortiq son">
      <QField id="nt-gcd" label="Sonlar (bo'shliq yoki vergul bilan)" wide value={text} onChange={setText} />
      {!ok && <div className="result-note">Kamida ikkita noldan farqli butun son kiriting.</div>}
      {ok && <>
        <div className="stat-row">
          <Stat big label="EKUB" value={big(g)} hint="Eng katta umumiy bo'luvchi" />
          <Stat big label="EKUK" value={big(l)} hint="Eng kichik umumiy karrali" />
        </div>
        {g === 1n && <div className="verdict-line">Sonlar o'zaro tub.</div>}
        {steps && <Steps steps={[...steps, `Oxirgi noldan farqli qoldiq: EKUB = ${big(g)}`, `EKUK = a·b / EKUB = ${big(l)}`]} title="Yevklid algoritmi" />}
      </>}
    </Card>
  );
}

function Combinatorics() {
  const [form, setForm] = useStored("hisobla-nt-comb", { n: "10", k: "3" });
  const n = Number(form.n), k = Number(form.k);
  const nOk = Number.isInteger(n) && n >= 0 && n <= 3000;
  const kOk = Number.isInteger(k) && k >= 0 && k <= n;
  return (
    <Card title="Kombinatorika" label="Aniq butun sonlar">
      <div className="form-grid">
        <QField id="cn" label="n" value={form.n} onChange={v => setForm(f => ({ ...f, n: v }))} invalid={!nOk} />
        <QField id="ck" label="k" value={form.k} onChange={v => setForm(f => ({ ...f, k: v }))} invalid={!kOk} />
      </div>
      {!nOk && <div className="result-note">n — 0 dan 3000 gacha butun son.</div>}
      {nOk && (
        <div className="comb-list">
          <div className="comb"><span>n! = {n}!</span><BigValue value={factorialBig(n)} /><small>Hamma elementlarni tartiblash usullari</small></div>
          {kOk && <>
            <div className="comb"><span>C(n, k) = n! / (k!(n−k)!)</span><BigValue value={nCr(n, k)} /><small>Kombinatsiya: {n} tadan {k} tasini tanlash (tartib muhim emas)</small></div>
            <div className="comb"><span>A(n, k) = n! / (n−k)!</span><BigValue value={nPr(n, k)} /><small>O'rinlashtirish: tartib muhim</small></div>
            <div className="comb"><span>Takrorli o'rinlashtirish nᵏ</span><BigValue value={BigInt(n) ** BigInt(k)} /></div>
          </>}
          {nOk && !kOk && <div className="result-note">k — 0 dan n gacha butun son.</div>}
        </div>
      )}
    </Card>
  );
}

const BASES = [[2, "Ikkilik (2)"], [8, "Sakkizlik (8)"], [10, "O'nlik (10)"], [16, "O'n oltilik (16)"]];
function Bases() {
  const [form, setForm] = useStored("hisobla-nt-base", { text: "255", from: "10", custom: "36" });
  const value = parseBase(form.text, Number(form.from));
  const custom = Number(form.custom);
  return (
    <Card title="Sanoq sistemalari" label="2 dan 36 gacha">
      <div className="form-grid">
        <QField id="bt" label="Son" value={form.text} onChange={v => setForm(f => ({ ...f, text: v }))} invalid={form.text.trim() !== "" && value === null} />
        <SelectField id="bf" label="Qaysi sistemada yozilgan" value={form.from} onChange={v => setForm(f => ({ ...f, from: v }))}
          options={Array.from({ length: 35 }, (_, i) => [String(i + 2), `${i + 2}-lik`])} />
      </div>
      {value === null ? <ErrorNote>Bu sistemada bunday raqam yo'q (masalan, ikkilikda faqat 0 va 1).</ErrorNote> : (
        <div className="base-list">
          {BASES.map(([b, label]) => <div key={b} className="base-row"><span>{label}</span><code>{toBase(value, b)}</code></div>)}
          <div className="base-row">
            <span>
              <select aria-label="Boshqa sistema" value={form.custom} onChange={event => setForm(f => ({ ...f, custom: event.target.value }))}>
                {Array.from({ length: 35 }, (_, i) => <option key={i} value={i + 2}>{i + 2}-lik</option>)}
              </select>
            </span>
            <code>{toBase(value, custom)}</code>
          </div>
        </div>
      )}
    </Card>
  );
}

export default function Numbers() {
  const [tab, setTab] = useState("factor");
  return (
    <div className="finance-stack">
      <Tabs tabs={TABS} value={tab} onChange={setTab} label="Bo'lim" />
      <div className="page-enter" key={tab}>
        {tab === "factor" && <Factor />}
        {tab === "gcd" && <Gcd />}
        {tab === "comb" && <Combinatorics />}
        {tab === "base" && <Bases />}
      </div>
    </div>
  );
}
