/**
 * قواعد الطلبات (دوال نقية، بتتشارك بين السيرفر والواجهة).
 */
export const ORDER_STATUSES = ["قيد المراجعة", "قيد التجهيز", "تم الشحن", "تم التسليم", "ملغي"];
export const PAYMENT_STATUSES = ["pending", "paid", "failed"];

/** هل المخزون اتخصم فعلاً للطلب ده؟ (COD من لحظة الطلب، والبطاقة بعد تأكيد الدفع) */
export function wasStockDeducted(order) {
  return order.paymentMethod === "cod" || order.paymentStatus === "paid";
}

/**
 * هل الطلب ينفع يتلغي؟
 * - العميل: بس وهو "قيد المراجعة" (قبل بدء التجهيز)، ومش مدفوع بالبطاقة (الاسترداد محتاج خدمة العملاء).
 * - الأدمن: أي طلب لسه ماتسلّمش ومالغاش.
 */
export function getCancelEligibility(order, { isAdmin = false } = {}) {
  if (order.status === "ملغي") return { allowed: false, reason: "الطلب ده ملغي بالفعل" };
  if (order.status === "تم التسليم") return { allowed: false, reason: "الطلب اتسلّم بالفعل ومينفعش يتلغي" };
  if (isAdmin) return { allowed: true };

  if (order.paymentMethod === "card" && order.paymentStatus === "paid") {
    return {
      allowed: false,
      reason: "الطلب ده اتدفع بالبطاقة، تواصل مع خدمة العملاء لإلغائه واسترداد المبلغ",
    };
  }
  if (order.status !== "قيد المراجعة") {
    return {
      allowed: false,
      reason: "الطلب بدأ تجهيزه ومينفعش يتلغي من الموقع، تواصل مع خدمة العملاء",
    };
  }
  return { allowed: true };
}
