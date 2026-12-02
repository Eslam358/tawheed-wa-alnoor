import mongoose from "mongoose";
import dbConnect from "@/lib/dbConnect";
import Category from "@/models/Category";
import Product from "@/models/Product";
import { buildCategoryTree, collectDescendantIds, buildBreadcrumb } from "@/lib/categoryTree";

// الشجرة العامة بتتحسب من عدّ المنتجات، فبنخزّنها دقيقة واحدة بدل ما نحسبها مع كل طلب
const TREE_CACHE_TTL_MS = 60 * 1000;
let cachedTree = null;
let cachedAt = 0;

export function invalidateCategoryCache() {
  cachedTree = null;
}

/**
 * شجرة الأقسام للعرض العام (الأقسام الفاضية والمخفية مش بتظهر).
 * بيرجع كائنات عادية (plain) تنفع تتبعت لـ client components.
 */
export async function getCategoryTree() {
  if (cachedTree && Date.now() - cachedAt < TREE_CACHE_TTL_MS) return cachedTree;

  await dbConnect();
  const [categories, counts] = await Promise.all([
    Category.find().lean(),
    Product.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: "$category", count: { $sum: 1 } } },
    ]),
  ]);
  const countsById = Object.fromEntries(counts.map((row) => [String(row._id), row.count]));

  cachedTree = buildCategoryTree(categories, countsById, { pruneEmpty: true });
  cachedAt = Date.now();
  return cachedTree;
}

/** شجرة كاملة للأدمن (بتشمل الأقسام الفاضية). من غير cache. */
export async function getFullCategoryTree() {
  await dbConnect();
  const categories = await Category.find().lean();
  return buildCategoryTree(categories, {}, { pruneEmpty: false });
}

async function loadCategoryIndex() {
  await dbConnect();
  return Category.find({}, { name: 1, parent: 1, level: 1 }).lean();
}

/** ids القسم + كل فروعه، عشان فلتر القسم يشمل منتجات الفروع. */
export async function getDescendantIds(categoryId) {
  if (!mongoose.isValidObjectId(categoryId)) return [];
  return collectDescendantIds(await loadCategoryIndex(), categoryId);
}

export async function getBreadcrumb(categoryId) {
  if (!mongoose.isValidObjectId(categoryId)) return [];
  return buildBreadcrumb(await loadCategoryIndex(), categoryId);
}
