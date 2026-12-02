import Link from "next/link";
import Image from "next/image";
import dbConnect from "@/lib/dbConnect";
import Product from "@/models/Product";
import { getCategoryTree } from "@/lib/services/categoryService";
import ProductCard from "@/components/ProductCard";
import ProductCarousel from "@/components/ProductCarousel";
import CategoryCard from "@/components/CategoryCard";
import TNLogo from "@/components/common/TNLogo";

export const dynamic = "force-dynamic";

async function getData() {
  await dbConnect();
  const cardFields = { images: { $slice: 1 } }; // أول صورة بس، بعض المنتجات عندها عشرات الصور
  const [featured, deals, categories] = await Promise.all([
    Product.find({ isActive: true, isFeatured: true })
      .select(cardFields)
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
    Product.find({
      isActive: true,
      $expr: { $gt: ["$compareAtPrice", "$price"] },
    })
      .select(cardFields)
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
    getCategoryTree(),
  ]);
  return {
    featured: JSON.parse(JSON.stringify(featured)),
    deals: JSON.parse(JSON.stringify(deals)),
    categories,
  };
}

export default async function HomePage() {
  const { featured, deals, categories } = await getData();

  return (
    <div>
      {/* Hero */}
      <section className="relative bg-brand-900 text-white overflow-hidden">
        <Image
          src="/hero-banner-1.png"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-l from-brand-950/75 via-brand-900/35 to-brand-900/0" />
        <div className="relative mx-auto max-w-7xl px-4 py-12 md:py-20">
          <div className="max-w-xl">
         
            <h1 className="font-display text-3xl md:text-4xl font-extrabold leading-tight mb-3">
              خصومات تصل إلى ٥٠٪
            </h1>
            <p className="text-brand-100/80 mb-6 max-w-md">
              على الملابس، الأجهزة المنزلية، الأثاث، الرياضة وأدوات المكتب —
              عروض يومية وتوصيل سريع لباب بيتك.
            </p>
            <div className="flex gap-3">
              <Link
                href="/offers"
                className="rounded-md bg-brand-500 px-6 py-3 font-bold text-brand-950 hover:bg-brand-200 transition"
              >
                تسوّق الآن
              </Link>
              <Link
                href="/products"
                className="rounded-md border border-white/30 px-6 py-3 font-bold text-white hover:bg-white/10 transition"
              >
                كل الأقسام
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* كاروسيل ثلاثي الأبعاد يتحرك تلقائياً */}
      {featured.length > 0 && (
        <section className="bg-sand-100/60 py-8">
          <h2 className="font-display text-xl font-bold text-ink text-center mb-5">
            ✨ منتجات هتعجبك
          </h2>
          <ProductCarousel products={featured} />
        </section>
      )}

      {/* Categories */}
      {categories.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-10">
          <h2 className="font-display text-xl font-bold text-ink mb-5">
            تسوّق حسب القسم
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {categories.map((cat) => (
              <CategoryCard key={cat._id} category={cat} />
            ))}
          </div>
        </section>
      )}

      {/* Deals */}
      {deals.length > 0 && (
        <section className="bg-sale-100/40">
          <div className="mx-auto max-w-7xl px-4 py-10">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-display text-xl font-bold text-sale-600">
                🔥 عروض اليوم
              </h2>
              <Link href="/offers" className="text-sm font-semibold text-brand-700 hover:underline">
                عرض الكل
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {deals.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Featured products */}
      <section className="mx-auto max-w-7xl px-4 py-10">
        <h2 className="font-display text-xl font-bold text-ink mb-5">
          منتجات مختارة لك
        </h2>
        {featured.length === 0 ? (
          <p className="text-center text-ink/50 py-10">
            لا توجد منتجات مميزة بعد — أضِف منتجات من لوحة التحكم.
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {featured.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
