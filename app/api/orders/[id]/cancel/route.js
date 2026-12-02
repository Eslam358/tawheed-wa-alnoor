import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import { requireAuth } from "@/lib/authHelpers";
import { apiError } from "@/lib/apiResponse";
import { cancelOrder, OrderValidationError } from "@/lib/services/orderService";
import { invalidateCategoryCache } from "@/lib/services/categoryService";

// POST /api/orders/[id]/cancel  { reason?: string } — العميل بيلغي طلبه، والأدمن أي طلب
export async function POST(request, { params }) {
  const { id } = await params;
  const { session, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const { reason } = await request.json().catch(() => ({}));
  await dbConnect();

  try {
    const order = await cancelOrder({
      orderId: id,
      requester: { id: session.user.id, role: session.user.role },
      reason,
    });
    invalidateCategoryCache(); // المخزون رجع، فعدّاد الأقسام ممكن يتغيّر
    return NextResponse.json({ message: "تم إلغاء الطلب", order });
  } catch (err) {
    if (err instanceof OrderValidationError) return apiError(err.message, err.status);
    console.error("خطأ في إلغاء الطلب:", err);
    return apiError("تعذّر إلغاء الطلب، حاول مرة أخرى", 500);
  }
}
