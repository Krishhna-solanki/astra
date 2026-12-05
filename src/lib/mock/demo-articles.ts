import type { NewsCardData } from "@/types/news";

/**
 * DEMO CONTENT — used only by the design-system preview (Step 1) so the cards
 * can be seen with realistic Hindi/English text. Headlines are fictional
 * samples. Photos are random placeholders from picsum.photos.
 * Replaced by real database content in Step 5.
 */
const img = (seed: string, alt: string) => ({
  src: `https://picsum.photos/seed/${seed}/1200/750`,
  alt,
});

export const demoArticles: NewsCardData[] = [
  {
    slug: "demo-bhopal-metro-trial",
    lang: "hi",
    title: "भोपाल मेट्रो का दूसरा चरण: नए रूट पर ट्रायल रन शुरू, यात्रियों को जल्द मिलेगी सुविधा",
    excerpt:
      "राजधानी में मेट्रो के विस्तार को लेकर बड़ी प्रगति हुई है। अधिकारियों के अनुसार नए रूट पर सुरक्षा जाँच पूरी होने के बाद सेवा आम लोगों के लिए खोली जाएगी।",
    category: { slug: "madhya-pradesh", name: "मध्य प्रदेश" },
    image: img("astra-metro", "शहर में मेट्रो ट्रेन का दृश्य (डेमो चित्र)"),
    publishedAt: "2026-12-04T04:30:00Z",
    reporter: "अस्त्र संवाददाता",
    media: { images: 4, videos: 2 },
    flags: { breaking: true },
  },
  {
    slug: "demo-assembly-session",
    lang: "hi",
    title: "विधानसभा के शीतकालीन सत्र में किसानों के मुद्दे पर तीखी बहस",
    excerpt: "विपक्ष ने समर्थन मूल्य और सिंचाई परियोजनाओं को लेकर सरकार से जवाब माँगा।",
    category: { slug: "politics", name: "राजनीति" },
    image: img("astra-assembly", "विधानसभा भवन (डेमो चित्र)"),
    publishedAt: "2026-12-04T03:10:00Z",
    reporter: "राजनीतिक डेस्क",
    media: { images: 1, videos: 1 },
  },
  {
    slug: "demo-indore-cricket",
    lang: "hi",
    title: "इंदौर में होगा अंतरराष्ट्रीय मुकाबला, होल्कर स्टेडियम में तैयारियाँ तेज़",
    category: { slug: "sports", name: "खेल" },
    image: img("astra-cricket", "क्रिकेट स्टेडियम (डेमो चित्र)"),
    publishedAt: "2026-12-03T14:45:00Z",
    media: { images: 6 },
    flags: { exclusive: true },
  },
  {
    slug: "demo-startup-funding",
    lang: "en",
    title: "Madhya Pradesh startups draw record funding as tier-2 cities rise",
    excerpt:
      "Founders in Indore and Bhopal say lower costs and a growing talent pool are attracting investors beyond the metros.",
    category: { slug: "business", name: "Business" },
    image: img("astra-startup", "Team working in an office (demo image)"),
    publishedAt: "2026-12-03T11:20:00Z",
    reporter: "Business Desk",
    media: { images: 2 },
  },
  {
    slug: "demo-weather-alert",
    lang: "hi",
    title: "मौसम विभाग का अलर्ट: अगले 48 घंटों में कई ज़िलों में शीतलहर की संभावना",
    excerpt:
      "ग्वालियर-चंबल संभाग में तापमान में भारी गिरावट दर्ज की गई है। प्रशासन ने स्कूलों के समय में बदलाव के निर्देश दिए हैं।",
    category: { slug: "local", name: "स्थानीय" },
    publishedAt: "2026-12-04T02:00:00Z",
    reporter: "अस्त्र संवाददाता",
  },
  {
    slug: "demo-board-exams",
    lang: "hi",
    title: "बोर्ड परीक्षा की समय-सारणी जारी, फरवरी के दूसरे सप्ताह से शुरू होंगी परीक्षाएँ",
    category: { slug: "education", name: "शिक्षा" },
    image: img("astra-exam", "परीक्षा देते छात्र (डेमो चित्र)"),
    publishedAt: "2026-12-02T09:00:00Z",
  },
];
