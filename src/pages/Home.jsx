import { useState } from "react";
import M from "../lib/math-core.js";
import { useApp } from "../context.js";
import { Icon, BusinessCta } from "../components/Layout.jsx";
import { exactRadicalForm } from "../lib/radicals.js";
import Emoji from "../components/Emoji.jsx";

/* [sahifa, nomi, izoh, rang] */
const TOOLS = [
  ["calculator", "Kalkulyator", "Oddiy va ilmiy", "#4c72ee"],
  ["fractions", "Kasrlar", "Yechim bilan", "#8b5cf6"],
  ["roots", "Ildizlar", "√ aniq javob", "#6366f1"],
  ["equations", "Tenglamalar", "Kvadrat, kub, sistema", "#db2777"],
  ["inequalities", "Tengsizliklar", "Intervallar usuli", "#9333ea"],
  ["matrix", "Matritsalar", "det, A⁻¹, A·B", "#0f766e"],
  ["calculus", "Hosila, integral", "f′(x), ∫, grafik", "#c2410c"],
  ["numbers", "Sonlar", "Tub, EKUB, n!", "#7c3aed"],
  ["stats", "Statistika", "O'rtacha, σ", "#0369a1"],
  ["converter", "Konvertor", "8 xil birlik", "#0ea5c6"],
  ["percent", "Foiz", "4 xil hisob", "#f59e0b"],
  ["bmi", "BMI", "Tana massasi", "#ec4899"]
];

const FINANCE = [
  ["loan", "Kredit", "Annuitet / differensial", "#10b981"],
  ["deposit", "Depozit", "Murakkab foiz", "#0d9488"],
  ["currency", "Valyuta", "MB kurslari", "#2563eb"],
  ["salary", "Ish haqi", "Qo'lga tegadigan", "#7c3aed"],
  ["taxes", "Soliqlar", "QQS, aylanma, foyda", "#dc2626"],
  ["taxcal", "Soliq kalendari", "Muddatlar", "#ea580c"],
  ["scoring", "Scoring", "Kredit bahosi (demo)", "#0891b2"],
  ["analysis", "Moliyaviy tahlil", "Koeffitsientlar", "#4f46e5"]
];

function TileGrid({ items, offset = 0, wide = [], navigate }) {
  return (
    <div className="tool-grid">
      {items.map(([page, name, hint, color], i) => (
        <button key={page} type="button" className={`tool-tile${wide.includes(i) ? " wide" : ""}`} style={{ "--tile": color, "--i": i + offset }} onClick={() => navigate(page)}>
          <span className="tile-icon"><Icon name={page} /></span>
          <strong>{name}</strong>
          <small>{hint}</small>
        </button>
      ))}
    </div>
  );
}

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? "Xayrli tun" : h < 11 ? "Xayrli tong" : h < 17 ? "Xayrli kun" : h < 22 ? "Xayrli kech" : "Xayrli tun";
}

function quickResult(text, degrees) {
  if (!text.trim()) return null;
  try {
    const value = M.evaluate(text, degrees);
    const fraction = M.fractionText(value);
    const exact = !value.exact && /√|∛|sqrt|cbrt/i.test(text) ? exactRadicalForm(text) : null;
    if (exact) return { text: `= ${exact}  ≈ ${M.formatValue(value)}` };
    return { text: `= ${M.formatValue(value)}${fraction && value.d < 10n ** 9n ? `  (${fraction.improper})` : ""}` };
  } catch (e) {
    return { text: e.isMath && !/tugallanmagan/.test(e.message) ? e.message : "…", error: true };
  }
}

export default function Home() {
  const { navigate, history, practiceScore: score, openExpression, openHistory, setFractionTab, settings } = useApp();
  const [quick, setQuick] = useState("");
  const result = quickResult(quick, settings.degrees);

  return (
    <>
      <section className="home-hero">
        <p className="home-greet">{greeting()} <Emoji name="wave" anim="wave" /></p>
        <h2>Bugun nimani hisoblaymiz?</h2>
        <div className="quick-calc">
          <input type="text" autoComplete="off" spellCheck="false" enterKeyHint="go" aria-label="Tezkor hisob"
            placeholder="Tezkor hisob: 3/4 + 1/6" value={quick} onChange={event => setQuick(event.target.value)}
            onKeyDown={event => { if (event.key === "Enter" && quick.trim()) openExpression(quick.trim()); }} />
          {result && <output className={result.error ? "error" : ""} aria-live="polite">{result.text}</output>}
        </div>
      </section>

      <h3 className="home-title">Vositalar</h3>
      <TileGrid items={TOOLS} wide={TOOLS.length % 3 === 2 ? [0, TOOLS.length - 1] : TOOLS.length % 3 === 1 ? [0] : []} navigate={navigate} />

      <h3 className="home-title">Moliya</h3>
      <TileGrid items={FINANCE} offset={TOOLS.length} wide={[0, FINANCE.length - 1]} navigate={navigate} />
      <BusinessCta />

      <button type="button" className="practice-cta" onClick={() => { setFractionTab("practice"); navigate("fractions"); }}>
        <span className="cta-icon"><Emoji name="target" size="28px" /></span>
        <span className="cta-text">
          <strong>Kasrlar mashqi</strong>
          <small>{score.total ? <>To'g'ri: {score.right} / {score.total} · Eng yaxshi seriya: {score.best || 0} <Emoji name="fire" anim="flicker" /></> : "Misollar yechib, kasrlarni mustahkamlang"}</small>
        </span>
        <span className="cta-arrow" aria-hidden="true">›</span>
      </button>

      <div className="home-title-row">
        <h3 className="home-title">So'nggi hisoblar</h3>
        {history.length > 3 && <button type="button" className="text-button" onClick={openHistory}>Hammasi</button>}
      </div>
      <div className="card home-history">
        {history.length
          ? history.slice(0, 3).map((item, i) => (
              <button key={i} type="button" className="home-history-item" onClick={() => openExpression(item.expression)}>
                <span>{item.expression}</span>
                <strong>= {item.answer}</strong>
              </button>
            ))
          : <p className="home-empty">Hali hisoblar yo'q. Kalkulyatorda birinchi hisobingizni bajaring.</p>}
      </div>
    </>
  );
}
