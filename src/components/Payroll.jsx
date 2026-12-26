/* Firma xodimlarining oylik hisobi: Excel va PDF. Ism va oyliklar faqat shu qurilmada saqlanadi */
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { payroll, payrollXlsx, peopleFor, monthText, fileName, socialRate, COLUMNS } from "../lib/payroll.js";
import { saveXlsx, printDocument, readLogo, logoForXlsx } from "../lib/files.js";
import { read, write } from "../lib/storage.js";
import { useApp } from "../context.js";
import { Card, NumberField, Segmented, Stat, parseNum, money } from "./Form.jsx";

export const payrollKey = firmId => `hisobla-oylik-${firmId}`;
const EMPTY = { budget: false, logo: null, months: {} };
const load = id => { try { return { ...EMPTY, ...JSON.parse(read(payrollKey(id)) || "{}") }; } catch { return EMPTY; } };
const thisMonth = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; };
const amount = text => (String(text).trim() ? parseNum(text) : 0);

export default function Payroll({ firm, onClose }) {
  const { toast, confirm } = useApp();
  const [data, setData] = useState(() => load(firm.id));
  const [month, setMonth] = useState(thisMonth);
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState("");
  const people = useMemo(() => peopleFor(data.months, month), [data.months, month]);
  const { rows, total } = useMemo(() => payroll(people, data.budget), [people, data.budget]);

  const update = patch => {
    const next = { ...data, ...patch };
    if (!write(payrollKey(firm.id), JSON.stringify(next))) { setError("Saqlab bo'lmadi: qurilma xotirasi to'lgan yoki yopiq."); return false; }
    setData(next); setError("");
    return true;
  };
  const setPeople = list => update({ months: { ...data.months, [month]: list } });

  const edit = p => { setDraft({ id: p?.id || 0, name: p?.name || "", position: p?.position || "", ...Object.fromEntries(["base", "bonus", "deduction"].map(k => [k, p?.[k] ? money(p[k]) : ""])) }); setError(""); };
  const save = event => {
    event.preventDefault();
    const p = { id: draft.id || Date.now(), name: draft.name.trim(), position: draft.position.trim(), base: amount(draft.base), bonus: amount(draft.bonus), deduction: amount(draft.deduction) };
    if (!p.name) return setError("Xodimning ismini kiriting.");
    if (!(p.base + p.bonus > 0)) return setError("Oklad yoki qo'shimcha summani kiriting.");
    if (payroll([p], data.budget).rows[0].net < 0) return setError("Ushlanma qo'lga beriladigan summadan katta.");
    if (setPeople(draft.id ? people.map(x => (x.id === draft.id ? p : x)) : [...people, p])) setDraft(null);
  };
  const pickLogo = async event => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try { update({ logo: await readLogo(file) }); } catch { setError("Bu rasm ochilmadi. PNG yoki JPG tanlang."); }
  };
  const name = fileName(firm.name, month);
  const report = problem => problem && toast(problem);
  const excel = () => report(saveXlsx(payrollXlsx({ firm: firm.name, month, people, budget: data.budget, logo: logoForXlsx(data.logo) }), name));

  return (
    <>
      <Card title={firm.name} label="Oylik hisobi">
        <button type="button" className="text-button pay-back" onClick={onClose}>‹ Firmalarga qaytish</button>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="pay-month">Oy</label>
            <input id="pay-month" type="month" value={month} onChange={e => { if (/^\d{4}-\d{2}$/.test(e.target.value)) { setMonth(e.target.value); setDraft(null); } }} />
          </div>
          <Segmented label="Ijtimoiy soliq" value={data.budget ? "yes" : "no"} onChange={v => update({ budget: v === "yes" })} options={[["no", `Oddiy, ${socialRate(false)}%`], ["yes", `Budjet, ${socialRate(true)}%`]]} />
        </div>
        <div className="pay-logo">
          {data.logo && <img src={data.logo.url} alt="Firma logotipi" />}
          <label className="secondary-button">{data.logo ? "Logotipni almashtirish" : "Logotip qo'shish"}<input type="file" accept="image/*" onChange={pickLogo} /></label>
          {data.logo && <button type="button" className="text-button danger" onClick={() => update({ logo: null })}>Olib tashlash</button>}
        </div>
      </Card>

      <Card title="Xodimlar" label={`${rows.length} kishi`}>
        {!rows.length && !draft && <p className="tool-intro">Xodimlarni bir marta kiriting. Keyingi oyga ismlar va okladlar o'zi ko'chadi.</p>}
        <ul className="cab-firms">
          {rows.map(r => (
            <li key={r.id}>
              <div><strong>{r.name}</strong><span>{r.position && `${r.position} · `}hisoblandi {money(r.gross)} · JShDS {money(r.pit)}</span></div>
              <b className="pay-net">{money(r.net)} so'm</b>
              <button type="button" className="text-button" aria-label={`${r.name}: tahrirlash`} onClick={() => edit(r)}>Tahrirlash</button>
              <button type="button" className="text-button danger" aria-label={`${r.name}: o'chirish`}
                onClick={() => confirm(`${r.name} shu oydan o'chirilsinmi?`, () => { setDraft(null); setPeople(people.filter(p => p.id !== r.id)); })}>O'chirish</button>
            </li>
          ))}
        </ul>
        {draft && (
          <form className="biz-form cab-edit" onSubmit={save}>
            <div className="form-grid">
              <div className="field"><label htmlFor="pay-name">F.I.Sh.</label><input id="pay-name" type="text" maxLength={80} autoFocus autoComplete="off" value={draft.name} onChange={e => setDraft(d => ({ ...d, name: e.target.value }))} /></div>
              <div className="field"><label htmlFor="pay-pos">Lavozimi (ixtiyoriy)</label><input id="pay-pos" type="text" maxLength={60} autoComplete="off" value={draft.position} onChange={e => setDraft(d => ({ ...d, position: e.target.value }))} /></div>
              {[["base", "Oklad (soliqqacha)"], ["bonus", "Qo'shimcha: mukofot, ustama"], ["deduction", "Boshqa ushlanma: avans, aliment"]].map(([k, label]) =>
                <NumberField key={k} id={`pay-${k}`} label={label} unit="so'm" money value={draft[k]} onChange={v => setDraft(d => ({ ...d, [k]: v }))} />)}
            </div>
            {error && <div className="math-error" role="alert">{error}</div>}
            <div className="cab-actions">
              <button type="submit" className="primary-button">Saqlash</button>
              <button type="button" className="secondary-button" onClick={() => { setDraft(null); setError(""); }}>Bekor qilish</button>
            </div>
          </form>
        )}
        {!draft && <>{error && <div className="math-error" role="alert">{error}</div>}<button type="button" className="primary-button" onClick={() => edit(null)}>Xodim qo'shish</button></>}
      </Card>

      {rows.length > 0 && (
        <Card title={`Jami, ${monthText(month)}`}>
          <div className="stat-row">
            <Stat label="Qo'lga beriladi" value={`${money(total.net)} so'm`} big />
            <Stat label="JShDS (INPSsiz)" value={`${money(total.pitBudget)} so'm`} />
            <Stat label="INPS" value={`${money(total.inps)} so'm`} />
            <Stat label="Ijtimoiy soliq" value={`${money(total.social)} so'm`} />
            <Stat label="Korxonaning jami xarajati" value={`${money(total.cost)} so'm`} />
          </div>
          <div className="cab-actions pay-export">
            <button type="button" className="primary-button" onClick={excel}>Excel yuklab olish</button>
            <button type="button" className="secondary-button" onClick={() => report(printDocument(name))}>PDF / chop etish</button>
          </div>
          <div className="result-note">PDF uchun ochilgan oynada printer o'rniga "PDF sifatida saqlash"ni tanlang. Soliq imtiyozlari hisobga olinmagan.</div>
        </Card>
      )}
      <p className="source-note">Xodimlar ismi va oyligi faqat shu qurilmada saqlanadi, serverga yuborilmaydi. Brauzer ma'lumotlari tozalansa, ular ham o'chadi — har oy Excel nusxasini saqlab qo'ying.</p>
      <PaySheet firm={firm} month={month} logo={data.logo} rows={rows} total={total} rate={socialRate(data.budget)} />
    </>
  );
}

/* Faqat chop etishda ko'rinadigan varaq (A4, yotiq) */
function PaySheet({ firm, month, logo, rows, total, rate }) {
  useEffect(() => {
    document.documentElement.classList.add("print-sheet-on");
    return () => document.documentElement.classList.remove("print-sheet-on");
  }, []);
  const sums = r => [r.base, r.bonus, r.gross, r.pit, r.inps, r.deduction, r.net, r.social].map((v, i) => <td key={i} className="n">{money(v)}</td>);
  return createPortal(
    <div className="print-sheet">
      <style>{"@page { size: A4 landscape; margin: 10mm; }"}</style>
      <header>{logo && <img src={logo.url} alt="" />}<div><h1>{firm.name}</h1><p>Oylik hisob-kitob qaydnomasi — {monthText(month)}</p></div></header>
      <table>
        <thead><tr>{COLUMNS.map((c, i) => <th key={c}>{c}{i === 10 && ` ${rate}%`}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, i) => <tr key={r.id}><td>{i + 1}</td><td>{r.name}</td><td>{r.position}</td>{sums(r)}<td className="sign" /></tr>)}
          <tr className="sum"><td /><td>Jami</td><td />{sums(total)}<td /></tr>
        </tbody>
      </table>
      <dl>
        {[["JShDS (INPSsiz), budjetga", total.pitBudget], ["INPS", total.inps], ["Ijtimoiy soliq", total.social], ["Korxonaning jami xarajati", total.cost]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{money(v)} so'm</dd></div>)}
      </dl>
      <footer><span>Rahbar: ____________________</span><span>Bosh hisobchi: ____________________</span></footer>
    </div>, document.body);
}
