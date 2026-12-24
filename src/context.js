import { createContext, useContext } from "react";
import { PAGES, FINANCE_PAGES, MATH_PAGES, SUB_PAGES, SITE_DOMAIN, pagePath } from "./pages.js";

/* Butun ilova bo'ylab umumiy holat: sahifa, sozlamalar, tarix, mashq natijalari, xabarlar */
export const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

/* Android ilova ichidami yoki o'rnatilgan PWA — index.html dagi skript belgilaydi */
export const IS_APP = document.documentElement.classList.contains("app-mode");
export const NATIVE = window.HisoblaNative || null;
export const APP_VERSION = (navigator.userAgent.match(/HisoblaApp\/([\d.]+)/) || [])[1] || null;
/* Saytning manzili src/pages.js dagi SITE_DOMAIN da yoziladi */
export const SITE_URL = SITE_DOMAIN || (!IS_APP && /^https?:/.test(location.protocol) ? location.origin + location.pathname.replace(/[^/]*$/, "") : "");
export const APK_URL = "https://github.com/Javohir877/hisobla/releases/latest/download/hisobla.apk";

/* Saytning ildiz manzili ("/" yoki "/hisobla/") — <base> dan. Ilovada manzil o'zgarmaydi, faqat #bo'lim almashadi. */
export const BASE = new URL(".", document.baseURI).pathname;
export const pageUrl = key => (IS_APP ? `${location.pathname}${location.search}#${key}` : BASE + pagePath(key));

export { PAGES, FINANCE_PAGES, MATH_PAGES, SUB_PAGES };
