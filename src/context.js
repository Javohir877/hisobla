import { createContext, useContext } from "react";

/* Butun ilova bo'ylab umumiy holat: sahifa, sozlamalar, tarix, mashq natijalari, xabarlar */
export const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

/* Android ilova ichidami yoki o'rnatilgan PWA — index.html dagi skript belgilaydi */
export const IS_APP = document.documentElement.classList.contains("app-mode");
export const NATIVE = window.HisoblaNative || null;
export const APP_VERSION = (navigator.userAgent.match(/HisoblaApp\/([\d.]+)/) || [])[1] || null;
/* Saytning manzili: yangi hostingdagi domen shu yerga yoziladi. Bo'sh bo'lsa — saytda joriy manzil,
   ilovada esa "Saytni ochish" va "Ulashish" ko'rsatilmaydi. */
const SITE_DOMAIN = "https://hisobla-uz.pages.dev/";
export const SITE_URL = SITE_DOMAIN || (!IS_APP && /^https?:/.test(location.protocol) ? location.origin + location.pathname.replace(/[^/]*$/, "") : "");
export const APK_URL = "https://github.com/Javohir877/hisobla/releases/latest/download/hisobla.apk";

export const PAGES = {
  home: { title: "Hisobla", desc: "Barcha hisob-kitoblar bir joyda." },
  calculator: { title: "Kalkulyator", desc: "Kundalik va murakkab hisob-kitoblar uchun. Kasrlar aniq hisoblanadi." },
  fractions: { title: "Kasrlar", desc: "Oddiy kasrlar ustida amallar — bosqichma-bosqich tushuntirish bilan." },
  roots: { title: "Ildizlar", desc: "Ildizlarni soddalashtirish, qo'shish, ko'paytirish va maxrajni ildizdan qutqarish — qadam-baqadam." },
  equations: { title: "Tenglamalar", desc: "Kvadrat va kub tenglamalar, tenglamalar sistemasi — aniq javob va yechim qadamlari bilan." },
  inequalities: { title: "Tengsizliklar", desc: "Chiziqli, kvadrat, kasr-ratsional, modulli va ildizli tengsizliklar — intervallar usuli va ishoralar o'qi bilan." },
  matrix: { title: "Matritsalar", desc: "Determinant, teskari matritsa, ko'paytma, rang va daraja — aniq kasrlar bilan." },
  calculus: { title: "Hosila va integral", desc: "Funksiyaning hosilasi, aniq integrali, nollari, ekstremumlari va grafigi." },
  numbers: { title: "Sonlar nazariyasi", desc: "Katta sonlarni tub ko'paytuvchilarga ajratish, EKUB/EKUK, kombinatorika, sanoq sistemalari." },
  stats: { title: "Statistika", desc: "O'rtacha, mediana, moda, standart chetlanish, kvartillar va chastotalar." },
  converter: { title: "Konvertor", desc: "Uzunlik, og'irlik, harorat va boshqa birliklarni o'tkazing." },
  percent: { title: "Foiz kalkulyatori", desc: "Foizni hisoblang yoki qiymatdagi o'zgarishni toping." },
  bmi: { title: "Tana massasi (BMI)", desc: "Bo'yingiz va vazningizga qarab tana massasi indeksini hisoblang." },
  loan: { title: "Kredit kalkulyatori", desc: "Annuitet va differensialni solishtiring, to'lov jadvalini oling, muddatidan oldin to'lashni hisoblang." },
  deposit: { title: "Depozit kalkulyatori", desc: "Oddiy va murakkab foiz, kapitalizatsiya va har oy qo'shib borish." },
  currency: { title: "Valyuta kurslari", desc: "Markaziy bankning rasmiy kurslari, konvertor va kurs tarixi." },
  salary: { title: "Ish haqi kalkulyatori", desc: "Hisoblangan oylikdan qo'lga tegadigan summa: JShDS, INPS, ijtimoiy soliq." },
  taxes: { title: "Soliq kalkulyatorlari", desc: "QQS, aylanmadan olinadigan soliq va foyda solig'i." },
  taxcal: { title: "Soliq kalendari", desc: "Hisobot topshirish muddatlari va yaqinlashayotgan sanalar." },
  scoring: { title: "Kredit scoring", desc: "Daromad, qarz yuki va kredit tarixi bo'yicha o'quv modeli." },
  analysis: { title: "Moliyaviy tahlil", desc: "Balans raqamlaridan likvidlik, rentabellik va aylanuvchanlik koeffitsientlari." },
  settings: { title: "Sozlamalar", desc: "Ilovani o'zingizga moslang." }
};

/* Ilovada Asosiy sahifadan ochiladigan kichik vositalar ("orqaga" tugmasi bilan) */
export const FINANCE_PAGES = ["loan", "deposit", "currency", "salary", "taxes", "taxcal", "scoring", "analysis"];
export const MATH_PAGES = ["equations", "inequalities", "matrix", "calculus", "numbers", "stats"];
export const SUB_PAGES = [...MATH_PAGES, "converter", "percent", "bmi", ...FINANCE_PAGES];
