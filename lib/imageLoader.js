/**
 * Loader مخصص لـ next/image: صور المنتجات كلها على Shopify CDN، وهو بيقدر يصغّر الصورة
 * بنفسه عن طريق باراميتر width. فبنطلب من الـ CDN المقاس اللي الصفحة محتاجاه بس
 * (مثلاً 400px للكارت بدل 1946px) من غير ما نعتمد على تحسين الصور بتاع Vercel وحدوده.
 * أي رابط من مصدر تاني بيتعرض زي ما هو.
 */
const RESIZABLE_HOSTS = new Set(["tawheedwnour.com", "cdn.shopify.com"]);

export default function shopifyImageLoader({ src, width }) {
  try {
    const url = new URL(src);
    if (RESIZABLE_HOSTS.has(url.hostname)) {
      url.searchParams.set("width", String(width));
      return url.toString();
    }
  } catch {
    // رابط نسبي (صورة محلية) — بنرجّعه زي ما هو
  }
  return src;
}
