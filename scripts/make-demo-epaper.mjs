// Builds public/demo/epaper-sample.pdf — the sample e-paper used in demo mode.
// Run: node scripts/make-demo-epaper.mjs
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

const W = 595, H = 842; // A4 in points
const navy = rgb(0.035, 0.06, 0.14), flame = rgb(0.86, 0.2, 0.08), grey = rgb(0.55, 0.57, 0.62), light = rgb(0.9, 0.91, 0.93);

const doc = await PDFDocument.create();
doc.setTitle("Astra News Network — sample e-paper (demo)");
const bold = await doc.embedFont(StandardFonts.TimesRomanBold);
const regular = await doc.embedFont(StandardFonts.Helvetica);
const logo = await doc.embedJpg(readFileSync(new URL("../public/brand/astra-logo-cinematic.jpg", import.meta.url)));
const PAGES = 4;

for (let n = 1; n <= PAGES; n++) {
  const page = doc.addPage([W, H]);
  // masthead
  page.drawRectangle({ x: 0, y: H - 120, width: W, height: 120, color: navy });
  const lw = 100, lh = 100;
  page.drawImage(logo, { x: 40, y: H - 60 - lh / 2 + 2, width: lw, height: lh });
  page.drawText("ASTRA NEWS NETWORK", { x: 170, y: H - 58, size: 26, font: bold, color: rgb(1, 1, 1) });
  page.drawText(`SAMPLE E-PAPER FOR THE DEMO  ·  PAGE ${n} OF ${PAGES}`, { x: 170, y: H - 84, size: 10, font: regular, color: rgb(1, 0.75, 0.6) });
  page.drawRectangle({ x: 0, y: H - 124, width: W, height: 4, color: flame });

  // headline + placeholder columns
  page.drawText(n === 1 ? "Your printed edition appears here" : `Page ${n}`, { x: 32, y: H - 175, size: 28, font: bold, color: navy });
  page.drawText("Upload the day's PDF from the admin panel (E-paper). Readers see every page here.", { x: 32, y: H - 200, size: 11, font: regular, color: grey });
  const colW = (W - 64 - 2 * 16) / 3;
  for (let c = 0; c < 3; c++) {
    const x = 32 + c * (colW + 16);
    if (c === 0) page.drawRectangle({ x, y: H - 380, width: colW * 2 + 16, height: 150, color: light });
    for (let l = 0; l < 30; l++) {
      const y = H - 400 - l * 13;
      const w = l % 7 === 6 ? colW * 0.6 : colW;
      page.drawRectangle({ x, y, width: w, height: 5, color: light });
    }
  }
  page.drawText("astra news network  ·  demo", { x: 32, y: 24, size: 9, font: regular, color: grey });
  page.drawText(String(n), { x: W - 40, y: 24, size: 9, font: regular, color: grey });
}

mkdirSync(new URL("../public/demo/", import.meta.url), { recursive: true });
writeFileSync(new URL("../public/demo/epaper-sample.pdf", import.meta.url), await doc.save());
console.log("public/demo/epaper-sample.pdf written");
