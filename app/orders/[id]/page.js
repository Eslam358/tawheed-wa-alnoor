import { redirect } from "next/navigation";

// الرابط القديم (مثلاً من إيميلات أو روابط محفوظة): نحوّل لصفحة الطلب في حساب العميل
export default async function OldOrderPage({ params, searchParams }) {
  const { id } = await params;
  const { paid } = await searchParams;
  redirect(`/account/orders/${id}${paid ? "?paid=true" : ""}`);
}
