const STATUS_STYLES = {
  "قيد المراجعة": "bg-yellow-100 text-yellow-800",
  "قيد التجهيز": "bg-blue-100 text-blue-800",
  "تم الشحن": "bg-purple-100 text-purple-800",
  "تم التسليم": "bg-brand-100 text-brand-800",
  "ملغي": "bg-red-100 text-red-800",
};

export default function OrderStatusBadge({ status }) {
  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_STYLES[status] || "bg-gray-100 text-gray-700"}`}>
      {status}
    </span>
  );
}
