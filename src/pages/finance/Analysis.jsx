/* Moliyaviy tahlil: balans va moliyaviy natijalar hisobotidan koeffitsientlar */
import { ratios, grade, NORMS } from "../../lib/finance.js";
import { useStored } from "../../lib/storage.js";
import { Card, NumberField, parseNum, num } from "../../components/Form.jsx";

const BALANCE = [
  ["currentAssets", "Joriy (aylanma) aktivlar", "Balans II bo'lim jami"],
  ["cash", "Pul mablag'lari", "Kassa, hisob raqam"],
  ["receivables", "Debitorlik qarzi", ""],
  ["inventory", "Tovar-moddiy zaxiralar", ""],
  ["totalAssets", "Jami aktivlar", "Balans aktivi"],
  ["currentLiabilities", "Joriy majburiyatlar", "Qisqa muddatli"],
  ["totalLiabilities", "Jami majburiyatlar", ""],
  ["equity", "O'z kapitali", "Balans passivi I bo'lim"]
];
const INCOME = [
  ["revenue", "Sotishdan tushum (sof)", "Moliyaviy natijalar, 010-satr"],
  ["cogs", "Sotilgan mahsulot tannarxi", "020-satr"],
  ["netIncome", "Sof foyda", "Zarar bo'lsa minus bilan"]
];

const EXAMPLE = {
  currentAssets: "1 800", cash: "250", receivables: "600", inventory: "700", totalAssets: "4 200",
  currentLiabilities: "1 100", totalLiabilities: "1 900", equity: "2 300", revenue: "6 500", cogs: "4 900", netIncome: "380"
};

const GROUPS = [
  ["Likvidlik", "liquidity", [["current", "Joriy likvidlik"], ["quick", "Tezkor likvidlik"], ["absolute", "Mutlaq likvidlik"]], ""],
  ["Rentabellik", "profitability", [["roa", "Aktivlar rentabelligi (ROA)"], ["roe", "Kapital rentabelligi (ROE)"], ["ros", "Sotish rentabelligi (ROS)"], ["gross", "Yalpi marja"]], "%"],
  ["Aylanuvchanlik", "turnover", [["assets", "Aktivlar aylanishi", "marta"], ["receivables", "Debitorlik aylanishi", "marta"], ["receivableDays", "Debitorlik muddati", "kun"], ["inventory", "Zaxiralar aylanishi", "marta"], ["inventoryDays", "Zaxiralar muddati", "kun"]], ""],
  ["Moliyaviy barqarorlik", "stability", [["autonomy", "Avtonomiya koeffitsienti"], ["debtToEquity", "Qarz / o'z kapitali"]], ""]
];

const TONE_TEXT = { good: "Yaxshi", warn: "O'rtacha", bad: "Past" };

export default function Analysis() {
  const [v, setV] = useStored("hisobla-analysis", Object.fromEntries([...BALANCE, ...INCOME].map(([k]) => [k, ""])));
  const set = (k, value) => setV(s => ({ ...s, [k]: value }));
  const values = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, String(x).trim() ? parseNum(String(x).replace(/^−/, "-")) : NaN]));
  const r = ratios(values);
  const any = Object.values(values).some(Number.isFinite);

  return (
    <div className="finance-stack">
      <Card title="Hisobot ma'lumotlari" label="Bir xil birlikda (masalan, mln so'm)"
        intro="Balans (1-shakl) va moliyaviy natijalar hisobotidan (2-shakl) raqamlarni kiriting. Bo'sh qoldirilgan maydonga bog'liq koeffitsient hisoblanmaydi.">
        <div className="card-actions left">
          <button type="button" className="chip-button" onClick={() => setV(EXAMPLE)}>Namuna bilan to'ldirish</button>
          <button type="button" className="chip-button" onClick={() => setV(Object.fromEntries(Object.keys(v).map(k => [k, ""])))}>Tozalash</button>
        </div>
        <h3 className="form-section">Balans</h3>
        <div className="form-grid four">
          {BALANCE.map(([k, label, hint]) => <NumberField key={k} id={`fa-${k}`} label={label} hint={hint} value={v[k]} onChange={x => set(k, x)} />)}
        </div>
        <h3 className="form-section">Moliyaviy natijalar</h3>
        <div className="form-grid three">
          {INCOME.map(([k, label, hint]) => <NumberField key={k} id={`fa-${k}`} label={label} hint={hint} value={v[k]} onChange={x => set(k, x)} />)}
        </div>
      </Card>

      {any && GROUPS.map(([title, group, items, unit]) => (
        <Card key={group} title={title}>
          <div className="ratio-list">
            {items.map(([key, label, suffix]) => {
              const value = r[group][key];
              const tone = grade(key, value);
              return (
                <div key={key} className={`ratio${tone ? ` tone-${tone}` : ""}`}>
                  <div className="ratio-main">
                    <span>{label}</span>
                    <strong>{value === null ? "—" : `${num(value, 2)}${unit || (suffix ? ` ${suffix}` : "")}`}</strong>
                  </div>
                  {(NORMS[key] || tone) && (
                    <div className="ratio-meta">
                      {tone && <span className={`tone-chip ${tone}`}>{TONE_TEXT[tone]}</span>}
                      {NORMS[key] && <small>{NORMS[key].hint}</small>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      ))}
      {any && <p className="source-note">Me'yorlar umumiy qabul qilingan yo'riqnoma qiymatlari; soha xususiyatlariga qarab farq qiladi. Davr — bir yil deb olingan (aylanish kunlari 365 ga bo'lingan).</p>}
    </div>
  );
}
