"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Skeleton from "@/components/Skeleton";
import OrderStatusBadge from "@/components/account/OrderStatusBadge";
import CancelOrderButton from "@/components/account/CancelOrderButton";

const FILTERS = [
  { label: "الكل", match: () => true },
  { label: "قيد التنفيذ", match: (o) => ["قيد المراجعة", "قيد التجهيز", "تم الشحن"].includes(o.status) },
  { label: "تم التسليم", match: (o) => o.status === "تم التسليم" },
  { label: "ملغية", match: (o) => o.status === "ملغي" },
];

export default function AccountOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterIndex, setFilterIndex] = useState(0);

  function loadOrders() {
    fetch("/api/orders")
      .then((r) => r.json())
      .then((data) => setOrders(Array.isArray(data) ? data : []))
      .finally(() => setLoading(false));
  }

  useEffect(loadOrders, []);

  function handleCancelled(updated) {
    setOrders((prev) => prev.map((o) => (o._id === updated._id ? { ...o, ...updated } : o)));
  }

  const visible = orders.filter(FILTERS[filterIndex].match);

  return (
    <div>
      <h1 className="font-display text-2xl text-brand-900 mb-4">طلباتي</h1>

      <div className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map((filter, index) => (
          <button
            key={filter.label}
            onClick={() => setFilterIndex(index)}
            aria-pressed={filterIndex === index}
            className={`rounded-full border px-4 py-1.5 text-sm ${
              filterIndex === index
                ? "border-brand-900 bg-brand-900 text-white"
                : "border-sand-200 bg-white hover:bg-sand-100"
            }`}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="rounded-xl border border-sand-200 bg-white p-4">
              <Skeleton className="mb-2 h-4 w-32" />
              <Skeleton className="mb-3 h-3 w-24" />
              <Skeleton className="h-5 w-16" />
            </div>
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-xl border border-sand-200 bg-white p-10 text-center">
          <p className="text-4xl mb-2">📦</p>
          <p className="text-ink/60 mb-4">
            {orders.length === 0 ? "لسه ما عملتش أي طلب." : "مفيش طلبات في القسم ده."}
          </p>
          <Link href="/products" className="inline-block rounded-md bg-brand-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800">
            ابدأ التسوق
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((order) => (
            <div key={order._id} className="rounded-xl border border-sand-200 bg-white p-4">
              <div className="flex items-center justify-between mb-1">
                <Link href={`/account/orders/${order._id}`} className="text-sm font-semibold text-brand-800 hover:underline">
                  طلب #{order._id.slice(-6)}
                </Link>
                <OrderStatusBadge status={order.status} />
              </div>
              <p className="text-xs text-ink/50">
                {new Date(order.createdAt).toLocaleDateString("ar-EG")} — {order.items.length} منتج —{" "}
                {order.paymentMethod === "cod" ? "الدفع عند الاستلام" : "بطاقة"}
              </p>
              <div className="mt-3 flex items-center justify-between gap-3">
                <p className="font-bold text-brand-900">{order.totalPrice} ج.م</p>
                <div className="flex items-center gap-2">
                  <CancelOrderButton order={order} compact onCancelled={handleCancelled} />
                  <Link href={`/account/orders/${order._id}`} className="rounded-md border border-sand-200 px-3 py-1.5 text-sm hover:bg-sand-100">
                    التفاصيل
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
