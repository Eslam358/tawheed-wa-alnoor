import Product from "@/models/Product";
import dbConnect from "@/lib/dbConnect";
import { getDescendantIds } from "@/lib/services/categoryService";

export const PAGE_SIZE = 24;

// بيهرّب الرموز الخاصة بالـ regex عشان البحث يشتغل مظبوط لو المستخدم كتب رمز زي ( أو +
export function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** فلتر المنتجات المعروضة: نشطة + بحث (اسم/وصف) + قسم (بفروعه). */
export async function buildProductQuery({ search, category, featured } = {}) {
  const query = { isActive: true };
  if (search) {
    const pattern = new RegExp(escapeRegex(search), "i");
    query.$or = [{ name: pattern }, { description: pattern }];
  }
  if (category) query.category = { $in: await getDescendantIds(category) };
  if (featured) query.isFeatured = true;
  return query;
}

/**
 * قايمة منتجات مقسّمة صفحات. بنرجّع أول صورة بس لكل منتج (بعض المنتجات
 * عندها عشرات الصور وملهاش لازمة في الكروت).
 */
export async function listProducts({ search, category, page = 1, limit = PAGE_SIZE }) {
  await dbConnect();
  const query = await buildProductQuery({ search, category });
  const safePage = Math.max(1, Number(page) || 1);

  const [total, products] = await Promise.all([
    Product.countDocuments(query),
    Product.find(query)
      .select({ images: { $slice: 1 } })
      .sort({ createdAt: -1, _id: -1 })
      .skip((safePage - 1) * limit)
      .limit(limit)
      .lean(),
  ]);

  return {
    products: JSON.parse(JSON.stringify(products)),
    total,
    page: safePage,
    pages: Math.max(1, Math.ceil(total / limit)),
  };
}
