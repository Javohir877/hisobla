# Hisobla — universal kalkulyator

Ilmiy kalkulyator, **kasrlar bosqichma-bosqich yechim bilan**, o'lchov konvertori, foiz, BMI va kredit kalkulyatorlari.

- 🌐 Sayt: https://hisobla-uz.pages.dev/
- 📱 Android ilova (APK): https://github.com/Javohir877/hisobla/releases/latest/download/hisobla.apk
  — o'rnatilgandan keyin ilovaning o'zi yangi versiya chiqqanini xabar qiladi va yangilaydi.

## Imkoniyatlar
- Kasrlar aniq hisoblanadi (BigInt): `1/2 + 1/3 = 5/6`, `0,1 + 0,2 = 0,3`, davriy kasrlar `0,(3)`
- Kasrlar bo'limi: amallar, qisqartirish (EKUB, Yevklid), o'nli ⇄ oddiy, taqqoslash va mashq
- Matematika: kvadrat/kub tenglamalar va sistemalar (aniq ildizlar, qadamlar), tengsizliklar (intervallar usuli), matritsalar (det, A⁻¹, A·B, rang),
  simvolik hosila, aniq integral, nollar va ekstremumlar, katta sonlarni tub ko'paytuvchilarga ajratish, EKUB/EKUK, n!, C(n,k), sanoq sistemalari, statistika
- Moliya: kredit (annuitet/differensial, jadval, muddatidan oldin to'lash), depozit, valyuta kurslari (cbu.uz API),
  ish haqi (JShDS, INPS, ijtimoiy soliq), QQS / aylanma / foyda solig'i, soliq kalendari, kredit scoring (demo), moliyaviy tahlil
- 10 ta rang mavzusi, telefonga moslashgan, internetsiz ishlaydi (valyuta kurslaridan tashqari)

## Tuzilishi (React + Vite)
```
src/
  main.jsx, App.jsx        — kirish nuqtasi, navigatsiya, umumiy holat
  pages.js                 — sahifalar ro'yxati va manzillari
  context.js               — umumiy kontekst
  pages/                   — Home, Calculator, Fractions, Roots, Tools (Konvertor, Foiz, BMI), Settings
  pages/math/              — Tenglamalar, Matritsalar, Hosila va integral, Sonlar nazariyasi, Statistika
  pages/finance/           — Kredit, Depozit, Valyuta, Ish haqi, Soliqlar, Soliq kalendari, Scoring, Tahlil
  components/              — Layout (yon menyu, panellar), Sheet, ThemeGrid, FractionInput, UpdateNotice
  lib/algebra.js, symbolic.js — tenglamalar, matritsalar, sonlar, statistika; hosila va integral
  lib/finance.js           — moliyaviy hisoblar va soliq stavkalari (tests/finance.test.js)
  lib/math-core.js         — aniq kasr arifmetikasi va ifoda tahlili (React'dan mustaqil)
  lib/fractions.jsx        — kasr yechimlari qadamlari
  styles/app.css           — barcha ko'rinish, mavzular va animatsiyalar
public/                    — ikonkalar, manifest, service worker
android/                   — Android ilova (WebView + yangilanishni o'rnatish)
tests/                     — hisoblash yadrosi testlari
```

## Ishga tushirish
```bash
npm install
npm run dev     # http://localhost:5173  (ilova ko'rinishi: ?app=1)
npm test        # hisoblash testlari
npm run build   # dist/ — sayt va APK uchun
```

GitHub'ga yuklanganda sayt (`pages.yml`) va APK (`android.yml`) avtomatik yig'iladi.

## Manzillar, hisoblagich va "Hisobla Biznes"
- `src/pages.js` — sahifalar, manzillari (`/kredit/`) va Google sarlavhalari; `scripts/pages.mjs` har biri uchun alohida sahifa, `sitemap.xml` va `robots.txt` yaratadi
- `functions/api/` — Cloudflare Pages Functions: `hit` (tashrif soni), `lead` (ro'yxat). Baza: D1 `hisobla`, jadvallar `migrations/` da
- Hisoblagich IP, cookie yoki kiritilgan sonlarni saqlamaydi — faqat kun, sahifa va manba bo'yicha yig'indi
- Havolaga `?from=guruh1` qo'shilsa, statistikada `havola:guruh1` bo'lib chiqadi

- Kabinet: `functions/api/cabinet.js` (kirish, firmalar), `src/components/Cabinet.jsx`; umumiy qoidalar `src/lib/firms.js`
- Oylik hisobi: `src/lib/payroll.js` (hisob), `src/lib/xlsx.js` (Excel yozuvchi), `src/components/Payroll.jsx` (oyna va PDF varag'i). Xodimlar ma'lumoti faqat qurilmada
- Telegram bot: `bot/` — alohida Cloudflare Worker (`hisobla-bot`), Durable Object budilnigi bilan har 5 daqiqada ishlaydi (tekshirish: `/holat`), eslatmani 9:00 dan keyin yuboradi.
  Token kiritilgach bot o'zini o'zi ulaydi, kabinet saytda shundan keyin ko'rinadi

```bash
npm run bot:token                                    # @BotFather bergan token
npm run bot:deploy                                   # botni yangilash
npm run stat                                        # tashriflar va ro'yxat
npx wrangler d1 migrations apply hisobla --remote   # yangi migratsiyani qo'llash
npm run build && npx wrangler pages dev             # API bilan mahalliy sinov
```

## Litsenziyalar

Emoji rasmlari (`public/emoji/`) — Google [Noto Emoji](https://github.com/googlefonts/noto-emoji), Apache 2.0 litsenziyasi.
