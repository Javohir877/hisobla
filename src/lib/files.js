/* Fayl saqlash va PDF: brauzerda — odatdagi yo'l, Android ilovada — ilovaning o'zi orqali */
import { NATIVE } from "../context.js";

const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const OLD_APP = "Buning uchun ilovani yangilang: Sozlamalar → Yangilanishni tekshirish.";

/* Xato bo'lsa matn qaytaradi, aks holda bo'sh */
export function saveXlsx(bytes, name) {
  if (NATIVE) {
    if (!NATIVE.saveFile) return OLD_APP;
    let binary = "";
    for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    NATIVE.saveFile(btoa(binary), `${name}.xlsx`, XLSX);
    return "";
  }
  const url = URL.createObjectURL(new Blob([bytes], { type: XLSX }));
  const a = document.createElement("a");
  a.href = url; a.download = `${name}.xlsx`;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  return "";
}

export function printDocument(name) {
  if (NATIVE) {
    if (!NATIVE.printPage) return OLD_APP;
    NATIVE.printPage(name);
    return "";
  }
  // Brauzer PDF fayl nomini sahifa sarlavhasidan oladi
  const title = document.title;
  addEventListener("afterprint", () => { document.title = title; }, { once: true });
  document.title = name;
  window.print();
  return "";
}

/* Logotip: kichraytirilgan PNG (data URL). Xotira chegarasi uchun 300×100 dan oshmaydi */
export async function readLogo(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, 300 / img.naturalWidth, 100 / img.naturalHeight);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * k)); canvas.height = Math.max(1, Math.round(img.naturalHeight * k));
    canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
    return { url: canvas.toDataURL("image/png"), width: canvas.width, height: canvas.height };
  } finally {
    URL.revokeObjectURL(url);
  }
}
export const logoForXlsx = logo => logo && {
  bytes: Uint8Array.from(atob(logo.url.split(",")[1]), c => c.charCodeAt(0)), width: Math.round(logo.width * 0.7), height: Math.round(logo.height * 0.7)
};
