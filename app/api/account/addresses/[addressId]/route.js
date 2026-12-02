import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import User from "@/models/User";
import { requireAuth } from "@/lib/authHelpers";
import { apiError } from "@/lib/apiResponse";
import { savedAddressSchema, formatZodError } from "@/lib/validation";

async function loadUserAndAddress(userId, addressId) {
  await dbConnect();
  const user = await User.findById(userId);
  return { user, address: user?.addresses.id(addressId) };
}

// PUT -> تعديل عنوان محفوظ
export async function PUT(request, { params }) {
  const { addressId } = await params;
  const { session, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const parsed = savedAddressSchema.safeParse(await request.json());
  if (!parsed.success) return apiError(formatZodError(parsed.error).message, 400);

  const { user, address } = await loadUserAndAddress(session.user.id, addressId);
  if (!address) return apiError("العنوان غير موجود", 404);

  address.set(parsed.data);
  await user.save();
  return NextResponse.json(user.addresses);
}

// DELETE -> حذف عنوان محفوظ
export async function DELETE(request, { params }) {
  const { addressId } = await params;
  const { session, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const { user, address } = await loadUserAndAddress(session.user.id, addressId);
  if (!address) return apiError("العنوان غير موجود", 404);

  user.addresses.pull(addressId);
  await user.save();
  return NextResponse.json(user.addresses);
}
