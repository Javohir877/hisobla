/* "Hisobla Biznes": bot ulangan bo'lsa — bepul sinov kabineti; pullik versiya uchun ro'yxat, narxga munosabatni bilamiz */
import { useEffect, useState } from "react";
import { useStored } from "../lib/storage.js";
import { post, SOURCE } from "../lib/track.js";
import { useApp } from "../context.js";
import { Card, Segmented, SelectField } from "../components/Form.jsx";
import { Icon } from "../components/Layout.jsx";
import Cabinet from "../components/Cabinet.jsx";

const FEATURES = [
  ["taxcal", "Telegram'da eslatma", "Soliq muddatidan 3 kun va 1 kun oldin xabar keladi. Saytni ochish shart emas."],
  ["business", "Hamma firmalar bitta ro'yxatda", "Har bir mijozingizning soliq turi va muddatlari alohida, umumiy kalendar bitta."],
  ["salary", "Tayyor oylik hisobi — tez orada", "Xodimlar bo'yicha JShDS, INPS va ijtimoiy soliq — Excel yoki PDF'da, logotipingiz bilan."]
];
const EMPTY = { contact: "", name: "", role: "buxgalter", firms: "1", pay: "", consent: false, website: "" };

export default function Business() {
  const { toast } = useApp();
  const [form, setForm] = useState(EMPTY);
  const [joined, setJoined] = useStored("hisobla-biznes", { token: "", contact: "" });
  // Bot ulanganini serverdan bilamiz; oxirgi javob saqlanadi — sahifa internetsiz ham o'zgarib qolmaydi
  const [service, setService] = useStored("hisobla-bot", { name: "" });
  useEffect(() => {
    post("cabinet", { action: "status" }).then(r => (r.ok ? r.json() : null)).then(s => s && setService({ name: s.bot || "" })).catch(() => {});
  }, [setService]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = patch => { setForm(f => ({ ...f, ...patch })); setError(""); };

  const send = async (data, done) => {
    setBusy(true); setError("");
    try {
      const res = await post("lead", data);
      const body = await res.json();
      if (res.ok) done(body);
      else {
        if (body.gone) setJoined({ token: "", contact: "" });
        setError(body.error || "Xatolik yuz berdi. Qayta urinib ko'ring.");
      }
    } catch {
      setError("Yuborib bo'lmadi. Internetni tekshirib, qayta urinib ko'ring.");
    }
    setBusy(false);
  };
  const submit = event => {
    event.preventDefault();
    if (!form.contact.trim()) return setError("Telefon raqam yoki Telegram nomini kiriting.");
    if (!form.pay) return setError("Narx haqidagi savolga javob bering.");
    if (!form.consent) return setError("Ma'lumotni saqlashga rozilik kerak.");
    send({ ...form, source: SOURCE }, body => { setJoined({ token: body.token, contact: form.contact.trim() }); setForm(EMPTY); });
  };
  const leave = () => send({ action: "remove", token: joined.token }, () => {
    setJoined({ token: "", contact: "" });
    toast("Ma'lumotingiz o'chirildi.");
  });

  return (
    <div className="finance-stack">
      <Card className="biz-hero">
        <span className="next-label">{service.name ? "Bepul sinov" : "Tayyorlanmoqda"}</span>
        <h2>Soliq muddatini o'tkazib yubormang</h2>
        <p>Hisobla Biznes muddatlarni kuzatib, sizga Telegram orqali eslatadi. Bir nechta firma yuritadigan buxgalterlar va tadbirkorlar uchun.</p>
      </Card>

      {service.name && <Cabinet bot={service.name} />}

      <div className="biz-features">
        {FEATURES.map(([icon, title, text]) => (
          <section key={title} className="card">
            <span className="biz-icon"><Icon name={icon} /></span>
            <h3>{title}</h3>
            <p>{text}</p>
          </section>
        ))}
      </div>

      {joined.token ? (
        <Card title="Siz ro'yxatdasiz" label={joined.contact}>
          <p className="tool-intro">Xizmat ishga tushganda birinchilardan bo'lib sizga yozamiz. Hozir hech narsa to'lash kerak emas.</p>
          <button type="button" className="text-button" disabled={busy} onClick={leave}>Ro'yxatdan chiqish va ma'lumotimni o'chirish</button>
          {error && <div className="math-error" role="alert">{error}</div>}
        </Card>
      ) : (
        <Card title={service.name ? "Pullik versiyani kutyapsizmi?" : "Birinchilardan bo'ling"} label="Hozir to'lov yo'q"
          intro="Kontaktingizni qoldiring — to'liq versiya ishga tushganda xabar beramiz. Rejadagi narx: oyiga 40 000 so'm. Kalkulyatorlar bepul qoladi.">
          <form className="biz-form" onSubmit={submit} noValidate>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="bz-contact">Telefon yoki Telegram</label>
                <input id="bz-contact" type="text" autoComplete="tel" placeholder="+998 90 123 45 67 yoki @nomingiz" value={form.contact} onChange={e => set({ contact: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="bz-name">Ismingiz (ixtiyoriy)</label>
                <input id="bz-name" type="text" autoComplete="name" maxLength={60} value={form.name} onChange={e => set({ name: e.target.value })} />
              </div>
              <SelectField id="bz-role" label="Siz kimsiz?" value={form.role} onChange={role => set({ role })}
                options={[["buxgalter", "Buxgalter"], ["yatt", "Yakka tartibdagi tadbirkor"], ["firma", "Firma rahbari"], ["boshqa", "Boshqa"]]} />
              <SelectField id="bz-firms" label="Nechta firma yuritasiz?" value={form.firms} onChange={firms => set({ firms })}
                options={[["1", "1 ta"], ["2-5", "2–5 ta"], ["6-15", "6–15 ta"], ["16+", "16 ta va undan ko'p"]]} />
            </div>
            <Segmented label="Shu xizmatga oyiga 40 000 so'm to'laysizmi?" value={form.pay} onChange={pay => set({ pay })}
              options={[["ha", "Ha"], ["balki", "O'ylab ko'raman"], ["yoq", "Yo'q"]]} />
            <input className="biz-trap" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={form.website} onChange={e => set({ website: e.target.value })} />
            <label className="inline-check">
              <input type="checkbox" checked={form.consent} onChange={e => set({ consent: e.target.checked })} />
              Shu ma'lumotlarni saqlashga va Hisobla Biznes haqida menga yozishga roziman
            </label>
            {error && <div className="math-error" role="alert">{error}</div>}
            <button type="submit" className="primary-button" disabled={busy}>{busy ? "Yuborilmoqda…" : "Birinchilardan bo'laman"}</button>
          </form>
          <div className="result-note">Ma'lumotingiz boshqalarga berilmaydi. Istalgan payt shu sahifadan o'chirib tashlashingiz mumkin.</div>
        </Card>
      )}
    </div>
  );
}
