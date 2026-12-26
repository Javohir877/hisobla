/* Kichik .xlsx yozuvchi: bitta varaq, formulalar, ustun kengligi, birlashtirilgan kataklar va logotip.
   Fayl — siqilmagan ZIP ichidagi XML'lar, tashqi kutubxona kerak emas. */
const enc = new TextEncoder();
const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc32 = bytes => { let c = 0xffffffff; for (const b of bytes) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

export function zip(files) {
  const parts = [], central = [];
  let offset = 0;
  const header = (sig, extra, name, data, crc) => {
    const h = new DataView(new ArrayBuffer(sig === 0x04034b50 ? 30 : 46));
    let p = 0;
    const u16 = v => { h.setUint16(p, v, true); p += 2; }, u32 = v => { h.setUint32(p, v, true); p += 4; };
    u32(sig); if (extra) u16(20);
    u16(20); u16(0x0800); u16(0); u16(0); u16(0x5a21); // UTF-8 nomlar, siqilmagan, 2025-01-01
    u32(crc); u32(data.length); u32(data.length); u16(name.length); u16(0);
    if (extra) { u16(0); u16(0); u16(0); u32(0); u32(offset); }
    return new Uint8Array(h.buffer);
  };
  for (const [path, content] of Object.entries(files)) {
    const name = enc.encode(path), data = typeof content === "string" ? enc.encode(content) : content, crc = crc32(data);
    central.push(header(0x02014b50, true, name, data, crc), name);
    const local = header(0x04034b50, false, name, data, crc);
    parts.push(local, name, data);
    offset += local.length + name.length + data.length;
  }
  const size = central.reduce((s, x) => s + x.length, 0), n = Object.keys(files).length;
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, n, true); end.setUint16(10, n, true); end.setUint32(12, size, true); end.setUint32(16, offset, true);
  const all = [...parts, ...central, new Uint8Array(end.buffer)];
  const out = new Uint8Array(all.reduce((s, x) => s + x.length, 0));
  let at = 0;
  for (const x of all) { out.set(x, at); at += x.length; }
  return out;
}

// XML'da taqiqlangan boshqaruv belgilarini ham olib tashlaymiz
const esc = s => String(s).replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const colName = i => (i >= 26 ? colName(Math.floor(i / 26) - 1) : "") + String.fromCharCode(65 + (i % 26));

/* Uslublar: kataklarda { s: STYLE.x } */
export const STYLE = { text: 0, title: 1, head: 2, cell: 3, money: 4, totalText: 5, totalMoney: 6, center: 7, bold: 8, plainMoney: 9 };
const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0"/></numFmts>
<fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="15"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>
<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFDCE5FD"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF1F4FB"/></patternFill></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border>${["left", "right", "top", "bottom"].map(x => `<${x} style="thin"><color rgb="FFB8C0D4"/></${x}>`).join("")}<diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="10">${[
  [0, 0, 0, 0, ""], [0, 1, 0, 0, ""], [0, 2, 2, 1, '<alignment horizontal="center" vertical="center" wrapText="1"/>'],
  [0, 0, 0, 1, '<alignment vertical="center" wrapText="1"/>'], [164, 0, 0, 1, '<alignment vertical="center"/>'],
  [0, 2, 3, 1, ""], [164, 2, 3, 1, ""], [0, 0, 0, 1, '<alignment horizontal="center" vertical="center"/>'], [0, 2, 0, 0, ""], [164, 2, 0, 0, ""]
].map(([n, f, fill, b, al]) => `<xf numFmtId="${n}" fontId="${f}" fillId="${fill}" borderId="${b}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"${al ? ` applyAlignment="1">${al}</xf>` : "/>"}`).join("")}</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;

function cellXml(cell, ref) {
  if (cell === null || cell === undefined) return "";
  const { v, f, s = 0 } = typeof cell === "object" ? cell : { v: cell };
  if (f) return `<c r="${ref}" s="${s}"><f>${esc(f)}</f><v>${v}</v></c>`;
  if (typeof v === "number") return `<c r="${ref}" s="${s}"><v>${v}</v></c>`;
  return v === undefined || v === "" ? `<c r="${ref}" s="${s}"/>` : `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`;
}

/* { name, rows: [[katak…]], widths, heights: {qator: pt}, merges: ["A1:C1"], repeatRow, image: {bytes, width, height} } → Uint8Array */
export function workbook({ name, rows, widths, heights = {}, merges = [], repeatRow, image }) {
  const NS = "http://schemas.openxmlformats.org", R = `${NS}/officeDocument/2006/relationships`, X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const rel = (id, type, target) => `<Relationship Id="${id}" Type="${R}/${type}" Target="${target}"/>`;
  const rels = body => `${X}<Relationships xmlns="${NS}/package/2006/relationships">${body}</Relationships>`;
  const type = "application/vnd.openxmlformats-officedocument";
  const sheet = name.replace(/[\\/?*[\]:']/g, " ").slice(0, 31);
  const files = {
    "[Content_Types].xml": `${X}<Types xmlns="${NS}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/xl/workbook.xml" ContentType="${type}.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${type}.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${type}.spreadsheetml.styles+xml"/>${image ? `<Override PartName="/xl/drawings/drawing1.xml" ContentType="${type}.drawing+xml"/>` : ""}</Types>`,
    "_rels/.rels": rels(rel("rId1", "officeDocument", "xl/workbook.xml")),
    "xl/workbook.xml": `${X}<workbook xmlns="${NS}/spreadsheetml/2006/main" xmlns:r="${R}"><sheets><sheet name="${esc(sheet)}" sheetId="1" r:id="rId1"/></sheets>${repeatRow ? `<definedNames><definedName name="_xlnm.Print_Titles" localSheetId="0">'${esc(sheet)}'!$${repeatRow}:$${repeatRow}</definedName></definedNames>` : ""}<calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`,
    "xl/_rels/workbook.xml.rels": rels(rel("rId1", "worksheet", "worksheets/sheet1.xml") + rel("rId2", "styles", "styles.xml")),
    "xl/styles.xml": STYLES,
    "xl/worksheets/sheet1.xml": `${X}<worksheet xmlns="${NS}/spreadsheetml/2006/main" xmlns:r="${R}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols><sheetData>${rows.map((row, r) => `<row r="${r + 1}"${heights[r + 1] ? ` ht="${heights[r + 1]}" customHeight="1"` : ""}>${row.map((c, i) => cellXml(c, colName(i) + (r + 1))).join("")}</row>`).join("")}</sheetData>${merges.length ? `<mergeCells count="${merges.length}">${merges.map(m => `<mergeCell ref="${m}"/>`).join("")}</mergeCells>` : ""}<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/>${image ? '<drawing r:id="rId1"/>' : ""}</worksheet>`
  };
  if (image) {
    const D = `${NS}/drawingml/2006`, px = 9525;
    files["xl/worksheets/_rels/sheet1.xml.rels"] = rels(rel("rId1", "drawing", "../drawings/drawing1.xml"));
    files["xl/drawings/_rels/drawing1.xml.rels"] = rels(rel("rId1", "image", "../media/logo.png"));
    files["xl/drawings/drawing1.xml"] = `${X}<xdr:wsDr xmlns:xdr="${D}/spreadsheetDrawing" xmlns:a="${D}/main"><xdr:oneCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:colOff>38100</xdr:colOff><xdr:row>0</xdr:row><xdr:rowOff>38100</xdr:rowOff></xdr:from><xdr:ext cx="${Math.round(image.width * px)}" cy="${Math.round(image.height * px)}"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="1" name="Logotip"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip xmlns:r="${R}" r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${Math.round(image.width * px)}" cy="${Math.round(image.height * px)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor></xdr:wsDr>`;
    files["xl/media/logo.png"] = image.bytes;
  }
  return zip(files);
}
