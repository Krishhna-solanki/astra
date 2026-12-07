import type { MediaSource, MediaType } from "@/types/article";
import type { Tx } from "@/lib/mock/home-data";

/**
 * DEMO article bodies & media (fictional). Four "showcase" stories demonstrate
 * every layout: mixed photos + videos inside the text, a video cover, a large
 * photo gallery, and a text-only story. Other demo stories get a generated
 * body in src/lib/data/news.ts. Replaced by the database in Step 5.
 */

export type DemoBlock =
  | { type: "paragraph"; text: string }
  | { type: "heading"; text: string }
  | { type: "quote"; text: string; cite?: string }
  | { type: "media"; mediaId: string }
  | { type: "gallery"; mediaIds: string[]; title?: string };

export interface DemoMedia {
  id: string;
  type: MediaType;
  source: MediaSource;
  url: string;
  thumbnail?: string;
  caption?: Tx;
  alt?: Tx;
  credit?: string;
}

export interface DemoArticleDetail {
  subtitle?: Tx;
  reporterId?: string;
  tags?: Tx[];
  updatedAt?: string;
  /** Extra media besides the card photo (which is always media #1). */
  media?: DemoMedia[];
  /** Use one of the media items (e.g. a video) as the cover instead of the card photo. */
  coverMediaId?: string;
  body: { hi: DemoBlock[]; en?: DemoBlock[] };
}

export const demoReporters: Record<string, { name: Tx; role: Tx }> = {
  correspondent: { name: { hi: "अस्त्र संवाददाता", en: "Astra Correspondent" }, role: { hi: "भोपाल ब्यूरो", en: "Bhopal Bureau" } },
  politics: { name: { hi: "राजनीतिक डेस्क", en: "Politics Desk" }, role: { hi: "अस्त्र न्यूज़ नेटवर्क", en: "Astra News Network" } },
  sports: { name: { hi: "खेल डेस्क", en: "Sports Desk" }, role: { hi: "अस्त्र न्यूज़ नेटवर्क", en: "Astra News Network" } },
};

/** Sample media sources used for demo videos. */
export const DEMO_VIDEO = {
  /** CC0 sample clip (MDN) — stands in for a video uploaded to Cloudinary. */
  file: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
  /** Blender Foundation open film on YouTube — stands in for an embedded link. */
  youtube: "https://www.youtube.com/watch?v=aqz-KE-bpKQ",
};

const photo = (seed: string, w = 1600, h = 1000) => `https://picsum.photos/seed/astra-${seed}/${w}/${h}`;

export const articleDetails: Record<string, DemoArticleDetail> = {
  /* 1. Mixed media: 5 photos + 2 videos placed through the story */
  "mp-industrial-policy": {
    subtitle: {
      hi: "पाँच साल तक बिजली दरों में छूट, ज़मीन आवंटन में प्राथमिकता और 30 दिन में मंज़ूरी — नीति के प्रमुख बिंदु",
      en: "Five years of power-tariff concessions, priority land allotment and approvals within 30 days — the key points",
    },
    reporterId: "correspondent",
    updatedAt: "2026-12-05T07:15:00Z",
    tags: [
      { hi: "औद्योगिक नीति", en: "Industrial policy" },
      { hi: "MSME", en: "MSME" },
      { hi: "रोज़गार", en: "Jobs" },
      { hi: "मध्य प्रदेश", en: "Madhya Pradesh" },
    ],
    media: [
      { id: "ip-2", type: "image", source: "upload", url: photo("ip-factory"), caption: { hi: "प्रदेश के एक औद्योगिक क्षेत्र में काम करते कारीगर (डेमो चित्र)", en: "Workers at an industrial area in the state (demo image)" }, alt: { hi: "कारखाने में काम करते कारीगर", en: "Workers in a factory" }, credit: "Astra" },
      { id: "ip-3", type: "image", source: "upload", url: photo("ip-g1"), caption: { hi: "नई इकाइयों के लिए चिह्नित भूमि (डेमो)", en: "Land earmarked for new units (demo)" }, alt: { hi: "खाली औद्योगिक भूमि", en: "Vacant industrial land" } },
      { id: "ip-4", type: "image", source: "upload", url: photo("ip-g2"), caption: { hi: "लघु उद्योगों की प्रदर्शनी (डेमो)", en: "Small-industry exhibition (demo)" }, alt: { hi: "प्रदर्शनी", en: "Exhibition" } },
      { id: "ip-5", type: "image", source: "upload", url: photo("ip-g3"), caption: { hi: "उद्यमियों के साथ बैठक (डेमो)", en: "Meeting with entrepreneurs (demo)" }, alt: { hi: "बैठक", en: "Meeting" } },
      { id: "ip-v1", type: "video", source: "youtube", url: DEMO_VIDEO.youtube, caption: { hi: "वीडियो: नीति के प्रमुख बिंदु (डेमो के लिए सैंपल वीडियो)", en: "Video: the policy explained (sample video for demo)" } },
      { id: "ip-v2", type: "video", source: "upload", url: DEMO_VIDEO.file, thumbnail: photo("ip-v2-poster", 1280, 720), caption: { hi: "ग्राउंड रिपोर्ट: उद्यमियों की प्रतिक्रिया (डेमो के लिए सैंपल क्लिप)", en: "Ground report: how entrepreneurs reacted (sample clip for demo)" } },
    ],
    body: {
      hi: [
        { type: "paragraph", text: "मध्य प्रदेश सरकार ने शुक्रवार को नई औद्योगिक नीति लागू कर दी। नीति का सबसे बड़ा फोकस लघु, सूक्ष्म और मध्यम उद्योगों (MSME) पर है, जिन्हें अगले पाँच साल तक बिजली दरों में छूट मिलेगी।" },
        { type: "paragraph", text: "उद्योग विभाग के अधिकारियों के अनुसार, नई इकाइयों को ज़मीन आवंटन में प्राथमिकता दी जाएगी और सभी ज़रूरी मंज़ूरियाँ एकल खिड़की प्रणाली से 30 दिन के भीतर मिल जाएँगी।" },
        { type: "media", mediaId: "ip-2" },
        { type: "paragraph", text: "सरकार का अनुमान है कि नीति से अगले तीन वर्षों में दो लाख से अधिक प्रत्यक्ष और अप्रत्यक्ष रोज़गार पैदा होंगे। खास तौर पर इंदौर, भोपाल, जबलपुर और ग्वालियर के औद्योगिक क्षेत्रों में नए निवेश की उम्मीद है।" },
        { type: "heading", text: "नीति के प्रमुख बिंदु" },
        { type: "paragraph", text: "नई इकाइयों को पाँच साल तक बिजली शुल्क में रियायत, महिला उद्यमियों और अनुसूचित जाति-जनजाति वर्ग के उद्यमियों को अतिरिक्त प्रोत्साहन, और निर्यात करने वाली इकाइयों के लिए माल ढुलाई सहायता का प्रावधान किया गया है।" },
        { type: "gallery", mediaIds: ["ip-3", "ip-4", "ip-5"], title: "तस्वीरों में" },
        { type: "paragraph", text: "नीति के बारे में विस्तार से समझने के लिए नीचे दिया गया वीडियो देखें।" },
        { type: "media", mediaId: "ip-v1" },
        { type: "quote", text: "छोटे उद्योग प्रदेश की अर्थव्यवस्था की रीढ़ हैं। यह नीति उन्हें बढ़ने का सही माहौल देगी।", cite: "उद्योग विभाग के एक वरिष्ठ अधिकारी" },
        { type: "paragraph", text: "उद्यमी संगठनों ने नीति का स्वागत किया है, लेकिन यह भी कहा है कि ज़मीनी स्तर पर मंज़ूरियों की समय-सीमा का पालन सबसे बड़ी चुनौती होगी।" },
        { type: "media", mediaId: "ip-v2" },
        { type: "paragraph", text: "नीति की पूरी अधिसूचना उद्योग विभाग की वेबसाइट पर उपलब्ध कराई जाएगी। अस्त्र न्यूज़ नेटवर्क इस खबर पर लगातार नज़र बनाए हुए है।" },
      ],
      en: [
        { type: "paragraph", text: "The Madhya Pradesh government brought its new industrial policy into force on Friday. The policy focuses on micro, small and medium enterprises (MSMEs), which will receive power-tariff concessions for the next five years." },
        { type: "paragraph", text: "According to officials of the industries department, new units will get priority in land allotment, and all required approvals will be issued through a single-window system within 30 days." },
        { type: "media", mediaId: "ip-2" },
        { type: "paragraph", text: "The government estimates the policy will create more than two lakh direct and indirect jobs over the next three years, with fresh investment expected in the industrial areas of Indore, Bhopal, Jabalpur and Gwalior." },
        { type: "heading", text: "Key points of the policy" },
        { type: "paragraph", text: "The policy provides five years of electricity-duty concessions for new units, additional incentives for women entrepreneurs and entrepreneurs from Scheduled Castes and Tribes, and freight support for exporting units." },
        { type: "gallery", mediaIds: ["ip-3", "ip-4", "ip-5"], title: "In pictures" },
        { type: "paragraph", text: "Watch the video below for a detailed explainer on the policy." },
        { type: "media", mediaId: "ip-v1" },
        { type: "quote", text: "Small industries are the backbone of the state's economy. This policy gives them the right environment to grow.", cite: "A senior industries department official" },
        { type: "paragraph", text: "Industry associations welcomed the policy but said that meeting approval deadlines on the ground will be the biggest challenge." },
        { type: "media", mediaId: "ip-v2" },
        { type: "paragraph", text: "The full policy notification will be published on the industries department website. Astra News Network is following this story closely." },
      ],
    },
  },

  /* 2. Video as the cover */
  "politics-winter-session": {
    subtitle: {
      hi: "समर्थन मूल्य और सिंचाई परियोजनाओं पर सरकार के जवाब से असंतुष्ट विपक्ष, सदन की कार्यवाही 30 मिनट स्थगित",
      en: "Opposition unhappy with government's reply on support prices and irrigation; House adjourned for 30 minutes",
    },
    reporterId: "politics",
    tags: [
      { hi: "विधानसभा", en: "Assembly" },
      { hi: "किसान", en: "Farmers" },
      { hi: "शीतकालीन सत्र", en: "Winter session" },
    ],
    coverMediaId: "ws-v1",
    media: [
      { id: "ws-v1", type: "video", source: "upload", url: DEMO_VIDEO.file, thumbnail: photo("politics-winter-session"), caption: { hi: "सदन की कार्यवाही के मुख्य अंश (डेमो के लिए सैंपल क्लिप)", en: "Highlights from the House proceedings (sample clip for demo)" } },
      { id: "ws-2", type: "image", source: "upload", url: photo("ws-assembly"), caption: { hi: "विधानसभा भवन (डेमो चित्र)", en: "The Assembly building (demo image)" }, alt: { hi: "विधानसभा भवन", en: "Assembly building" } },
    ],
    body: {
      hi: [
        { type: "paragraph", text: "विधानसभा के शीतकालीन सत्र के तीसरे दिन किसानों के मुद्दे पर सदन में तीखी बहस हुई। प्रश्नकाल के दौरान विपक्ष ने गेहूँ और धान के समर्थन मूल्य तथा अधूरी सिंचाई परियोजनाओं पर सरकार से जवाब माँगा।" },
        { type: "paragraph", text: "सरकार की ओर से दिए गए जवाब से असंतुष्ट होकर विपक्षी सदस्यों ने नारेबाज़ी की और सदन से बहिर्गमन कर दिया। हंगामे के कारण अध्यक्ष ने कार्यवाही 30 मिनट के लिए स्थगित कर दी।" },
        { type: "media", mediaId: "ws-2" },
        { type: "paragraph", text: "सत्तापक्ष ने कहा कि सिंचाई परियोजनाओं के लिए इस साल रिकॉर्ड बजट दिया गया है और अधिकांश परियोजनाएँ तय समय में पूरी होंगी। सत्र 19 दिसंबर तक चलेगा।" },
      ],
      en: [
        { type: "paragraph", text: "The third day of the Assembly's winter session saw a heated debate on farmers' issues. During Question Hour, the Opposition demanded answers on support prices for wheat and paddy and on incomplete irrigation projects." },
        { type: "paragraph", text: "Unhappy with the government's reply, Opposition members raised slogans and walked out of the House. The Speaker adjourned proceedings for 30 minutes amid the uproar." },
        { type: "media", mediaId: "ws-2" },
        { type: "paragraph", text: "The treasury benches said irrigation had received a record budget this year and most projects would finish on time. The session runs until 19 December." },
      ],
    },
  },

  /* 3. Photo story: 12 photos */
  "sports-marathon": {
    subtitle: {
      hi: "झील के किनारे 21 किलोमीटर की दौड़ में युवाओं के साथ बुज़ुर्गों ने भी दिखाया दम",
      en: "Young and old alike ran the 21-km lakeside course",
    },
    reporterId: "sports",
    tags: [
      { hi: "मैराथन", en: "Marathon" },
      { hi: "भोपाल", en: "Bhopal" },
      { hi: "फिटनेस", en: "Fitness" },
    ],
    media: Array.from({ length: 11 }, (_, i) => ({
      id: `mr-${i + 2}`,
      type: "image" as const,
      source: "upload" as const,
      url: photo(`mr-${i + 2}`),
      caption: { hi: `मैराथन की झलक ${i + 2} (डेमो चित्र)`, en: `Marathon moment ${i + 2} (demo image)` },
      alt: { hi: `मैराथन का दृश्य ${i + 2}`, en: `Marathon scene ${i + 2}` },
    })),
    body: {
      hi: [
        { type: "paragraph", text: "रविवार सुबह भोपाल हाफ मैराथन में दस हज़ार से अधिक धावकों ने हिस्सा लिया। 21 किलोमीटर, 10 किलोमीटर और 5 किलोमीटर की तीन श्रेणियों में दौड़ आयोजित की गई।" },
        { type: "paragraph", text: "सुबह की ठंड के बावजूद झील के किनारे का पूरा मार्ग धावकों और उनका हौसला बढ़ाने आए लोगों से भरा रहा। देखिए दौड़ की कुछ खास तस्वीरें।" },
        { type: "gallery", mediaIds: Array.from({ length: 11 }, (_, i) => `mr-${i + 2}`), title: "मैराथन की तस्वीरें" },
        { type: "paragraph", text: "आयोजकों ने बताया कि अगले साल से दौड़ में दिव्यांग धावकों के लिए अलग श्रेणी भी जोड़ी जाएगी।" },
      ],
      en: [
        { type: "paragraph", text: "More than ten thousand runners took part in the Bhopal Half Marathon on Sunday morning, across three categories: 21 km, 10 km and 5 km." },
        { type: "paragraph", text: "Despite the morning chill, the lakeside route was packed with runners and supporters. Here are some of the best pictures from the race." },
        { type: "gallery", mediaIds: Array.from({ length: 11 }, (_, i) => `mr-${i + 2}`), title: "Marathon in pictures" },
        { type: "paragraph", text: "Organisers said a separate category for para-athletes will be added from next year." },
      ],
    },
  },

  /* 4. Text only — no photo, no video */
  "mp-wheat-procurement": {
    reporterId: "correspondent",
    tags: [
      { hi: "किसान", en: "Farmers" },
      { hi: "गेहूँ उपार्जन", en: "Wheat procurement" },
    ],
    body: {
      hi: [
        { type: "paragraph", text: "खाद्य, नागरिक आपूर्ति एवं उपभोक्ता संरक्षण विभाग ने रबी विपणन वर्ष के लिए गेहूँ उपार्जन के पंजीयन की अंतिम तिथि दस दिन आगे बढ़ा दी है।" },
        { type: "paragraph", text: "विभाग के अनुसार, कई ज़िलों से पंजीयन केंद्रों पर भीड़ और सर्वर की धीमी गति की शिकायतें मिली थीं। इसी को देखते हुए किसानों को अतिरिक्त समय दिया गया है।" },
        { type: "heading", text: "कैसे कराएँ पंजीयन" },
        { type: "paragraph", text: "किसान अपने नज़दीकी उपार्जन केंद्र, सहकारी समिति या लोक सेवा केंद्र पर पंजीयन करा सकते हैं। मोबाइल ऐप और ऑनलाइन पोर्टल से भी पंजीयन की सुविधा उपलब्ध है। पंजीयन के लिए आधार कार्ड, भू-अभिलेख और बैंक खाते की जानकारी ज़रूरी है।" },
        { type: "paragraph", text: "विभाग ने किसानों से अपील की है कि वे अंतिम तिथि का इंतज़ार किए बिना जल्द पंजीयन करा लें।" },
      ],
      en: [
        { type: "paragraph", text: "The Food, Civil Supplies and Consumer Protection department has extended the deadline for wheat procurement registration for the rabi marketing year by ten days." },
        { type: "paragraph", text: "The department said several districts had reported crowding at registration centres and slow servers, so farmers are being given extra time." },
        { type: "heading", text: "How to register" },
        { type: "paragraph", text: "Farmers can register at their nearest procurement centre, cooperative society or public service centre. Registration is also available through the mobile app and online portal. Aadhaar, land records and bank account details are required." },
        { type: "paragraph", text: "The department has urged farmers to register early rather than wait for the deadline." },
      ],
    },
  },
};
