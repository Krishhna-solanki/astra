import { Inter, Mukta, Source_Serif_4 } from "next/font/google";

/* Shared by every root layout (public site and admin panel). */

/** Hindi UI + Hindi headlines. Covers Devanagari and Latin. */
const mukta = Mukta({
  subsets: ["devanagari", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-mukta",
  display: "swap",
});

/** English UI and body text. */
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

/** English headlines — editorial serif. */
const sourceSerif = Source_Serif_4({
  subsets: ["latin"],
  variable: "--font-source-serif",
  display: "swap",
});

/** Class names that expose the font CSS variables; put them on <html>. */
export const fontVariables = `${mukta.variable} ${inter.variable} ${sourceSerif.variable}`;
