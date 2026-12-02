"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Skeleton from "@/components/Skeleton";
import ProductImage from "@/components/common/ProductImage";
import OrderStatusBadge from "@/components/account/OrderStatusBadge";
import CancelOrderButton from "@/components/account/CancelOrderButton";

const STEPS = ["قيد المراجعة", "قيد التجهيز", "تم الشحن", "تم التسليم"];

export default function AccountOrderDetailPage() {
  const { id } = useParams();
  const searchParams = useSearchParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/orders/${id}`)
      .then((r) => r.json())
      .then(setOrder)
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }
  if (!order || order.success === false || order.error) {
    return (
      <div className="rounded-xl border border-sand-200 bg-white p-10 text-center">
        <p className="mb-4 text-ink/60">لم يتم العثور على الطلب</p>
        <Link href="/account/orders" className="text-brand-700 font-medium hover:underline">
          ← رجوع لطلباتي
        </Link>
      </div>
    );
  }

  const isCancelled = order.status === "ملغي";
  const currentStep = STEPS.indexOf(order.status);

  return (
    <div className="space-y-4">
      {searchParams.get("paid") === "true" && (
        <div className="rounded-lg border border-brand-200 bg-brand-50 p-4 text-center text-brand-800">
          ✓ تم الدفع بنجاح! شكراً لثقتك بنا.
        </div>
      )}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/account/orders" className="text-sm text-brand-700 hover:underline">
            ← طلباتي
          </Link>
          <h1 className="font-display text-2xl text-brand-900">طلب #{order._id.slice(-6)}</h1>
          <p className="text-sm text-ink/50">{new Date(order.createdAt).toLocaleString("ar-EG")}</p>
        </div>
        <div className="flex items-center gap-3">
          <OrderStatusBadge status={order.status} />
          <CancelOrderButton order={order} onCancelled={(updated) => setOrder((prev) => ({ ...prev, ...updated }))} />
        </div>
      </div>

      {/* تتبع الحالة */}
      <div className="rounded-xl border border-sand-200 bg-white p-5">
        {isCancelled ? (
          <div role="status">
            <p className="font-semibold text-red-700">الطلب ده اتلغى</p>
            <p className="mt-1 text-sm text-ink/60">
              {order.cancelledAt && new Date(order.cancelledAt).toLocaleString("ar-EG")}
              {order.cancelledBy === "admin" ? " — من خدمة العملاء" : " — بطلب منك"}
              {order.cancelReason ? ` — السبب: ${order.cancelReason}` : ""}
            </p>
          </div>
        ) : (
          <ol className="grid grid-cols-4 gap-2 text-center text-xs">
            {STEPS.map((step, index) => (
              <li key={step} className="flex flex-col items-center gap-1.5">
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-sm ${
                    index <= currentStep ? "bg-brand-900 text-white" : "bg-sand-100 text-ink/40"
                  }`}
                >
                  {index <= currentStep ? "✓" : index + 1}
                </span>
                <span className={index <= currentStep ? "font-semibold text-brand-900" : "text-ink/40"}>{step}</span>
              </li>
            ))}
          </ol>
        )}
      </div>

      <div className="rounded-xl border border-sand-200 bg-white p-5">
        <h2 className="mb-3 font-semibold">المنتجات</h2>
        <div className="space-y-3">
          {order.items.map((item, i) => (
            <div key={i} className="flex items-center gap-3 text-sm">
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-sand-100">
                {item.image && <ProductImage src={item.image} alt={item.name} sizes="56px" className="object-cover" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2">{item.name}</p>
                {item.variantLabel && <p className="text-xs text-ink/60">{item.variantLabel}</p>}
                <p className="text-xs text-ink/50">
                  {item.price} ج.م × {item.quantity}
                </p>
              </div>
              <span className="font-medium">{item.price * item.quantity} ج.م</span>
            </div>
          ))}
        </div>
        <div className="mt-4 space-y-1 border-t border-sand-200 pt-3 text-sm">
          <div className="flex justify-between">
            <span>المنتجات</span>
            <span>{order.itemsPrice} ج.م</span>
          </div>
          <div className="flex justify-between">
            <span>الشحن</span>
            <span>{order.shippingPrice === 0 ? "مجاني" : `${order.shippingPrice} ج.م`}</span>
          </div>
          <div className="flex justify-between border-t border-sand-200 pt-2 font-bold text-brand-900">
            <span>الإجمالي</span>
            <span>{order.totalPrice} ج.م</span>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-sand-200 bg-white p-5 text-sm">
          <h2 className="mb-2 font-semibold">الدفع</h2>
          <p>{order.paymentMethod === "cod" ? "💵 الدفع عند الاستلام" : "💳 بطاقة"}</p>
          <p className="text-ink/60">{order.paymentStatus === "paid" ? "✓ مدفوع" : "لسه ما اتدفعش"}</p>
        </div>
        <div className="rounded-xl border border-sand-200 bg-white p-5 text-sm">
          <h2 className="mb-2 font-semibold">عنوان الشحن</h2>
          <p className="text-ink/70 leading-relaxed">
            {order.shippingAddress.fullName} — {order.shippingAddress.phone}
            <br />
            {order.shippingAddress.city}
            {order.shippingAddress.area ? `، ${order.shippingAddress.area}` : ""}
            <br />
            {order.shippingAddress.street}
          </p>
        </div>
      </div>
    </div>
  );
}
