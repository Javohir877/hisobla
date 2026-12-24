import { useEffect, useState } from "react";
import { useApp, IS_APP, PAGES, SUB_PAGES, FINANCE_PAGES, APK_URL, pageUrl } from "../context.js";
import { read, write, KEYS } from "../lib/storage.js";
import Emoji from "./Emoji.jsx";

/* ---------- Ikonkalar ---------- */
const Svg = ({ children, size = 22 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">{children}</svg>
);
export const ICONS = {
  home: <path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1v-8.5Z" />,
  calculator: <><rect x="5" y="3" width="14" height="18" rx="3" /><path d="M8.5 7.5h7M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01" /></>,
  fractions: <path d="M5 12h14M12 4.5v4M10 6.5h4M10 17.5h4" />,
  roots: <path d="M3 13.5h3l3.5 6.5L15 4h6" />,
  converter: <path d="M5 8h13l-3.5-3.5M19 16H6l3.5 3.5" />,
  percent: <><path d="M18 6 6 18" /><circle cx="7.5" cy="7.5" r="2.5" /><circle cx="16.5" cy="16.5" r="2.5" /></>,
  bmi: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />,
  loan: <><rect x="3.5" y="6" width="17" height="12" rx="2.5" /><path d="M3.5 10h17M7 14.5h4" /></>,
  equations: <><path d="M4 9h7M4 15h7M14 7.5l5 9M19 7.5l-5 9" /></>,
  inequalities: <><path d="M10 6 4 12l6 6M20 9h-7M20 15h-7" /></>,
  matrix: <><path d="M7 4H5v16h2M17 4h2v16h-2" /><circle cx="9.5" cy="9" r=".9" /><circle cx="14.5" cy="9" r=".9" /><circle cx="9.5" cy="15" r=".9" /><circle cx="14.5" cy="15" r=".9" /></>,
  calculus: <><path d="M14.5 4.5c-1.6-1.2-3.6-.3-4 1.8L8.7 17.7c-.4 2.1-2.4 3-4 1.8" /><path d="M7 11h5" /></>,
  numbers: <><path d="M9 4 7 20M17 4l-2 16M4.5 9h15M4 15h15" /></>,
  stats: <><path d="M4 20h16" /><rect x="5.5" y="12" width="3" height="6" rx="1" /><rect x="10.5" y="6" width="3" height="12" rx="1" /><rect x="15.5" y="9" width="3" height="9" rx="1" /></>,
  business: <><path d="M4 20V6.5L12 4v16M12 9h8v11M3 20h18" /><path d="M7.5 9.5h1M7.5 13h1M7.5 16.5h1M15.5 12.5h1M15.5 16h1" /></>,
  deposit: <><path d="M4 20h16M5 17V10M9.5 17V10M14.5 17V10M19 17V10M3.5 8 12 3.5 20.5 8Z" /></>,
  currency: <><circle cx="12" cy="12" r="8.5" /><path d="M14.8 9.2c-.5-.9-1.6-1.4-2.8-1.4-1.6 0-2.8.8-2.8 2s1.2 1.7 2.8 2.1 2.8.9 2.8 2.1-1.2 2.1-2.8 2.1c-1.3 0-2.4-.6-2.9-1.5M12 6v1.8M12 16.2V18" /></>,
  salary: <><rect x="3.5" y="7" width="17" height="12" rx="2.5" /><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3.5 12.5h17" /></>,
  taxes: <><path d="M7 3.5h7.5L19 8v12.5H7z" /><path d="M14.5 3.5V8H19M10 16l5-5" /><circle cx="10.5" cy="11.5" r=".9" /><circle cx="14.5" cy="15.5" r=".9" /></>,
  taxcal: <><rect x="4" y="5" width="16" height="15.5" rx="2.5" /><path d="M4 10h16M8.5 3v4M15.5 3v4M8.5 14h3" /></>,
  scoring: <><path d="M4.5 16a7.5 7.5 0 1 1 15 0" /><path d="M12 16l3.5-4.5M4.5 20h15" /></>,
  analysis: <><path d="M4 20V4M4 20h16" /><path d="M8 16v-4M12 16V8M16 16v-6" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><circle cx="12" cy="12" r="7.2" /><path d="M12 2.8v2.4M12 18.8v2.4M4.2 7.5l2.1 1.2M17.7 15.3l2.1 1.2M4.2 16.5l2.1-1.2M17.7 8.7l2.1-1.2" /></>
};
export const Icon = ({ name, size }) => <Svg size={size}>{ICONS[name]}</Svg>;

/* Karnay belgisi: level 0 — o'chiq, 1 — past, 2 — baland */
export function Speaker({ level = 2, size = 18 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor" fillOpacity=".18" />
      {level === 0 && <path d="M16 9.5l5 5M21 9.5l-5 5" />}
      {level >= 1 && <path d="M15.5 9.2a4 4 0 0 1 0 5.6" />}
      {level >= 2 && <path d="M18.3 6.5a8 8 0 0 1 0 11" />}
    </svg>
  );
}

/* ---------- Sayt: yon menyu ---------- */
const SITE_NAV = ["calculator", "fractions", "roots", "equations", "inequalities", "matrix", "calculus", "numbers", "stats", "converter", "percent", "bmi"];

/* Yon menyudagi qisqa nomlar (sahifa sarlavhasi uzunroq bo'lishi mumkin) */
const NAV_LABELS = {
  percent: "Foiz", bmi: "BMI", calculus: "Hosila va integral", numbers: "Sonlar nazariyasi", loan: "Kredit", deposit: "Depozit", currency: "Valyuta",
  salary: "Ish haqi", taxes: "Soliqlar", taxcal: "Soliq kalendari", scoring: "Scoring", analysis: "Moliyaviy tahlil"
};

function NavItem({ page: key }) {
  const { page, navigate } = useApp();
  return (
    <a href={pageUrl(key)} className={`nav-item${page === key ? " active" : ""}`} title={PAGES[key].title}
      aria-current={page === key ? "page" : undefined}
      onClick={event => { if (event.ctrlKey || event.metaKey || event.shiftKey) return; event.preventDefault(); navigate(key); }}>
      <span className="nav-icon"><Icon name={key} /></span>
      <span>{NAV_LABELS[key] || PAGES[key].title}</span>
    </a>
  );
}

/* Yig'iladigan bo'lim: ochiq/yopiq holati saqlanadi, joriy sahifa turgan bo'lim doim ochiq */
function NavGroup({ id, title, pages }) {
  const { page } = useApp();
  const [open, setOpen] = useState(() => read(`hisobla-nav-${id}`) !== "0");
  const hasActive = pages.includes(page);
  const shown = open || hasActive;
  const toggle = () => { const next = !shown; setOpen(next); write(`hisobla-nav-${id}`, next ? "1" : "0"); };
  return (
    <div className={`nav-group${shown ? "" : " collapsed"}`}>
      <button type="button" className="sidebar-caption" aria-expanded={shown} onClick={toggle} disabled={hasActive}>
        <span>{title}</span>
        {!shown && <span className="nav-count">{pages.length}</span>}
        <svg className="nav-chevron" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      </button>
      <nav className="tool-nav" aria-label={title}>
        {pages.map(key => <NavItem key={key} page={key} />)}
      </nav>
    </div>
  );
}

export function Sidebar() {
  return (
    <aside className="sidebar">
      <a className="brand" href="./" aria-label="Hisobla bosh sahifa">
        <img className="brand-mark" src="avatar.svg" alt="" width="35" height="35" />
        <span>hisobla<span className="brand-dot">.</span></span>
      </a>
      <div className="sidebar-navs">
        <NavGroup id="main" title="Asosiy" pages={SITE_NAV} />
        <NavGroup id="finance" title="Moliya" pages={FINANCE_PAGES} />
        <nav className="tool-nav nav-settings" aria-label="Boshqa">
          <NavItem page="business" />
          <NavItem page="settings" />
        </nav>
      </div>
      <div className="sidebar-bottom">
        <div className="sidebar-note">
          <span className="note-icon"><Emoji name="sparkles" anim="twinkle" size="22px" /></span>
          <p>Hisob-kitoblar<br />endi ancha oson.</p>
          <span className="note-spark spark-one" />
          <span className="note-spark spark-two" />
        </div>
        <div className="sidebar-footer">Sodda. Tez. Aniq.</div>
      </div>
    </aside>
  );
}

/* ---------- Yuqori panel ---------- */
const isAndroid = /Android/i.test(navigator.userAgent);
const isApple = /iPhone|iPad|iPod/i.test(navigator.userAgent);

export function Topbar() {
  const { page, goBack, openThemes } = useApp();
  return (
    <header className="topbar">
      {IS_APP && SUB_PAGES.includes(page) && (
        <button type="button" className="app-back" aria-label="Orqaga" onClick={goBack}>
          <Svg><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></Svg>
        </button>
      )}
      <div className="breadcrumb">
        <span>Asosiy</span><span className="crumb-sep">/</span><strong>{PAGES[page].title}</strong>
      </div>
      <div className="topbar-right">
        <span className="online-indicator"><span /> Bepul va qulay</span>
        {!isApple && (
          <a className="app-link" href={APK_URL} rel="noopener">
            <Svg size={15}><path d="M7.5 9.5h9v8.2a1.3 1.3 0 0 1-1.3 1.3H8.8a1.3 1.3 0 0 1-1.3-1.3V9.5ZM7.6 8.3a4.4 4.4 0 0 1 8.8 0H7.6Z" fill="currentColor" /></Svg>
            <span>Android ilova</span>
          </a>
        )}
        <button type="button" className="theme-toggle" aria-label="Rang mavzusini tanlash" title="Rang mavzusi" onClick={openThemes}>
          <svg className="icon-moon" viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" /></svg>
          <svg className="icon-sun" viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.9" /><path d="M12 2.5v2.2M12 19.3v2.2M4.2 4.2l1.6 1.6M18.2 18.2l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.2 19.8l1.6-1.6M18.2 5.8l1.6-1.6" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" /></svg>
        </button>
      </div>
    </header>
  );
}

/* ---------- Ilova: pastki tablar ---------- */
const TABS = [["home", "Asosiy"], ["calculator", "Hisob"], ["fractions", "Kasrlar"], ["roots", "Ildizlar"], ["settings", "Sozlamalar"]];

export function TabBar() {
  const { page, navigate } = useApp();
  const index = TABS.findIndex(([key]) => page === key || (key === "home" && SUB_PAGES.includes(page)));
  return (
    <nav className="app-tabbar" aria-label="Bo'limlar">
      <span className={`tab-pill${index < 0 ? " hidden" : ""}`} style={{ "--i": Math.max(index, 0) }} aria-hidden="true" />
      {TABS.map(([key, label]) => {
        const active = page === key || (key === "home" && SUB_PAGES.includes(page));
        return (
          <button key={key} type="button" className={`tab-btn${active ? " active" : ""}`}
            aria-current={active ? "page" : undefined} onClick={() => navigate(key)}>
            <span className="tab-icon"><Icon name={key} /></span>
            <span>{label}</span>
          </button>
        );
      })}
    </nav>
  );
}

/* ---------- Sayt (telefonda): "Ilovani yuklab oling" paneli ---------- */
export function AppBanner() {
  const { toast } = useApp();
  const recentlyClosed = Date.now() - Number(read(KEYS.banner) || 0) < 3 * 864e5;
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (IS_APP || recentlyClosed || !(isAndroid || isApple)) return;
    const timer = setTimeout(() => setVisible(true), 700);
    return () => clearTimeout(timer);
  }, [recentlyClosed]);

  if (!visible) return null;
  const close = () => { write(KEYS.banner, String(Date.now())); setVisible(false); };
  return (
    <div className="app-banner show" role="dialog" aria-label="Hisobla ilovasi">
      <img src="avatar.svg" alt="" width="46" height="46" />
      <div className="app-banner-text">
        <strong>Hisobla ilovasi</strong>
        <span>{isAndroid ? "Tezroq ochiladi, internetsiz ham ishlaydi" : "Bosh ekranga qo'shing — ilova kabi ishlaydi"}</span>
      </div>
      {isAndroid
        ? <a className="app-banner-button" href={APK_URL} rel="noopener" onClick={() => { toast("APK yuklanmoqda. Yuklangach faylni oching va \"O'rnatish\"ni bosing."); close(); }}>Yuklab olish</a>
        : <button type="button" className="app-banner-button" onClick={() => toast("Safari'da \"Ulashish\" (□↑) tugmasini bosing va \"Bosh ekranga qo'shish\"ni tanlang.")}>Qanday?</button>}
      <button type="button" className="app-banner-close" aria-label="Yopish" onClick={close}>×</button>
    </div>
  );
}

/* Moliya sahifalaridan "Hisobla Biznes"ga taklif */
export function BusinessCta() {
  const { navigate } = useApp();
  return (
    <button type="button" className="practice-cta business-cta" onClick={() => navigate("business")}>
      <span className="cta-icon"><Icon name="business" size={26} /></span>
      <span className="cta-text">
        <strong>Muddatlarni Telegram'da eslatib turaylikmi?</strong>
        <small>Hisobla Biznes — buxgalter va tadbirkorlar uchun</small>
      </span>
      <span className="cta-arrow" aria-hidden="true">›</span>
    </button>
  );
}

export function Footer() {
  return (
    <footer className="main-footer">
      <span>© 2026 hisobla. Oson hisoblang.</span>
      <span><span className="footer-dot" /> Barcha hisob-kitoblar qurilmangizda bajariladi</span>
    </footer>
  );
}
