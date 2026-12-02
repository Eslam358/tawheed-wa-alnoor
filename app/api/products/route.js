import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import Product from "@/models/Product";
import { requireAdmin } from "@/lib/authHelpers";
import { apiError } from "@/lib/apiResponse";
import { buildProductQuery } from "@/lib/services/productService";
import { invalidateCategoryCache } from "@/lib/services/categoryService";
import { applyVariantTotals } from "@/lib/variants";

const MAX_PAGE_SIZE = 100;

function slugify(text) {
  return text
    .toString()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\u0600-\u06FFa-zA-Z0-9-]/g, "");
}

// GET /api/products?search=&category=&page=&limit=&featured=
export async function GET(request) {
  await dbConnect();
  const { searchParams } = new URL(request.url);
  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
  const limit = Math.min(
    MAX_PAGE_SIZE,
    Math.max(1, parseInt(searchParams.get("limit") || "24", 10) || 24)
  );

  const query = await buildProductQuery({
    search: searchParams.get("search") || "",
    category: searchParams.get("category") || "",
    featured: searchParams.get("featured") === "true",
  });

  const [total, products] = await Promise.all([
    Product.countDocuments(query),
    Product.find(query)
      .select({ images: { $slice: 1 } })
      .populate("category", "name slug")
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
  ]);

  return NextResponse.json({
    products,
    total,
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
  });
}

// POST /api/products (أدمن فقط)
export async function POST(request) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  await dbConnect();
  const body = applyVariantTotals(await request.json());

  if (!body.name || !body.price || !body.category) {
    return apiError("اسم المنتج والسعر والتصنيف مطلوبين", 400);
  }

  const slug = slugify(body.name) + "-" + Date.now().toString(36);

  const product = await Product.create({ ...body, slug });
  invalidateCategoryCache();
  return NextResponse.json(product, { status: 201 });
}
