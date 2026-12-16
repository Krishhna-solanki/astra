/**
 * Site-wide settings. In Step 5 these move to the `site_settings` table so the
 * admin can edit them; until then they live here.
 *
 * Social links are left empty on purpose: icons render only for links that
 * are filled in, so there are no dead buttons.
 */
export const siteConfig = {
  name: "Astra News Network",
  /** Shown in the footer. Update once a year. */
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
  /**
   * Public contact details (Contact page). Only filled-in lines are shown;
   * until then the page says the details are coming soon.
   */
  contact: {
    email: "" as string,
    phone: "" as string,
    /** With country code, e.g. "+91 98765 43210". */
    whatsapp: "" as string,
    address: { hi: "" as string, en: "" as string },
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
