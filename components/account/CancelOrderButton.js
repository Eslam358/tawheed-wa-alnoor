"use client";

import { useState } from "react";
import { getCancelEligibility } from "@/lib/orderRules";
import LoadingButton from "@/components/ui/LoadingButton";

const REASONS = ["غيّرت رأيي", "لقيت سعر أحسن", "طلبت بالغلط", "التوصيل هياخد وقت طويل", "سبب تاني"];

/**
 * زرار إلغاء الطلب. بيظهر بس لو الطلب ينفع يتلغي حسب القواعد (lib/orderRules.js)،
 * وإلا بيشرح للعميل ليه مينفعش.
 * onCancelled(order): بيتنادى بعد الإلغاء الناجح عشان الصفحة تتحدّث.
 */
export default function CancelOrderButton({ order, onCancelled, compact = false }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState(REASONS[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const eligibility = getCancelEligibility(order);
  const isFinal = order.status === "ملغي" || order.status === "تم التسليم";

  if (!eligibility.allowed) {
    if (isFinal || compact) return null;
    return <p className="text-sm text-ink/60">{eligibility.reason}</p>;
  }

  async function confirmCancel() {
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`/api/orders/${order._id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "تعذّر إلغاء الطلب");
      setOpen(false);
      onCancelled?.(data.order);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-md border border-red-300 px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 transition"
      >
        إلغاء الطلب
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-title"
        >
          <div className="w-full max-w-sm rounded-xl bg-white p-5 shadow-xl">
            <h2 id="cancel-title" className="font-semibold text-lg mb-1">
              إلغاء الطلب #{order._id.slice(-6)}؟
            </h2>
            <p className="text-sm text-ink/60 mb-4">
              مش هتقدر ترجّع الطلب بعد الإلغاء، والمنتجات هترجع للمخزون.
            </p>

            <label htmlFor="cancel-reason" className="block text-xs text-ink/50 mb-1">
              سبب الإلغاء
            </label>
            <select
              id="cancel-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-lg border border-sand-200 px-3 py-2 text-sm"
            >
              {REASONS.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>

            {error && (
              <p className="mt-3 text-sm text-red-600" role="alert">
                {error}
              </p>
            )}

            <div className="mt-5 flex gap-2">
              <LoadingButton
                onClick={confirmCancel}
                loading={loading}
                loadingText="جارِ الإلغاء..."
                className="flex-1 rounded-md bg-red-600 py-2.5 text-sm font-semibold text-white hover:bg-red-700 transition"
              >
                تأكيد الإلغاء
              </LoadingButton>
              <button
                type="button"
                onClick={() => setOpen(false)}
                disabled={loading}
                className="flex-1 rounded-md border border-sand-200 py-2.5 text-sm hover:bg-sand-100 disabled:opacity-60"
              >
                تراجع
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
