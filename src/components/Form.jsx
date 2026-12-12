/* Hisob sahifalari uchun umumiy shakl elementlari */
import M from "../lib/math-core.js";

/* "12 500,5" yoki "12500.5" → 12500.5; noto'g'ri bo'lsa NaN */
export function parseNum(text) {
  const clean = String(text).trim().replace(/[\s  ]/g, "").replace(",", ".");
  return /^[+-]?(\d+\.?\d*|\.\d+)$/.test(clean) ? Number(clean) : NaN;
}

/* Pul: 1 234 567 so'm (butun) */
export const money = x => (Number.isFinite(x) ? M.formatFloat(Math.round(x), 0) : "—");
/* Son: 1,25 */
export const num = (x, digits = 2) => (x === null || !Number.isFinite(x) ? "—" : M.formatFloat(Number(x.toFixed(digits)), digits));

/* Yozish davomida raqamlarni guruhlaymiz: 50000000 → 50 000 000 */
const groupDigits = text => {
  const digits = text.replace(/[^\d]/g, "").replace(/^0+(?=\d)/, "");
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
};

export function Card({ title, label, intro, children, className = "" }) {
  return (
    <section className={`card tool-card ${className}`}>
      {(title || label) && <div className="card-heading"><h2>{title}</h2>{label && <span className="subtle-label">{label}</span>}</div>}
      {intro && <p className="tool-intro">{intro}</p>}
      {children}
    </section>
  );
}

/* money — faqat butun son, yozilayotganda bo'shliq bilan guruhlanadi */
export function NumberField({ id, label, unit, value, onChange, placeholder, numeric, money: isMoney, hint }) {
  const input = (
    <input id={id} type="text" inputMode={numeric || isMoney ? "numeric" : "decimal"} autoComplete="off" enterKeyHint="done"
      placeholder={placeholder} value={value} onChange={event => onChange(isMoney ? groupDigits(event.target.value) : event.target.value)} />
  );
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {unit ? <div className="input-with-unit">{input}<span className="input-unit">{unit}</span></div> : input}
      {hint && <small className="field-hint">{hint}</small>}
    </div>
  );
}

export function SelectField({ id, label, value, onChange, options }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={event => onChange(event.target.value)}>
        {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
      </select>
    </div>
  );
}

/* Bir nechta variantdan bittasini tanlash (tugmalar qatori) */
export function Segmented({ label, value, onChange, options }) {
  return (
    <div className="field">
      {label && <span className="field-label">{label}</span>}
      <div className="segmented" role="radiogroup" aria-label={label}>
        {options.map(([v, text]) => (
          <button key={v} type="button" role="radio" aria-checked={value === v}
            className={`segmented-option${value === v ? " active" : ""}`} onClick={() => onChange(v)}>{text}</button>
        ))}
      </div>
    </div>
  );
}

/* Natija kartochkasi: nomi, qiymati, izoh; tone: "good" | "warn" | "bad" */
export function Stat({ label, value, hint, tone, big }) {
  return (
    <div className={`stat${tone ? ` tone-${tone}` : ""}${big ? " big" : ""}`}>
      <span className="stat-label">{label}</span>
      <strong className="stat-value">{value}</strong>
      {hint && <small className="stat-hint">{hint}</small>}
    </div>
  );
}

/* Bo'lim ichidagi yorliqlar (kasrlar sahifasidagi uslubda) */
export function Tabs({ tabs, value, onChange, label }) {
  return (
    <div className="frac-tabs finance-tabs" role="tablist" aria-label={label}>
      {tabs.map(([key, text]) => (
        <button key={key} type="button" role="tab" aria-selected={value === key}
          className={`frac-tab${value === key ? " active" : ""}`} onClick={() => onChange(key)}>{text}</button>
      ))}
    </div>
  );
}

/* Bosib chiqarish / mijozga ko'rsatish uchun */
export function PrintButton({ label = "Chop etish / PDF" }) {
  return <button type="button" className="secondary-button print-button" onClick={() => window.print()}>{label}</button>;
}
