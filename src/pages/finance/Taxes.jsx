/* Soliq kalkulyatorlari: QQS (ichida / ustiga), aylanmadan olinadigan soliq, foyda solig'i */
import { useState } from "react";
import { vat, turnoverTax, profitTax, RATES } from "../../lib/finance.js";
import { Card, NumberField, Segmented, SelectField, Stat, Tabs, parseNum, money } from "../../components/Form.jsx";

const TABS = [["vat", "QQS"], ["turnover", "Aylanma soliq"], ["profit", "Foyda solig'i"]];

/* Stavka: ro'yxatdan yoki o'zingiz kiritasiz */
function RateField({ id, value, onChange, presets }) {
  const isPreset = presets.some(([v]) => v === value);
  return (
    <div className="form-grid">
      <SelectField id={`${id}-preset`} label="Stavka" value={isPreset ? value : "custom"}
        onChange={v => onChange(v === "custom" ? "" : v)} options={[...presets, ["custom", "Boshqa stavka…"]]} />
      {!isPreset && <NumberField id={`${id}-custom`} label="O'z stavkangiz" unit="%" value={value} onChange={onChange} placeholder="10" />}
    </div>
  );
}

function Vat() {
  const [amount, setAmount] = useState("1 120 000");
  const [mode, setMode] = useState("inside");
  const [rate, setRate] = useState(String(RATES.vat));
  const A = parseNum(amount), R = parseNum(rate);
  const r = A > 0 && R >= 0 && R <= 100 ? vat(A, R, mode) : null;
  return (
    <Card title="QQS" label="Qo'shilgan qiymat solig'i" intro="Summa QQS bilan birga yozilganmi yoki QQS ustidan qo'shilishi kerakmi — tanlang.">
      <Segmented value={mode} onChange={setMode} options={[["inside", "QQS summa ichida"], ["top", "QQS ustiga qo'shiladi"]]} />
      <div className="form-grid">
        <NumberField id="vat-amount" label={mode === "inside" ? "QQS bilan summa" : "QQSsiz summa"} unit="so'm" money value={amount} onChange={setAmount} />
      </div>
      <RateField id="vat-rate" value={rate} onChange={setRate} presets={[["12", "12% — umumiy"], ["0", "0% — nol stavka"]]} />
      {r && (
        <div className="stat-row">
          <Stat big label="QQS summasi" value={`${money(r.tax)} so'm`} />
          <Stat label="QQSsiz" value={`${money(r.base)} so'm`} />
          <Stat label="QQS bilan jami" value={`${money(r.total)} so'm`} />
        </div>
      )}
      <div className="result-note">Ichidagi QQS = summa × {String(R || 12)} / {100 + (R || 12)}. Hisob-fakturada tiyingacha yaxlitlash qoidalari farq qilishi mumkin.</div>
    </Card>
  );
}

function Turnover() {
  const [revenue, setRevenue] = useState("");
  const [rate, setRate] = useState(String(RATES.turnover));
  const A = parseNum(revenue), R = parseNum(rate);
  const r = A > 0 && R >= 0 && R <= 100 ? turnoverTax(A, R) : null;
  return (
    <Card title="Aylanmadan olinadigan soliq" label="Soddalashtirilgan tizim" intro="Davr uchun tushum (aylanma) summasini kiriting.">
      <div className="form-grid">
        <NumberField id="to-revenue" label="Tushum" unit="so'm" money placeholder="100 000 000" value={revenue} onChange={setRevenue} />
      </div>
      <RateField id="to-rate" value={rate} onChange={setRate}
        presets={[["4", "4% — yuridik shaxslar"], ["1", "1% — YaTT, yillik aylanma 1 mlrd so'mgacha"]]} />
      {r && (
        <div className="stat-row">
          <Stat big label="Soliq" value={`${money(r.tax)} so'm`} />
          <Stat label="Soliqdan keyin" value={`${money(r.revenue - r.tax)} so'm`} />
        </div>
      )}
      <div className="result-note">2026-yildan yillik aylanmasi 1 mlrd so'mgacha bo'lgan yakka tartibdagi tadbirkorlar uchun stavka 1%. Ayrim faoliyat turlari uchun alohida stavkalar bor — ularni "Boshqa stavka" orqali kiriting.</div>
    </Card>
  );
}

function Profit() {
  const [income, setIncome] = useState("");
  const [expenses, setExpenses] = useState("");
  const [rate, setRate] = useState(String(RATES.profit));
  const I = parseNum(income), E = expenses.trim() ? parseNum(expenses) : 0, R = parseNum(rate);
  const r = I >= 0 && E >= 0 && R >= 0 && R <= 100 && income.trim() ? profitTax(I, E, R) : null;
  return (
    <Card title="Foyda solig'i" label="Daromad − xarajat" intro="Jami daromad va chegiriladigan xarajatlarni kiriting.">
      <div className="form-grid">
        <NumberField id="pr-income" label="Jami daromad" unit="so'm" money value={income} onChange={setIncome} />
        <NumberField id="pr-exp" label="Chegiriladigan xarajatlar" unit="so'm" money value={expenses} onChange={setExpenses} />
      </div>
      <RateField id="pr-rate" value={rate} onChange={setRate}
        presets={[["15", "15% — bazaviy"], ["20", "20% — tijorat banklari"]]} />
      {r && (
        <div className="stat-row">
          <Stat label="Soliq solinadigan foyda" value={`${money(r.profit)} so'm`} tone={r.profit < 0 ? "bad" : undefined} />
          <Stat big label="Foyda solig'i" value={`${money(r.tax)} so'm`} />
          <Stat tone="good" label="Sof foyda" value={`${money(r.net)} so'm`} />
        </div>
      )}
      {r && r.profit < 0 && <div className="result-note">Zarar bo'lsa, foyda solig'i to'lanmaydi.</div>}
      <div className="result-note">Ba'zi xarajatlar chegirilmaydi (masalan, jarimalar). Aniq summani buxgalteriya hisobotidan oling.</div>
    </Card>
  );
}

const PANELS = { vat: Vat, turnover: Turnover, profit: Profit };

export default function Taxes() {
  const [tab, setTab] = useState("vat");
  const Panel = PANELS[tab];
  return (
    <div className="finance-stack">
      <Tabs tabs={TABS} value={tab} onChange={setTab} label="Soliq turlari" />
      <div className="page-enter" key={tab}><Panel /></div>
      <p className="source-note">Stavkalar 2026-yil holatiga. Rasmiy manba: soliq.uz, lex.uz (Soliq kodeksi).</p>
    </div>
  );
}
