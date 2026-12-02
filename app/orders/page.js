import { redirect } from "next/navigation";

// الرابط القديم: الطلبات بقت جوه حساب العميل
export default function OldOrdersPage() {
  redirect("/account/orders");
}
