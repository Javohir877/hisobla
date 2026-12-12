/* Ish haqi kalkulyatori: hisoblangan oylikdan qo'lga tegadigan summa (JShDS, INPS, ijtimoiy soliq) */
import { salary, grossFromNet, RATES } from "../../lib/finance.js";
import { useStored } from "../../lib/storage.js";
import { Card, NumberField, Segmented, Stat, parseNum, money } from "../../components/Form.jsx";

export default function Salary() {
  const [form, setForm] = useStored("hisobla-salary", { value: "10 000 000", mode: "gross", budget: "no" });
  const set = patch => setForm(f => ({ ...f, ...patch }));
  const V = parseNum(form.value);
  const opts = { budget: form.budget === "yes" };
  const s = V > 0 ? (form.mode === "gross" ? salary(V, opts) : grossFromNet(V, opts)) : null;

  return (
    <div className="finance-stack">
      <Card title="Ish haqi" label={`JShDS ${RATES.pit}% · INPS ${String(RATES.inps).replace(".", ",")}%`}
        intro="Hisoblangan (yalpi) oylikni yoki qo'lga tegadigan summani kiriting.">
        <div className="form-grid">
          <Segmented label="Men bilaman" value={form.mode} onChange={v => set({ mode: v })}
            options={[["gross", "Hisoblangan oylik"], ["net", "Qo'lga tegadigan"]]} />
          <NumberField id="sal-value" label={form.mode === "gross" ? "Hisoblangan oylik" : "Qo'lga tegadigan summa"} unit="so'm" money
            value={form.value} onChange={v => set({ value: v })} />
        </div>
        <Segmented label="Ish beruvchi" value={form.budget} onChange={v => set({ budget: v })}
          options={[["no", "Korxona"], ["yes", "Byudjet tashkiloti"]]} />
      </Card>

      {s ? (
        <Card title="Hisob-kitob" label="Bir oy uchun">
          <div className="stat-row">
            <Stat big tone="good" label="Qo'lga tegadi" value={`${money(s.net)} so'm`} />
            <Stat big label="Hisoblangan oylik" value={`${money(s.gross)} so'm`} />
          </div>
          <div className="breakdown">
            <div className="breakdown-title">Xodimning oyligidan ushlanadi</div>
            <Row label={`JShDS (${RATES.pit}%)`} value={s.pit} />
            <Row sub label={`shundan INPS — shaxsiy pensiya hisobiga (${String(RATES.inps).replace(".", ",")}%)`} value={s.inps} />
            <Row sub label="shundan budjetga" value={s.pitBudget} />
            <div className="breakdown-title">Ish beruvchi alohida to'laydi</div>
            <Row label={`Ijtimoiy soliq (${s.socialRate}%)`} value={s.social} />
            <Row total label="Ish beruvchiga jami xarajat" value={s.employerCost} />
          </div>
          <div className="result-note">
            2026-yil stavkalari bo'yicha. INPS alohida ushlanmaydi — u JShDS summasining ichidan pensiya hisobvarag'ingizga o'tadi.
            Imtiyozlar (masalan, IT Park rezidentlari) va boshqa ushlanmalar (aliment, kasaba uyushmasi) hisobga olinmagan.
          </div>
        </Card>
      ) : <Card><div className="result-note">Summani kiriting.</div></Card>}
    </div>
  );
}

function Row({ label, value, sub, total }) {
  return (
    <div className={`breakdown-row${sub ? " sub" : ""}${total ? " total" : ""}`}>
      <span>{label}</span><strong>{money(value)} so'm</strong>
    </div>
  );
}
