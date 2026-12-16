import { articles as siteArticles, type Tx } from "@/lib/mock/home-data";
import { DEMO_VIDEO } from "@/lib/mock/article-details";
import { DEMO_EPAPER } from "@/lib/mock/epaper";
import type { AdminArticle, AdminCategory, AdminState, AdminUser, AdminVideo, Payment } from "@/types/admin";
import type { MediaItem } from "@/types/article";

/**
 * DEMO DATA for the admin panel (Step 4). Every person here is fictional and
 * every email uses the reserved example.com domain. Replaced by the Supabase
 * database in Step 5.
 */

export const STORE_VERSION = 5;

const DAY = 86_400_000;

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const para = (text?: string) => (text ? `<p>${escapeHtml(text)}</p>` : "");

export const DEMO_YOUTUBE = DEMO_VIDEO.youtube;

export const categoriesSeed: AdminCategory[] = [
  { slug: "madhya-pradesh", hi: "मध्य प्रदेश", en: "Madhya Pradesh", visible: true },
  { slug: "india", hi: "देश", en: "India", visible: true },
  { slug: "local", hi: "स्थानीय", en: "Local", visible: true },
  { slug: "politics", hi: "राजनीति", en: "Politics", visible: true },
  { slug: "business", hi: "व्यापार", en: "Business", visible: true },
  { slug: "sports", hi: "खेल", en: "Sports", visible: true },
  { slug: "entertainment", hi: "मनोरंजन", en: "Entertainment", visible: true },
  { slug: "technology", hi: "टेक्नोलॉजी", en: "Technology", visible: true },
  { slug: "education", hi: "शिक्षा", en: "Education", visible: true },
  { slug: "health", hi: "स्वास्थ्य", en: "Health", visible: true },
  { slug: "international", hi: "दुनिया", en: "International", visible: true },
];

function translation(title: Tx, excerpt?: Tx, lang: "hi" | "en" = "hi") {
  const t = lang === "hi" ? title.hi : title.en;
  if (!t) return undefined;
  const ex = lang === "hi" ? excerpt?.hi : excerpt?.en;
  return { title: t, subtitle: "", excerpt: ex ?? "", bodyHtml: para(ex) || para(t) };
}

export function createSeed(now = Date.now()): AdminState {
  const iso = (offsetMs: number) => new Date(now + offsetMs).toISOString();

  const users: AdminUser[] = [
    {
      id: "u-super",
      name: "सुधीर मिश्रा",
      email: "superadmin@example.com",
      role: "super_admin",
      status: "active",
      city: "भोपाल",
      createdAt: iso(-200 * DAY),
      verification: { status: "approved" },
      subscription: { status: "none" },
    },
    {
      id: "u-admin",
      name: "नेहा जैन",
      email: "admin@example.com",
      role: "admin",
      status: "active",
      city: "भोपाल",
      createdAt: iso(-180 * DAY),
      verification: { status: "approved" },
      subscription: { status: "none" },
    },
    {
      id: "u-editor",
      name: "विकास तिवारी",
      email: "editor@example.com",
      role: "editor",
      status: "active",
      city: "इंदौर",
      createdAt: iso(-150 * DAY),
      verification: { status: "approved" },
      subscription: { status: "none" },
    },
    {
      id: "u-rep-ravi",
      name: "रवि पटेल",
      email: "ravi.reporter@example.com",
      phone: "98XXXXXX21",
      role: "reporter",
      status: "active",
      city: "सागर",
      district: "सागर",
      bio: "पाँच साल से ज़िला स्तर की खबरें कवर कर रहे हैं।",
      createdAt: iso(-60 * DAY),
      verification: {
        status: "approved",
        docType: "voter_id",
        docLast4: "7741",
        docFileName: "voter-id-front.jpg",
        selfieFileName: "selfie.jpg",
        submittedAt: iso(-60 * DAY),
        reviewedBy: "u-super",
        reviewedAt: iso(-59 * DAY),
      },
      subscription: { status: "active", validTill: iso(20 * DAY) },
      cardNo: "AST-2026-0001",
      cardCode: "de30a1c4e5f60718293a",
    },
    {
      id: "u-rep-anjali",
      name: "अंजलि सेन",
      email: "anjali.reporter@example.com",
      role: "reporter",
      status: "active",
      city: "जबलपुर",
      district: "जबलपुर",
      createdAt: iso(-75 * DAY),
      verification: {
        status: "approved",
        docType: "aadhaar_masked",
        docLast4: "4821",
        docFileName: "masked-aadhaar.pdf",
        selfieFileName: "selfie.jpg",
        submittedAt: iso(-75 * DAY),
        reviewedBy: "u-admin",
        reviewedAt: iso(-74 * DAY),
      },
      subscription: { status: "active", validTill: iso(-5 * DAY) },
      cardNo: "AST-2026-0002",
      cardCode: "de30b2c4e5f60718293b",
    },
    {
      id: "u-rep-deepak",
      name: "दीपक कुशवाहा",
      email: "deepak.reporter@example.com",
      phone: "97XXXXXX08",
      role: "reporter",
      status: "pending",
      city: "रीवा",
      district: "रीवा",
      bio: "स्थानीय अख़बार में दो साल का अनुभव।",
      createdAt: iso(-2 * DAY),
      verification: {
        status: "pending",
        docType: "voter_id",
        docLast4: "3390",
        docFileName: "voter-id.jpg",
        selfieFileName: "selfie.jpg",
        submittedAt: iso(-2 * DAY),
      },
      subscription: { status: "none" },
    },
    {
      id: "u-rep-seema",
      name: "सीमा राठौर",
      email: "seema.reporter@example.com",
      role: "reporter",
      status: "pending",
      city: "उज्जैन",
      district: "उज्जैन",
      createdAt: iso(-1 * DAY),
      verification: {
        status: "pending",
        docType: "pan",
        docLast4: "512K",
        docFileName: "pan-card.png",
        selfieFileName: "selfie.png",
        submittedAt: iso(-1 * DAY),
      },
      subscription: { status: "none" },
    },
    {
      id: "u-rep-karan",
      name: "करण मालवीय",
      email: "karan.reporter@example.com",
      role: "reporter",
      status: "suspended",
      city: "देवास",
      district: "देवास",
      createdAt: iso(-90 * DAY),
      verification: {
        status: "approved",
        docType: "driving_licence",
        docLast4: "0917",
        docFileName: "dl.jpg",
        selfieFileName: "selfie.jpg",
        submittedAt: iso(-90 * DAY),
        reviewedBy: "u-admin",
        reviewedAt: iso(-89 * DAY),
      },
      subscription: { status: "expired", validTill: iso(-30 * DAY) },
      cardNo: "AST-2026-0003",
      cardCode: "de30c3c4e5f60718293c",
    },
  ];

  /* Published stories already on the public demo site. */
  const published: AdminArticle[] = siteArticles.map((a, i) => {
    const media: MediaItem[] = a.image
      ? [{ id: `m-${a.slug}`, type: "image", source: "upload", url: a.image, order: 0 }]
      : [];
    return {
      id: `a-${a.slug}`,
      slug: a.slug,
      category: a.category,
      authorId: i % 5 === 3 ? "u-rep-ravi" : i % 5 === 4 ? "u-rep-anjali" : "u-editor",
      status: "published",
      hi: translation(a.title, a.excerpt, "hi")!,
      en: translation(a.title, a.excerpt, "en"),
      tags: [],
      media,
      coverMediaId: media[0]?.id,
      flags: { breaking: !!a.flags?.breaking, exclusive: !!a.flags?.exclusive },
      createdAt: a.publishedAt,
      updatedAt: a.publishedAt,
      publishedAt: a.publishedAt,
      reviewedBy: "u-editor",
    };
  });

  const photo = (seed: string, w = 1200, h = 750) => `https://picsum.photos/seed/astra-${seed}/${w}/${h}`;

  /* Reporter submissions waiting in the workflow. */
  const workflow: AdminArticle[] = [
    {
      id: "a-sub-sagar-lake",
      slug: "sagar-lake-cleanup-drive",
      category: "local",
      authorId: "u-rep-ravi",
      status: "pending",
      hi: {
        title: "सागर की लाखा बंजारा झील में सफ़ाई अभियान, सैकड़ों लोग जुटे",
        subtitle: "नगर निगम और सामाजिक संगठनों ने मिलकर निकाला कई टन कचरा",
        excerpt: "रविवार सुबह शुरू हुए अभियान में छात्रों और स्थानीय लोगों ने हिस्सा लिया।",
        bodyHtml:
          "<p>रविवार सुबह शुरू हुए सफ़ाई अभियान में छात्रों, व्यापारियों और स्थानीय लोगों ने हिस्सा लिया। आयोजकों के मुताबिक कई टन कचरा निकाला गया।</p><h2>अगला चरण</h2><p>नगर निगम ने कहा कि अगले महीने झील के किनारे पौधारोपण किया जाएगा।</p><blockquote><p>यह झील शहर की पहचान है, इसे साफ़ रखना सबकी ज़िम्मेदारी है।</p></blockquote>",
      },
      tags: ["सागर", "स्वच्छता"],
      media: [
        { id: "m-sagar-1", type: "image", source: "upload", url: photo("sagar-lake-1"), caption: "सफ़ाई अभियान में जुटे लोग", credit: "रवि पटेल", order: 0 },
        { id: "m-sagar-2", type: "image", source: "upload", url: photo("sagar-lake-2"), caption: "झील का किनारा", credit: "रवि पटेल", order: 1 },
        { id: "m-sagar-3", type: "video", source: "youtube", url: DEMO_YOUTUBE, caption: "अभियान का वीडियो", order: 2 },
      ],
      coverMediaId: "m-sagar-1",
      flags: { breaking: false, exclusive: false },
      createdAt: iso(-5 * 3_600_000),
      updatedAt: iso(-3 * 3_600_000),
      submittedAt: iso(-3 * 3_600_000),
    },
    {
      id: "a-sub-jabalpur-bus",
      slug: "jabalpur-city-bus-routes",
      category: "madhya-pradesh",
      authorId: "u-rep-anjali",
      status: "pending",
      hi: {
        title: "जबलपुर में सिटी बस के चार नए रूट शुरू होंगे",
        subtitle: "",
        excerpt: "परिवहन विभाग ने नए रूट की सूची जारी की।",
        bodyHtml:
          "<p>परिवहन विभाग ने शहर में सिटी बस के चार नए रूट की सूची जारी की है। अधिकारियों के अनुसार इससे बाहरी कॉलोनियों के यात्रियों को सीधा फ़ायदा होगा।</p><ul><li>रूट 1: रेलवे स्टेशन से विजय नगर</li><li>रूट 2: बस स्टैंड से गढ़ा</li></ul>",
      },
      tags: ["जबलपुर", "परिवहन"],
      media: [],
      flags: { breaking: false, exclusive: false },
      createdAt: iso(-8 * 3_600_000),
      updatedAt: iso(-7 * 3_600_000),
      submittedAt: iso(-7 * 3_600_000),
    },
    {
      id: "a-sub-sagar-market",
      slug: "sagar-vegetable-prices",
      category: "business",
      authorId: "u-rep-ravi",
      status: "changes_requested",
      hi: {
        title: "सब्ज़ियों के दाम में उछाल",
        subtitle: "",
        excerpt: "",
        bodyHtml: "<p>मंडी में टमाटर और प्याज़ के दाम बढ़े हैं।</p>",
      },
      tags: [],
      media: [{ id: "m-market-1", type: "image", source: "upload", url: photo("sagar-market"), order: 0 }],
      coverMediaId: "m-market-1",
      flags: { breaking: false, exclusive: false },
      createdAt: iso(-2 * DAY),
      updatedAt: iso(-1 * DAY),
      submittedAt: iso(-2 * DAY),
      reviewedBy: "u-editor",
      reviewNote: "कृपया मंडी के दाम (पहले और अब) और किसी व्यापारी/किसान का बयान जोड़ें। शीर्षक में शहर का नाम भी लिखें।",
    },
    {
      id: "a-draft-ravi",
      slug: "sagar-university-convocation",
      category: "education",
      authorId: "u-rep-ravi",
      status: "draft",
      hi: { title: "विश्वविद्यालय का दीक्षांत समारोह अगले सप्ताह", subtitle: "", excerpt: "", bodyHtml: "<p>तैयारियाँ अंतिम चरण में हैं।</p>" },
      tags: [],
      media: [],
      flags: { breaking: false, exclusive: false },
      createdAt: iso(-1 * DAY),
      updatedAt: iso(-1 * DAY),
    },
    {
      id: "a-rejected-karan",
      slug: "dewas-viral-claim",
      category: "local",
      authorId: "u-rep-karan",
      status: "rejected",
      hi: { title: "सोशल मीडिया पर वायरल दावा", subtitle: "", excerpt: "", bodyHtml: "<p>एक वीडियो वायरल हो रहा है।</p>" },
      tags: [],
      media: [],
      flags: { breaking: false, exclusive: false },
      createdAt: iso(-35 * DAY),
      updatedAt: iso(-34 * DAY),
      submittedAt: iso(-35 * DAY),
      reviewedBy: "u-admin",
      reviewNote: "दावे की पुष्टि किसी आधिकारिक स्रोत से नहीं हुई। बिना पुष्टि के प्रकाशित नहीं कर सकते।",
    },
  ];

  const payments: Payment[] = [
    {
      id: "p-1",
      userId: "u-rep-anjali",
      baseAmount: 99,
      gstRate: 0,
      gstAmount: 0,
      total: 99,
      method: "manual_upi",
      reference: "412345678901",
      periodStart: iso(-35 * DAY),
      periodEnd: iso(-5 * DAY),
      recordedBy: "u-super",
      createdAt: iso(-35 * DAY),
    },
    {
      id: "p-2",
      userId: "u-rep-ravi",
      baseAmount: 99,
      gstRate: 0,
      gstAmount: 0,
      total: 99,
      method: "manual_upi",
      reference: "498765432109",
      periodStart: iso(-10 * DAY),
      periodEnd: iso(20 * DAY),
      recordedBy: "u-super",
      createdAt: iso(-10 * DAY),
    },
  ];

  const video = (id: string, format: AdminVideo["format"], status: AdminVideo["status"], days: number, d: Partial<AdminVideo> & Pick<AdminVideo, "slug" | "category" | "hi">): AdminVideo => ({
    id,
    format,
    status,
    source: "upload",
    url: DEMO_VIDEO.file,
    authorId: "u-editor",
    createdAt: iso(-days * DAY),
    updatedAt: iso(-days * DAY),
    publishedAt: status === "draft" ? undefined : iso(-days * DAY),
    ...d,
  });
  const videos: AdminVideo[] = [
    video("v-1", "video", "published", 1, {
      slug: "ground-report-bundelkhand",
      category: "madhya-pradesh",
      source: "youtube",
      url: DEMO_YOUTUBE,
      durationSec: 504,
      hi: { title: "ग्राउंड रिपोर्ट: सिंचाई के इंतज़ार में बुंदेलखंड के किसान", description: "डेमो के लिए सैंपल वीडियो।" },
      en: { title: "Ground report: Bundelkhand farmers still waiting for irrigation", description: "Sample video for the demo." },
    }),
    video("v-2", "video", "draft", 0, {
      slug: "assembly-highlights",
      category: "politics",
      poster: photo("v-assembly", 1280, 720),
      durationSec: 347,
      hi: { title: "विधानसभा में आज क्या हुआ? पूरे दिन की बड़ी बातें", description: "" },
    }),
    video("s-1", "short", "published", 1, {
      slug: "metro-first-look",
      category: "madhya-pradesh",
      poster: photo("s-metro", 540, 960),
      durationSec: 45,
      hi: { title: "मेट्रो ट्रायल रन की पहली झलक", description: "" },
      en: { title: "First look at the Metro trial run", description: "" },
    }),
    video("s-2", "short", "published", 2, {
      slug: "cold-wave-alert",
      category: "local",
      poster: photo("s-cold", 540, 960),
      durationSec: 38,
      hi: { title: "शीतलहर: अगले 48 घंटे भारी", description: "" },
    }),
  ];

  return {
    version: STORE_VERSION,
    sessionUserId: null,
    users,
    articles: [...workflow, ...published],
    media: [
      { id: "lib-1", type: "image", source: "upload", url: photo("library-bhopal"), title: "भोपाल — फ़ाइल फोटो", addedBy: "u-editor", addedAt: iso(-20 * DAY) },
      { id: "lib-2", type: "image", source: "upload", url: photo("library-vidhansabha"), title: "विधानसभा भवन — फ़ाइल फोटो", addedBy: "u-editor", addedAt: iso(-15 * DAY) },
      { id: "lib-3", type: "image", source: "upload", url: photo("library-farmers"), title: "किसान — फ़ाइल फोटो", addedBy: "u-admin", addedAt: iso(-12 * DAY) },
      { id: "lib-4", type: "video", source: "upload", url: DEMO_VIDEO.file, title: "डेमो वीडियो (MP4)", addedBy: "u-admin", addedAt: iso(-9 * DAY) },
      { id: "lib-5", type: "video", source: "youtube", url: DEMO_YOUTUBE, title: "डेमो वीडियो (YouTube)", addedBy: "u-editor", addedAt: iso(-3 * DAY) },
    ],
    videos,
    epapers: DEMO_EPAPER.editions.map((e, i) => ({
      id: `e-${i + 1}`,
      date: e.date,
      status: "published" as const,
      pdfUrl: DEMO_EPAPER.pdfUrl,
      pages: DEMO_EPAPER.pages,
      hi: { title: e.hi },
      en: { title: e.en },
      authorId: "u-editor",
      createdAt: `${e.date}T00:30:00.000Z`,
      updatedAt: `${e.date}T00:30:00.000Z`,
      publishedAt: `${e.date}T00:30:00.000Z`,
    })),
    categories: categoriesSeed,
    payments,
    activity: [
      { id: "log-3", at: iso(-3 * 3_600_000), actorId: "u-rep-ravi", action: "article.submit", targetType: "article", targetId: "a-sub-sagar-lake", details: { title: "सागर की लाखा बंजारा झील में सफ़ाई अभियान, सैकड़ों लोग जुटे" } },
      { id: "log-2", at: iso(-1 * DAY), actorId: "u-editor", action: "article.changes", targetType: "article", targetId: "a-sub-sagar-market", details: { title: "सब्ज़ियों के दाम में उछाल" } },
      { id: "log-1", at: iso(-10 * DAY), actorId: "u-super", action: "payment.record", targetType: "payment", targetId: "p-2", details: { name: "रवि पटेल", total: 99 } },
    ],
    settings: { price: 99, periodDays: 30, gstRate: 18, gstin: null, upiId: null },
    people: users.map((u) => ({ id: u.id, name: u.name, role: u.role })),
    counters: { card: 3, id: 100 },
  };
}
