import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import Category from "@/models/Category";
import Product from "@/models/Product";
import { requireAdmin } from "@/lib/authHelpers";
import { apiError } from "@/lib/apiResponse";
import { invalidateCategoryCache } from "@/lib/services/categoryService";

// تعديل الاسم/الأيقونة/الصورة فقط. نقل القسم لأب تاني مش مسموح من هنا
// عشان مستويات الفروع متتلخبطش.
export async function PUT(request, { params }) {
  const { id } = await params;
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  await dbConnect();
  const { name, icon, image, isHidden } = await request.json();
  const update = {};
  if (name?.trim()) update.name = name.trim();
  if (icon !== undefined) update.icon = icon;
  if (image !== undefined) update.image = image;
  if (isHidden !== undefined) update.isHidden = !!isHidden;

  const category = await Category.findByIdAndUpdate(id, update, { new: true });
  if (!category) return apiError("القسم غير موجود", 404);
  invalidateCategoryCache();
  return NextResponse.json(category);
}

// مفيش حذف لقسم فيه فروع أو منتجات، عشان منتجات متبقاش من غير قسم
export async function DELETE(request, { params }) {
  const { id } = await params;
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  await dbConnect();
  if (await Category.exists({ parent: id })) {
    return apiError("القسم ده فيه أقسام فرعية، احذفها أو انقلها الأول", 409);
  }
  if (await Product.exists({ category: id })) {
    return apiError("القسم ده فيه منتجات، انقل المنتجات لقسم تاني الأول", 409);
  }

  await Category.findByIdAndDelete(id);
  invalidateCategoryCache();
  return NextResponse.json({ message: "تم حذف التصنيف" });
}
