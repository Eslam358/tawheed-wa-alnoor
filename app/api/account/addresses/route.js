import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import User from "@/models/User";
import { requireAuth } from "@/lib/authHelpers";
import { apiError } from "@/lib/apiResponse";
import { savedAddressSchema, formatZodError } from "@/lib/validation";

const MAX_ADDRESSES = 5;

// GET /api/account/addresses -> عناوين العميل المحفوظة
export async function GET() {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  await dbConnect();
  const user = await User.findById(session.user.id).select("addresses");
  return NextResponse.json(user?.addresses || []);
}

// POST /api/account/addresses -> إضافة عنوان جديد
export async function POST(request) {
  const { session, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const parsed = savedAddressSchema.safeParse(await request.json());
  if (!parsed.success) return apiError(formatZodError(parsed.error).message, 400);

  await dbConnect();
  const user = await User.findById(session.user.id);
  if (!user) return apiError("المستخدم غير موجود", 404);
  if (user.addresses.length >= MAX_ADDRESSES) {
    return apiError(`ينفع تحفظ ${MAX_ADDRESSES} عناوين بالكتير، احذف عنوان قديم الأول`, 409);
  }

  user.addresses.push(parsed.data);
  await user.save();
  return NextResponse.json(user.addresses, { status: 201 });
}
