"use client";

/**
 * The digital reporter card as a file (PNG / PDF) with a QR code to the
 * public check page. Drawn on a canvas by the browser so Hindi names are
 * shaped correctly, then wrapped into a card-sized PDF.
 */

export interface CardData {
  name: string;
  place: string;
  cardNo: string;
  /** Date text as it should be printed, e.g. "14 जन॰ 2027". */
  validTill: string;
  code: string;
}

/** Public address of the site. Set NEXT_PUBLIC_SITE_URL once the domain is live. */
export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || window.location.origin).replace(/\/+$/, "");
}

export function verifyUrl(code: string) {
  return `${siteUrl()}/verify/${code}`;
}

export const isLocalSiteUrl = () => /\/\/(localhost|127\.0\.0\.1|\[::1\])(:|$|\/)/.test(siteUrl());

export async function qrDataUrl(text: string, size = 240) {
  const QR = (await import("qrcode")).default;
  return QR.toDataURL(text, { width: size, margin: 1, errorCorrectionLevel: "M", color: { dark: "#090f24", light: "#ffffff" } });
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/** Font family the page uses for a language (fonts follow the `lang` attribute). */
async function fontFor(lang: "hi" | "en", sample: string) {
  const probe = document.createElement("span");
  probe.lang = lang;
  probe.style.position = "absolute";
  probe.style.visibility = "hidden";
  document.body.appendChild(probe);
  const family = getComputedStyle(probe).fontFamily;
  probe.remove();
  try {
    await document.fonts.load(`700 40px ${family}`, sample);
  } catch {
    /* fall back to whatever is loaded */
  }
  return family;
}

const W = 1012; // 85.6 × 54 mm at ~300 dpi
const H = 638;

/** Draws the card and returns the canvas. */
export async function drawCard(d: CardData): Promise<HTMLCanvasElement> {
  const [hi, en, logo, qr] = await Promise.all([
    fontFor("hi", d.name + d.place + "रिपोर्टर कार्ड"),
    fontFor("en", "PRESS AST-0123456789"),
    loadImage("/brand/astra-logo.png"),
    qrDataUrl(verifyUrl(d.code), 260).then(loadImage),
  ]);

  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;

  // Background: cinematic navy with a soft glow.
  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#090f24");
  bg.addColorStop(0.55, "#142B58");
  bg.addColorStop(1, "#3a1220");
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  const glow = g.createRadialGradient(W * 0.85, H * 0.1, 10, W * 0.85, H * 0.1, W * 0.6);
  glow.addColorStop(0, "rgba(240,100,17,0.28)");
  glow.addColorStop(1, "rgba(240,100,17,0)");
  g.fillStyle = glow;
  g.fillRect(0, 0, W, H);

  // Brand stripe.
  const stripe = g.createLinearGradient(0, 0, W, 0);
  stripe.addColorStop(0, "#D72909");
  stripe.addColorStop(0.5, "#F06411");
  stripe.addColorStop(1, "#EAA240");
  g.fillStyle = stripe;
  g.fillRect(0, 0, W, 14);

  // Logo.
  const logoH = 120;
  g.drawImage(logo, 48, 44, (logo.width / logo.height) * logoH, logoH);

  // PRESS / card label.
  g.textAlign = "right";
  g.fillStyle = "#EAA240";
  g.font = `700 30px ${en}`;
  g.letterSpacing = "10px";
  g.fillText("PRESS", W - 40, 84);
  g.letterSpacing = "0px";
  g.fillStyle = "rgba(255,255,255,0.75)";
  g.font = `500 24px ${hi}`;
  g.fillText("रिपोर्टर कार्ड · Reporter card", W - 48, 120);

  // Initials badge.
  const initials = d.name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join("");
  g.fillStyle = "rgba(255,255,255,0.10)";
  g.strokeStyle = "rgba(255,255,255,0.35)";
  g.lineWidth = 3;
  g.beginPath();
  g.roundRect(48, 300, 150, 150, 18);
  g.fill();
  g.stroke();
  g.fillStyle = "#ffffff";
  g.textAlign = "center";
  g.font = `700 60px ${hi}`;
  g.fillText(initials, 123, 395);

  // Name, place, card number.
  g.textAlign = "left";
  const textX = 228;
  const maxW = W - textX - 330;
  let size = 52;
  g.font = `700 ${size}px ${hi}`;
  while (g.measureText(d.name).width > maxW && size > 30) g.font = `700 ${(size -= 2)}px ${hi}`;
  g.fillStyle = "#ffffff";
  g.fillText(d.name, textX, 350);
  g.fillStyle = "rgba(255,255,255,0.78)";
  g.font = `500 28px ${hi}`;
  g.fillText(`रिपोर्टर · ${d.place}`, textX, 396);
  g.fillStyle = "#ffffff";
  g.font = `600 32px ${en}`;
  g.letterSpacing = "3px";
  g.fillText(d.cardNo, textX, 446);
  g.letterSpacing = "0px";

  // Validity.
  g.fillStyle = "rgba(255,255,255,0.6)";
  g.font = `500 22px ${hi}`;
  g.fillText("मान्य तिथि · Valid till", 48, 540);
  g.fillStyle = "#ffffff";
  g.font = `700 30px ${hi}`;
  g.fillText(d.validTill, 48, 580);

  // QR on a white tile.
  const q = 236;
  const qx = W - q - 48;
  const qy = 250;
  g.fillStyle = "#ffffff";
  g.beginPath();
  g.roundRect(qx - 12, qy - 12, q + 24, q + 24, 16);
  g.fill();
  g.drawImage(qr, qx, qy, q, q);
  g.fillStyle = "rgba(255,255,255,0.8)";
  g.textAlign = "center";
  g.font = `500 22px ${hi}`;
  g.fillText("स्कैन करके जाँचें · Scan to verify", qx + q / 2, qy + q + 50);

  return c;
}

function save(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

const toPng = (c: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error("png"))), "image/png"));

export async function downloadCardPng(d: CardData) {
  save(await toPng(await drawCard(d)), `astra-reporter-card-${d.cardNo}.png`);
}

/** Card-sized PDF (85.6 × 54 mm) holding the card image. */
export async function downloadCardPdf(d: CardData) {
  const [{ PDFDocument }, png] = await Promise.all([import("pdf-lib"), drawCard(d).then(toPng)]);
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Astra News Network — Reporter card ${d.cardNo}`);
  pdf.setCreator("Astra News Network");
  const mm = 72 / 25.4;
  const page = pdf.addPage([85.6 * mm, 54 * mm]);
  const img = await pdf.embedPng(await png.arrayBuffer());
  page.drawImage(img, { x: 0, y: 0, width: page.getWidth(), height: page.getHeight() });
  const bytes = await pdf.save();
  save(new Blob([bytes as BlobPart], { type: "application/pdf" }), `astra-reporter-card-${d.cardNo}.pdf`);
}
