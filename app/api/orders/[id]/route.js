import { NextResponse } from "next/server";
import mongoose from "mongoose";
import dbConnect from "@/lib/dbConnect";
import Order from "@/models/Order";
import { requireAuth, requireAdmin } from "@/lib/authHelpers";
import { apiError } from "@/lib/apiResponse";
import { ORDER_STATUSES, PAYMENT_STATUSES } from "@/lib/orderRules";
import { cancelOrder, OrderValidationError } from "@/lib/services/orderService";

export async function GET(request, { params }) {
  const { id } = await params;
  const { session, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  if (!mongoose.isValidObjectId(id)) return apiError("الطلب غير موجود", 404);
  await dbConnect();
  const order = await Order.findById(id).populate("user", "name email");
  if (!order) {
    return apiError("الطلب غير موجود", 404);
  }
  if (
    session.user.role !== "admin" &&
    order.user._id.toString() !== session.user.id
  ) {
    return apiError("غير مصرح لك بعرض هذا الطلب", 403);
  }
  return NextResponse.json(order);
}

// PUT -> تحديث حالة الطلب (أدمن فقط)
export async function PUT(request, { params }) {
  const { id } = await params;
  const { session, errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  if (!mongoose.isValidObjectId(id)) return apiError("الطلب غير موجود", 404);
  const { status, paymentStatus } = await request.json();
  if (status && !ORDER_STATUSES.includes(status)) return apiError("حالة الطلب غير صحيحة", 400);
  if (paymentStatus && !PAYMENT_STATUSES.includes(paymentStatus)) return apiError("حالة الدفع غير صحيحة", 400);

  await dbConnect();
  const current = await Order.findById(id);
  if (!current) return apiError("الطلب غير موجود", 404);
  if (current.status === "ملغي") return apiError("الطلب ملغي ومينفعش يتعدّل", 409);

  // الإلغاء بيمر على نفس منطق إلغاء العميل عشان المخزون يرجع
  if (status === "ملغي") {
    try {
      await cancelOrder({ orderId: id, requester: { id: session.user.id, role: "admin" } });
    } catch (err) {
      if (err instanceof OrderValidationError) return apiError(err.message, err.status);
      throw err;
    }
    return NextResponse.json(await Order.findById(id));
  }

  const update = {};
  if (status) update.status = status;
  if (paymentStatus) update.paymentStatus = paymentStatus;
  const order = await Order.findByIdAndUpdate(id, update, { new: true });
  return NextResponse.json(order);
}
