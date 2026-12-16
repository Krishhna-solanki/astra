/**
 * Demo e-paper (shown when the database is not connected). The sample PDF is
 * made by scripts/make-demo-epaper.mjs; real editions are uploaded from the
 * admin panel to Cloudinary.
 */
export const DEMO_EPAPER = {
  pdfUrl: "/demo/epaper-sample.pdf",
  pages: 4,
  editions: [
    { date: "2026-12-05", hi: "शनिवार का संस्करण (डेमो)", en: "Saturday edition (demo)" },
    { date: "2026-12-04", hi: "शुक्रवार का संस्करण (डेमो)", en: "Friday edition (demo)" },
  ],
} as const;
