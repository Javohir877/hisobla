/* Sahifalar ro'yxati: brauzer ham, yig'ish skripti (scripts/pages.mjs) ham shu yerdan oladi.
   slug — saytdagi manzil (/kredit/), seo — Google'da ko'rinadigan sarlavha. */
export const SITE_DOMAIN = "https://hisobla-uz.pages.dev/";

export const PAGES = {
  home: { slug: "asosiy", hidden: true, title: "Hisobla", desc: "Barcha hisob-kitoblar bir joyda." },
  calculator: { slug: "", seo: "Hisobla — universal kalkulyator", title: "Kalkulyator", desc: "Kundalik va murakkab hisob-kitoblar uchun. Kasrlar aniq hisoblanadi." },
  fractions: { slug: "kasrlar", seo: "Kasrlar kalkulyatori — yechimi bilan", title: "Kasrlar", desc: "Oddiy kasrlar ustida amallar — bosqichma-bosqich tushuntirish bilan." },
  roots: { slug: "ildizlar", seo: "Ildizlarni soddalashtirish — yechimi bilan", title: "Ildizlar", desc: "Ildizlarni soddalashtirish, qo'shish, ko'paytirish va maxrajni ildizdan qutqarish — qadam-baqadam." },
  equations: { slug: "tenglamalar", seo: "Kvadrat va kub tenglama yechish — onlayn", title: "Tenglamalar", desc: "Kvadrat va kub tenglamalar, tenglamalar sistemasi — aniq javob va yechim qadamlari bilan." },
  inequalities: { slug: "tengsizliklar", seo: "Tengsizliklarni yechish — intervallar usuli", title: "Tengsizliklar", desc: "Chiziqli, kvadrat, kasr-ratsional, modulli va ildizli tengsizliklar — intervallar usuli va ishoralar o'qi bilan." },
  matrix: { slug: "matritsalar", seo: "Matritsa kalkulyatori: determinant va teskari matritsa", title: "Matritsalar", desc: "Determinant, teskari matritsa, ko'paytma, rang va daraja — aniq kasrlar bilan." },
  calculus: { slug: "hosila-integral", seo: "Hosila va integral kalkulyatori", title: "Hosila va integral", desc: "Funksiyaning hosilasi, aniq integrali, nollari, ekstremumlari va grafigi." },
  numbers: { slug: "sonlar", seo: "EKUB, EKUK va tub ko'paytuvchilar kalkulyatori", title: "Sonlar nazariyasi", desc: "Katta sonlarni tub ko'paytuvchilarga ajratish, EKUB/EKUK, kombinatorika, sanoq sistemalari." },
  stats: { slug: "statistika", seo: "Statistika kalkulyatori: o'rtacha, mediana, dispersiya", title: "Statistika", desc: "O'rtacha, mediana, moda, standart chetlanish, kvartillar va chastotalar." },
  converter: { slug: "konvertor", seo: "O'lchov birliklari konvertori", title: "Konvertor", desc: "Uzunlik, og'irlik, harorat va boshqa birliklarni o'tkazing." },
  percent: { slug: "foiz", seo: "Foiz kalkulyatori — onlayn", title: "Foiz kalkulyatori", desc: "Foizni hisoblang yoki qiymatdagi o'zgarishni toping." },
  bmi: { slug: "bmi", seo: "Tana massasi indeksi (BMI) kalkulyatori", title: "Tana massasi (BMI)", desc: "Bo'yingiz va vazningizga qarab tana massasi indeksini hisoblang." },
  loan: { slug: "kredit", seo: "Kredit kalkulyatori: annuitet va differensial to'lov", title: "Kredit kalkulyatori", desc: "Annuitet va differensialni solishtiring, to'lov jadvalini oling, muddatidan oldin to'lashni hisoblang." },
  deposit: { slug: "depozit", seo: "Depozit (omonat) kalkulyatori", title: "Depozit kalkulyatori", desc: "Oddiy va murakkab foiz, kapitalizatsiya va har oy qo'shib borish." },
  currency: { slug: "valyuta", seo: "Markaziy bank valyuta kurslari va konvertor", title: "Valyuta kurslari", desc: "Markaziy bankning rasmiy kurslari, konvertor va kurs tarixi." },
  salary: { slug: "ish-haqi", seo: "Ish haqi kalkulyatori: qo'lga qancha tegadi", title: "Ish haqi kalkulyatori", desc: "Hisoblangan oylikdan qo'lga tegadigan summa: JShDS, INPS, ijtimoiy soliq." },
  taxes: { slug: "qqs", seo: "QQS kalkulyatori, aylanma va foyda solig'i", title: "Soliq kalkulyatorlari", desc: "QQS, aylanmadan olinadigan soliq va foyda solig'i." },
  taxcal: { slug: "soliq-kalendari", seo: "Soliq kalendari: hisobot topshirish muddatlari", title: "Soliq kalendari", desc: "Hisobot topshirish muddatlari va yaqinlashayotgan sanalar." },
  scoring: { slug: "scoring", seo: "Kredit scoring va qarz yuki (DTI) kalkulyatori", title: "Kredit scoring", desc: "Daromad, qarz yuki va kredit tarixi bo'yicha o'quv modeli." },
  analysis: { slug: "moliyaviy-tahlil", seo: "Moliyaviy tahlil: likvidlik va rentabellik koeffitsientlari", title: "Moliyaviy tahlil", desc: "Balans raqamlaridan likvidlik, rentabellik va aylanuvchanlik koeffitsientlari." },
  business: { slug: "biznes", seo: "Hisobla Biznes — buxgalterlar uchun soliq eslatmalari", title: "Hisobla Biznes", desc: "Buxgalter va tadbirkorlar uchun: soliq muddatlari Telegram'da, hamma firmalar bitta ro'yxatda." },
  settings: { slug: "sozlamalar", hidden: true, title: "Sozlamalar", desc: "Ilovani o'zingizga moslang." }
};

/* "Orqaga" tugmasi bilan ochiladigan sahifalar (ilovada Asosiy sahifadan) */
export const FINANCE_PAGES = ["loan", "deposit", "currency", "salary", "taxes", "taxcal", "scoring", "analysis"];
export const MATH_PAGES = ["equations", "inequalities", "matrix", "calculus", "numbers", "stats"];
export const SUB_PAGES = [...MATH_PAGES, "converter", "percent", "bmi", ...FINANCE_PAGES, "business"];

export const seoTitle = key => {
  const t = PAGES[key].seo || PAGES[key].title;
  return t.startsWith("Hisobla") ? t : `${t} | Hisobla`;
};
export const pagePath = key => (PAGES[key].slug ? `${PAGES[key].slug}/` : "");

/* Manzildan sahifa: eski havolalar (#loan) ham, yangilari (/kredit/) ham ishlaydi. Topilmasa — null */
export function routeFrom(pathname, hash, base) {
  const h = hash.replace(/^#/, "");
  if (h === "practice") return { page: "fractions", tab: "practice" };
  if (/^kod-/i.test(h)) return { page: "business" }; // Telegram botdan kirish havolasi
  if (Object.hasOwn(PAGES, h)) return { page: h };
  // "#kredit" — oflayn holatda service worker shunday yo'naltiradi
  const slug = h || (pathname.startsWith(base) ? pathname.slice(base.length) : "").replace(/\/?(index\.html)?$/, "");
  if (!slug) return null;
  const key = Object.keys(PAGES).find(k => PAGES[k].slug === slug);
  return key ? { page: key } : null;
}
