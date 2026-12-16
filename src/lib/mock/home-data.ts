/**
 * DEMO CONTENT for the homepage preview — bilingual.
 * All headlines are fictional samples; photos are random placeholders from
 * picsum.photos. Replaced by real database content in Step 5 — only src/lib/data/, the
 * admin demo seed (src/lib/admin/seed.ts) and src/lib/page-check.ts (demo 404s) may import this file.
 *
 * Every text field holds both languages ({ hi, en }), mirroring the
 * article_translations table planned for Step 5/7. If `en` is missing, the
 * site falls back to Hindi.
 */

export interface Tx {
  hi: string;
  en?: string;
}

export type CategorySlug =
  | "madhya-pradesh"
  | "india"
  | "politics"
  | "local"
  | "business"
  | "sports"
  | "entertainment"
  | "technology"
  | "education"
  | "health"
  | "international";

export interface DemoArticle {
  slug: string;
  category: CategorySlug;
  title: Tx;
  excerpt?: Tx;
  image?: string;
  publishedAt: string;
  media?: { images?: number; videos?: number };
  flags?: { breaking?: boolean; exclusive?: boolean };
}

export interface DemoVideo {
  slug: string;
  category: CategorySlug;
  title: Tx;
  kind?: Tx;
  thumbnail?: string;
  duration: string;
  publishedAt: string;
}

export interface DemoShort {
  id: string;
  category: CategorySlug;
  title: Tx;
  poster?: string;
  duration: string;
}

export interface DemoGallery {
  slug: string;
  title: Tx;
  cover: string;
  count: number;
  publishedAt: string;
}

export interface DemoBreaking {
  id: string;
  text: Tx;
  href: string;
}

export const reporterName: Tx = { hi: "अस्त्र संवाददाता", en: "Astra Correspondent" };

const photo = (seed: string, w = 1200, h = 750) => `https://picsum.photos/seed/astra-${seed}/${w}/${h}`;

/* Publish times count back from the morning of 5 Dec 2026 (IST), 41 min apart. */
const BASE = Date.parse("2026-12-05T05:30:00Z");
let order = 0;

function article(
  slug: string,
  category: CategorySlug,
  title: Tx,
  opts: Omit<Partial<DemoArticle>, "slug" | "category" | "title"> & { noImage?: boolean } = {},
): DemoArticle {
  const { noImage, ...rest } = opts;
  const i = order++;
  return {
    slug,
    category,
    title,
    image: noImage ? undefined : photo(slug),
    publishedAt: new Date(BASE - i * 41 * 60_000).toISOString(),
    ...rest,
  };
}

export const articles: DemoArticle[] = [
  // Madhya Pradesh
  article("mp-industrial-policy", "madhya-pradesh", {
    hi: "प्रदेश में नई औद्योगिक नीति लागू, छोटे उद्योगों को मिलेगी बिजली दरों में बड़ी राहत",
    en: "New industrial policy takes effect in MP, small industries to get major relief on power tariffs",
  }, {
    excerpt: {
      hi: "नई नीति के तहत लघु और मध्यम उद्योगों को पाँच साल तक विशेष प्रोत्साहन मिलेगा। सरकार का दावा है कि इससे प्रदेश में दो लाख से अधिक रोज़गार पैदा होंगे।",
      en: "Under the new policy, small and medium enterprises will get special incentives for five years. The government says it will create more than two lakh jobs in the state.",
    },
    media: { images: 5, videos: 2 },
    flags: { breaking: true },
  }),
  article("mp-bhopal-metro", "madhya-pradesh", {
    hi: "भोपाल मेट्रो का दूसरा चरण: नए रूट पर ट्रायल रन शुरू, जल्द मिलेगी यात्रियों को सुविधा",
    en: "Bhopal Metro phase two: trial runs begin on new route, service for passengers soon",
  }, {
    excerpt: {
      hi: "सुरक्षा जाँच पूरी होने के बाद नया रूट आम यात्रियों के लिए खोला जाएगा।",
      en: "The new route will open to the public once safety inspections are complete.",
    },
    media: { images: 4, videos: 1 },
  }),
  article("mp-narmada-ghat", "madhya-pradesh", {
    hi: "नर्मदा किनारे घाटों का होगा कायाकल्प, पर्यटन बढ़ाने की तैयारी",
    en: "Ghats along the Narmada to get a makeover in push for tourism",
  }, { media: { images: 8 } }),
  article("mp-indore-cleanliness", "madhya-pradesh", {
    hi: "स्वच्छता सर्वेक्षण की तैयारियों में जुटा इंदौर, वार्ड स्तर पर बनी निगरानी टीमें",
    en: "Indore gears up for cleanliness survey with ward-level monitoring teams",
  }),
  article("mp-wheat-procurement", "madhya-pradesh", {
    hi: "गेहूँ उपार्जन के लिए पंजीयन की तारीख बढ़ी, किसानों को मिली राहत",
    en: "Wheat procurement registration deadline extended, relief for farmers",
  }, {
    noImage: true,
    excerpt: {
      hi: "खाद्य विभाग ने पंजीयन की अंतिम तिथि दस दिन आगे बढ़ा दी है। किसान नज़दीकी केंद्र या ऑनलाइन पंजीयन करा सकते हैं।",
      en: "The food department has pushed the registration deadline by ten days. Farmers can register at the nearest centre or online.",
    },
  }),

  // India
  article("india-rail-corridor", "india", {
    hi: "देश के पहले हाई-स्पीड फ्रेट कॉरिडोर का अंतिम खंड तैयार, माल ढुलाई होगी तेज़",
    en: "Final stretch of India's first high-speed freight corridor ready, faster cargo movement ahead",
  }, {
    excerpt: {
      hi: "नए कॉरिडोर से उत्तर और पश्चिम भारत के बीच माल ढुलाई का समय लगभग आधा रह जाएगा।",
      en: "The new corridor will nearly halve freight travel time between north and west India.",
    },
    media: { images: 3, videos: 1 },
  }),
  article("india-monsoon-report", "india", {
    hi: "मौसम विभाग की रिपोर्ट: इस साल सामान्य से अधिक रही सर्दियों की बारिश",
    en: "Weather department report: winter rainfall above normal this year",
  }),
  article("india-digital-health", "india", {
    hi: "डिजिटल हेल्थ कार्ड से जुड़े 50 करोड़ नागरिक, ग्रामीण क्षेत्रों में तेज़ी",
    en: "50 crore citizens now have digital health cards, rapid uptake in rural areas",
  }),
  article("india-highway-safety", "india", {
    hi: "राष्ट्रीय राजमार्गों पर कोहरे को लेकर एडवाइज़री जारी, रात में सावधानी बरतने की अपील",
    en: "Fog advisory issued for national highways, drivers urged to take care at night",
  }, { noImage: true }),
  article("india-space-mission", "india", {
    hi: "अंतरिक्ष एजेंसी ने नए संचार उपग्रह का सफल प्रक्षेपण किया",
    en: "Space agency successfully launches new communication satellite",
  }, { media: { images: 2, videos: 1 } }),

  // Politics
  article("politics-winter-session", "politics", {
    hi: "विधानसभा के शीतकालीन सत्र में किसानों के मुद्दे पर तीखी बहस, विपक्ष का वॉकआउट",
    en: "Heated debate on farmers' issues in Assembly winter session, Opposition walks out",
  }, {
    excerpt: {
      hi: "समर्थन मूल्य और सिंचाई परियोजनाओं पर सरकार के जवाब से असंतुष्ट विपक्ष ने सदन से बहिर्गमन किया।",
      en: "Unhappy with the government's reply on support prices and irrigation projects, the Opposition staged a walkout.",
    },
    media: { images: 2, videos: 1 },
  }),
  article("politics-local-polls", "politics", {
    hi: "नगरीय निकाय चुनाव की तैयारियाँ तेज़, आरक्षण सूची जारी",
    en: "Preparations for urban body polls pick up pace, reservation list released",
  }),
  article("politics-new-districts", "politics", {
    hi: "दो नए ज़िलों के गठन का प्रस्ताव कैबिनेट में, जल्द हो सकता है फ़ैसला",
    en: "Proposal for two new districts before Cabinet, decision likely soon",
  }),
  article("politics-youth-wing", "politics", {
    hi: "युवा मतदाताओं को जोड़ने के लिए दलों ने शुरू किए डिजिटल अभियान",
    en: "Parties launch digital campaigns to reach young voters",
  }),
  article("politics-budget-session", "politics", {
    hi: "बजट सत्र की तारीखें घोषित, फरवरी के पहले सप्ताह से शुरू होगा सत्र",
    en: "Budget session dates announced, sitting to begin in the first week of February",
  }, { noImage: true }),

  // Local
  article("local-cold-wave", "local", {
    hi: "ग्वालियर-चंबल में शीतलहर का असर, स्कूलों के समय में बदलाव",
    en: "Cold wave grips Gwalior-Chambal, school timings changed",
  }, { flags: { breaking: true } }),
  article("local-jabalpur-flyover", "local", {
    hi: "जबलपुर में नए फ्लाईओवर पर यातायात शुरू, जाम से मिलेगी मुक्ति",
    en: "Traffic opens on new Jabalpur flyover, relief from jams expected",
  }),
  article("local-ujjain-traffic", "local", {
    hi: "उज्जैन में श्रद्धालुओं की भीड़ को देखते हुए नया ट्रैफिक प्लान लागू",
    en: "Ujjain rolls out new traffic plan to manage pilgrim crowds",
  }),

  // Business
  article("business-startups", "business", {
    hi: "टियर-2 शहरों में बढ़ा स्टार्टअप निवेश, इंदौर और भोपाल सबसे आगे",
    en: "Startup funding rises in tier-2 cities, Indore and Bhopal lead the way",
  }, { media: { images: 2 } }),
  article("business-gold-price", "business", {
    hi: "सोने-चाँदी के दाम में उतार-चढ़ाव जारी, शादी के सीज़न में बढ़ी माँग",
    en: "Gold and silver prices stay volatile as wedding-season demand rises",
  }),
  article("business-soybean", "business", {
    hi: "सोयाबीन के भाव में सुधार, मंडियों में बढ़ी आवक",
    en: "Soybean prices recover as arrivals rise in mandis",
  }),
  article("business-msme-loans", "business", {
    hi: "छोटे कारोबारियों के लिए आसान कर्ज़ योजना का दायरा बढ़ा",
    en: "Easy-loan scheme for small traders expanded",
  }, { noImage: true }),

  // Sports
  article("sports-indore-match", "sports", {
    hi: "इंदौर में होगा अंतरराष्ट्रीय मुकाबला, होल्कर स्टेडियम में तैयारियाँ तेज़",
    en: "Indore to host international match, preparations in full swing at Holkar Stadium",
  }, { media: { images: 6 }, flags: { exclusive: true } }),
  article("sports-hockey-academy", "sports", {
    hi: "प्रदेश की हॉकी अकादमी के तीन खिलाड़ी राष्ट्रीय टीम में चुने गए",
    en: "Three players from the state hockey academy picked for national team",
  }),
  article("sports-marathon", "sports", {
    hi: "भोपाल हाफ मैराथन में दस हज़ार धावकों ने लिया हिस्सा",
    en: "Ten thousand runners take part in Bhopal Half Marathon",
  }, { media: { images: 12 } }),
  article("sports-kabaddi", "sports", {
    hi: "राज्य स्तरीय कबड्डी प्रतियोगिता में रीवा की टीम बनी विजेता",
    en: "Rewa team wins state-level kabaddi championship",
  }),

  // Entertainment
  article("ent-film-shoot", "entertainment", {
    hi: "मध्य प्रदेश में फिर लौटी फ़िल्मों की शूटिंग, महेश्वर के घाट बने लोकेशन",
    en: "Film shoots return to Madhya Pradesh as Maheshwar's ghats become a location",
  }),
  article("ent-folk-festival", "entertainment", {
    hi: "लोक संगीत महोत्सव में बुंदेली और मालवी कलाकारों ने बाँधा समाँ",
    en: "Bundeli and Malvi artists enthral audiences at folk music festival",
  }, { media: { images: 9, videos: 1 } }),
  article("ent-web-series", "entertainment", {
    hi: "भोपाल की कहानी पर बनी वेब सीरीज़ का ट्रेलर रिलीज़",
    en: "Trailer out for web series set in Bhopal",
  }),
  article("ent-theatre", "entertainment", {
    hi: "रंगमंच दिवस पर शहर में तीन दिवसीय नाट्य समारोह",
    en: "Three-day theatre festival in the city to mark Theatre Day",
  }, { noImage: true }),

  // Technology
  article("tech-5g-villages", "technology", {
    hi: "प्रदेश के 2,000 गाँवों तक पहुँचा 5G नेटवर्क, ऑनलाइन पढ़ाई को मिलेगा बढ़ावा",
    en: "5G reaches 2,000 villages in the state, a boost for online learning",
  }),
  article("tech-cyber-fraud", "technology", {
    hi: "साइबर ठगी से बचने के लिए पुलिस ने जारी की गाइडलाइन, इन बातों का रखें ध्यान",
    en: "Police issue guidelines to avoid cyber fraud — keep these points in mind",
  }),
  article("tech-ai-farming", "technology", {
    hi: "AI आधारित ऐप से किसानों को मिल रही फसल रोगों की जानकारी",
    en: "AI-based app helps farmers identify crop diseases",
  }),

  // Education
  article("edu-board-exams", "education", {
    hi: "बोर्ड परीक्षा की समय-सारणी जारी, फरवरी के दूसरे सप्ताह से परीक्षाएँ",
    en: "Board exam timetable released, exams from the second week of February",
  }),
  article("edu-scholarship", "education", {
    hi: "मेधावी छात्रों के लिए छात्रवृत्ति आवेदन की तारीख बढ़ी",
    en: "Scholarship application deadline for meritorious students extended",
  }),
  article("edu-smart-class", "education", {
    hi: "सरकारी स्कूलों में 5,000 नई स्मार्ट क्लास शुरू होंगी",
    en: "5,000 new smart classrooms to open in government schools",
  }),

  // Health
  article("health-winter-care", "health", {
    hi: "सर्दियों में बढ़ रहे सर्दी-जुकाम के मामले, डॉक्टरों ने दी सावधानी की सलाह",
    en: "Cold and flu cases rise this winter, doctors advise caution",
  }),
  article("health-cancer-screening", "health", {
    hi: "ज़िला अस्पतालों में शुरू होंगे नए कैंसर जाँच केंद्र",
    en: "New cancer screening centres to open in district hospitals",
  }),
  article("health-yoga", "health", {
    hi: "रोज़ 20 मिनट योग से कम होता है तनाव, नए अध्ययन में खुलासा",
    en: "20 minutes of daily yoga reduces stress, new study finds",
  }, { noImage: true }),

  // International
  article("intl-climate-summit", "international", {
    hi: "जलवायु सम्मेलन में विकासशील देशों ने रखी वित्तीय सहायता की माँग",
    en: "Developing nations seek financial support at climate summit",
  }, { media: { images: 3, videos: 1 } }),
  article("intl-trade-deal", "international", {
    hi: "भारत और यूरोपीय देशों के बीच व्यापार समझौते पर बातचीत आगे बढ़ी",
    en: "India–Europe trade agreement talks move forward",
  }),
  article("intl-indian-diaspora", "international", {
    hi: "विदेश में बसे भारतीयों ने मनाया प्रवासी उत्सव",
    en: "Indians abroad celebrate diaspora festival",
  }),
  article("intl-space-station", "international", {
    hi: "अंतरराष्ट्रीय अंतरिक्ष स्टेशन पर नया शोध मॉड्यूल जुड़ा",
    en: "New research module added to the International Space Station",
  }),
];

export const breakingItems: DemoBreaking[] = [
  { id: "b1", href: "/news/mp-industrial-policy", text: { hi: "प्रदेश में नई औद्योगिक नीति लागू, छोटे उद्योगों को बिजली दरों में राहत", en: "New industrial policy in MP: power tariff relief for small industries" } },
  { id: "b2", href: "/news/local-cold-wave", text: { hi: "ग्वालियर-चंबल में शीतलहर, कई ज़िलों में स्कूलों का समय बदला", en: "Cold wave in Gwalior-Chambal, school timings changed in several districts" } },
  { id: "b3", href: "/news/politics-winter-session", text: { hi: "विधानसभा में किसानों के मुद्दे पर हंगामा, विपक्ष का वॉकआउट", en: "Uproar in Assembly over farmers' issues, Opposition walks out" } },
  { id: "b4", href: "/news/mp-bhopal-metro", text: { hi: "भोपाल मेट्रो के नए रूट पर ट्रायल रन शुरू", en: "Trial runs begin on new Bhopal Metro route" } },
  { id: "b5", href: "/news/edu-board-exams", text: { hi: "बोर्ड परीक्षा की समय-सारणी जारी", en: "Board exam timetable released" } },
];

export const trendingSlugs = [
  "mp-bhopal-metro",
  "sports-indore-match",
  "local-cold-wave",
  "tech-cyber-fraud",
  "edu-board-exams",
  "business-gold-price",
];

export const videos: DemoVideo[] = [
  { slug: "video-ground-report-farmers", category: "madhya-pradesh", title: { hi: "ग्राउंड रिपोर्ट: सिंचाई के इंतज़ार में बुंदेलखंड के किसान", en: "Ground report: Bundelkhand farmers still waiting for irrigation" }, kind: { hi: "ग्राउंड रिपोर्ट", en: "Ground Report" }, thumbnail: photo("v-farm"), duration: "8:24", publishedAt: "2026-12-05T04:00:00Z" },
  { slug: "video-interview-collector", category: "local", title: { hi: "ख़ास बातचीत: शहर के ट्रैफिक प्लान पर नगर निगम आयुक्त से सवाल", en: "Interview: questions for the municipal commissioner on the city traffic plan" }, kind: { hi: "इंटरव्यू", en: "Interview" }, thumbnail: photo("v-interview"), duration: "12:10", publishedAt: "2026-12-04T13:00:00Z" },
  { slug: "video-assembly-highlights", category: "politics", title: { hi: "विधानसभा में आज क्या हुआ? पूरे दिन की बड़ी बातें", en: "What happened in the Assembly today? The day's key moments" }, kind: { hi: "राजनीति", en: "Politics" }, thumbnail: photo("v-assembly"), duration: "5:47", publishedAt: "2026-12-04T11:30:00Z" },
  { slug: "video-special-tribal-art", category: "entertainment", title: { hi: "विशेष रिपोर्ट: गोंड चित्रकला को नई पहचान दे रहे युवा कलाकार", en: "Special report: young artists giving Gond painting a new identity" }, kind: { hi: "विशेष रिपोर्ट", en: "Special Report" }, duration: "9:02", publishedAt: "2026-12-03T09:00:00Z" },
  { slug: "video-cricket-preview", category: "sports", title: { hi: "होल्कर स्टेडियम से: मैच से पहले पिच और तैयारियों का हाल", en: "From Holkar Stadium: pitch and preparations ahead of the match" }, thumbnail: photo("v-cricket"), duration: "4:15", publishedAt: "2026-12-03T07:15:00Z" },
];

export const shorts: DemoShort[] = [
  { id: "short-metro", category: "madhya-pradesh", title: { hi: "मेट्रो ट्रायल रन की पहली झलक", en: "First look at the Metro trial run" }, poster: photo("s-metro", 540, 960), duration: "0:45" },
  { id: "short-cold", category: "local", title: { hi: "शीतलहर: अगले 48 घंटे भारी", en: "Cold wave: tough 48 hours ahead" }, poster: photo("s-cold", 540, 960), duration: "0:38" },
  { id: "short-assembly", category: "politics", title: { hi: "सदन में हंगामा, 60 सेकंड में", en: "Assembly uproar in 60 seconds" }, poster: photo("s-assembly", 540, 960), duration: "0:59" },
  { id: "short-gold", category: "business", title: { hi: "सोना आज कितना सस्ता?", en: "How much cheaper is gold today?" }, poster: photo("s-gold", 540, 960), duration: "0:30" },
  { id: "short-cricket", category: "sports", title: { hi: "इंदौर मैच के टिकट कहाँ मिलेंगे", en: "Where to get Indore match tickets" }, poster: photo("s-cricket", 540, 960), duration: "0:52" },
  { id: "short-cyber", category: "technology", title: { hi: "इस कॉल से रहें सावधान!", en: "Beware of this phone call!" }, poster: photo("s-cyber", 540, 960), duration: "0:41" },
];

export const galleries: DemoGallery[] = [
  { slug: "gallery-folk-festival", title: { hi: "लोक संगीत महोत्सव की रंगारंग तस्वीरें", en: "Colourful moments from the folk music festival" }, cover: photo("g-folk", 1200, 900), count: 18, publishedAt: "2026-12-04T15:00:00Z" },
  { slug: "gallery-marathon", title: { hi: "भोपाल हाफ मैराथन: जोश और जुनून", en: "Bhopal Half Marathon: energy and passion" }, cover: photo("g-marathon", 900, 900), count: 24, publishedAt: "2026-12-04T08:00:00Z" },
  { slug: "gallery-narmada", title: { hi: "नर्मदा के घाटों पर सुबह की आरती", en: "Morning aarti on the Narmada ghats" }, cover: photo("g-narmada", 900, 900), count: 12, publishedAt: "2026-12-03T06:00:00Z" },
  { slug: "gallery-winter", title: { hi: "कोहरे में लिपटा शहर", en: "A city wrapped in fog" }, cover: photo("g-winter", 900, 900), count: 15, publishedAt: "2026-12-03T03:00:00Z" },
  { slug: "gallery-heritage", title: { hi: "मांडू की ऐतिहासिक धरोहर", en: "The historic heritage of Mandu" }, cover: photo("g-mandu", 900, 900), count: 20, publishedAt: "2026-12-02T10:00:00Z" },
];
