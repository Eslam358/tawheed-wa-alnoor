import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/dbConnect";
import Order from "@/models/Order";
import User from "@/models/User";
import OrderStatusBadge from "@/components/account/OrderStatusBadge";

export const dynamic = "force-dynamic";

const IN_PROGRESS = ["قيد المراجعة", "قيد التجهيز", "تم الشحن"];

export default async function AccountOverviewPage() {
  const session = await getServerSession(authOptions);
  await dbConnect();

  const [user, orders] = await Promise.all([
    User.findById(session.user.id).select("name email phone addresses").lean(),
    Order.find({ user: session.user.id }).sort({ createdAt: -1 }).limit(100).lean(),
  ]);

  const stats = [
    { label: "كل طلباتي", value: orders.length },
    { label: "قيد التنفيذ", value: orders.filter((o) => IN_PROGRESS.includes(o.status)).length },
    { label: "تم التسليم", value: orders.filter((o) => o.status === "تم التسليم").length },
    { label: "ملغية", value: orders.filter((o) => o.status === "ملغي").length },
  ];
  const recent = orders.slice(0, 3);
  const addressCount = user?.addresses?.length || 0;

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl text-brand-900">نظرة عامة</h1>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-xl border border-sand-200 bg-white p-4">
            <p className="text-2xl font-bold text-brand-900">{stat.value}</p>
            <p className="text-xs text-ink/50">{stat.label}</p>
          </div>
        ))}
      </div>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">آخر طلباتي</h2>
          {orders.length > 0 && (
            <Link href="/account/orders" className="text-sm font-medium text-brand-700 hover:underline">
              عرض الكل
            </Link>
          )}
        </div>
        {recent.length === 0 ? (
          <div className="rounded-xl border border-sand-200 bg-white p-8 text-center">
            <p className="text-4xl mb-2">📦</p>
            <p className="text-ink/60 mb-4">لسه ما عملتش أي طلب.</p>
            <Link
              href="/products"
              className="inline-block rounded-md bg-brand-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800"
            >
              ابدأ التسوق
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {recent.map((order) => (
              <Link
                key={String(order._id)}
                href={`/account/orders/${order._id}`}
                className="block rounded-xl border border-sand-200 bg-white p-4 hover:border-brand-700 transition"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium">طلب #{String(order._id).slice(-6)}</span>
                  <OrderStatusBadge status={order.status} />
                </div>
                <p className="text-xs text-ink/50">
                  {new Date(order.createdAt).toLocaleDateString("ar-EG")} — {order.items.length} منتج
                </p>
                <p className="mt-2 font-bold text-brand-900">{order.totalPrice} ج.م</p>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="grid gap-3 sm:grid-cols-2">
        <Link href="/account/addresses" className="rounded-xl border border-sand-200 bg-white p-4 hover:border-brand-700 transition">
          <p className="font-semibold">📍 عناويني</p>
          <p className="text-sm text-ink/60">
            {addressCount > 0 ? `${addressCount} عنوان محفوظ` : "احفظ عنوانك عشان تخلّص الطلب أسرع"}
          </p>
        </Link>
        <Link href="/account/profile" className="rounded-xl border border-sand-200 bg-white p-4 hover:border-brand-700 transition">
          <p className="font-semibold">👤 بياناتي</p>
          <p className="text-sm text-ink/60">{user?.email}</p>
        </Link>
      </section>
    </div>
  );
}
