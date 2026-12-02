import { NextResponse } from "next/server";
import mongoose from "mongoose";
import dbConnect from "@/lib/dbConnect";
import Category from "@/models/Category";
import { requireAdmin } from "@/lib/authHelpers";
import { apiError } from "@/lib/apiResponse";
import {
  getCategoryTree,
  getFullCategoryTree,
  invalidateCategoryCache,
} from "@/lib/services/categoryService";

const MAX_LEVEL = 3;

function slugify(text) {
  return text
    .toString()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\u0600-\u06FFa-zA-Z0-9-]/g, "");
}

// بيضمن إن الـ slug مش مكرر (الـ slug unique في قاعدة البيانات)
async function makeUniqueSlug(name) {
  const base = slugify(name) || "category";
  let slug = base;
  let counter = 2;
  while (await Category.exists({ slug })) {
    slug = `${base}-${counter++}`;
  }
  return slug;
}

/**
 * GET /api/categories
 *   ?tree=1          → شجرة الأقسام للعرض العام (من غير الأقسام الفاضية/المخفية)
 *   ?tree=1&all=1    → شجرة كاملة للأدمن (بتشمل الأقسام الفاضية)
 *   (من غير باراميتر) → قايمة مسطّحة بكل الأقسام (للوحة التحكم)
 */
export async function GET(request) {
  const { searchParams } = new URL(request.url);

  if (searchParams.get("tree") === "1") {
    const tree =
      searchParams.get("all") === "1" ? await getFullCategoryTree() : await getCategoryTree();
    return NextResponse.json(tree);
  }

  await dbConnect();
  const categories = await Category.find().sort({ level: 1, name: 1 });
  return NextResponse.json(categories);
}

export async function POST(request) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  await dbConnect();
  const { name, icon, image, parent } = await request.json();
  if (!name?.trim()) {
    return apiError("اسم التصنيف مطلوب", 400);
  }

  let level = 1;
  let parentId = null;
  if (parent) {
    if (!mongoose.isValidObjectId(parent)) return apiError("القسم الأب غير صحيح", 400);
    const parentCategory = await Category.findById(parent);
    if (!parentCategory?.level) return apiError("القسم الأب غير موجود", 400);
    if (parentCategory.level >= MAX_LEVEL) {
      return apiError("مينفعش تضيف قسم تحت قسم تفصيلي (الحد 3 مستويات)", 400);
    }
    level = parentCategory.level + 1;
    parentId = parentCategory._id;
  }

  const category = await Category.create({
    name: name.trim(),
    icon: icon || undefined,
    image: image || undefined,
    parent: parentId,
    level,
    slug: await makeUniqueSlug(name),
  });
  invalidateCategoryCache();
  return NextResponse.json(category, { status: 201 });
}
