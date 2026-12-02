"use client";

import Image from "next/image";
import shopifyImageLoader from "@/lib/imageLoader";

/**
 * صورة منتج/قسم بـ next/image (lazy loading + srcset + من غير قفزة في التصميم).
 * لازم يكون الأب position: relative وليه مقاس (مثلاً aspect-square)، لأن الصورة بتملاه (fill).
 * sizes: عرض الصورة التقريبي على الشاشة، عشان المتصفح يختار أصغر نسخة مناسبة.
 */
export default function ProductImage({ src, alt = "", sizes = "100vw", ...props }) {
  return <Image loader={shopifyImageLoader} src={src} alt={alt} sizes={sizes} fill {...props} />;
}
