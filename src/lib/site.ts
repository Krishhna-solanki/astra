/**
 * Site-wide settings. In Step 5 these move to the `site_settings` table so the
 * admin can edit them; until then they live here.
 *
 * Social links are left empty on purpose: icons render only for links that
 * are filled in, so there are no dead buttons.
 */
export const siteConfig = {
  name: "Astra News Network",
  /** Shown in the footer. Update yearly (or derive at build time in Step 9). */
  copyrightYear: 2026,
  nameHi: "अस्त्र न्यूज़ नेटवर्क",
  logo: {
    src: "/brand/astra-logo.png",
    width: 1412,
    height: 821,
  },
  /** Cinematic version (logo on its own dark artwork) — for dark brand moments,
   *  house ads and fallback thumbnails. Square 1536×1536. */
  cinematicLogo: {
    src: "/brand/astra-logo-cinematic.jpg",
    width: 1536,
    height: 1536,
  },
  social: {
    facebook: "",
    x: "",
    instagram: "",
    youtube: "",
    whatsapp: "",
  },
} as const;

export type SocialNetwork = keyof typeof siteConfig.social;
