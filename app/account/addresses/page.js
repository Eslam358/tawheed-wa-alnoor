"use client";

import { useEffect, useState } from "react";
import Skeleton from "@/components/Skeleton";
import LoadingButton from "@/components/ui/LoadingButton";
import { savedAddressSchema } from "@/lib/validation";

const EMPTY_FORM = { label: "المنزل", fullName: "", phone: "", city: "", area: "", street: "", notes: "" };
const MAX_ADDRESSES = 5;

export default function AddressesPage() {
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    fetch("/api/account/addresses")
      .then((r) => r.json())
      .then((data) => setAddresses(Array.isArray(data) ? data : []))
      .finally(() => setLoading(false));
  }, []);

  function validateField(field, value) {
    const schema = savedAddressSchema.shape[field];
    if (!schema) return;
    const result = schema.safeParse(value);
    setFieldErrors((prev) => ({ ...prev, [field]: result.success ? "" : result.error.issues[0].message }));
  }

  function openForm(address = null) {
    setEditingId(address?._id || null);
    setForm(address ? { ...EMPTY_FORM, ...address } : EMPTY_FORM);
    setFieldErrors({});
    setError("");
    setShowForm(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    const parsed = savedAddressSchema.safeParse(form);
    if (!parsed.success) {
      const errors = {};
      for (const issue of parsed.error.issues) errors[issue.path[0]] = issue.message;
      setFieldErrors(errors);
      setError("في بيانات محتاجة تصحيح");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(editingId ? `/api/account/addresses/${editingId}` : "/api/account/addresses", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "تعذّر حفظ العنوان");
      setAddresses(data);
      setShowForm(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!confirm("حذف العنوان ده؟")) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/account/addresses/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (res.ok) setAddresses(data);
      else alert(data.message || "تعذّر حذف العنوان");
    } finally {
      setDeletingId(null);
    }
  }

  const input = (field) =>
    `w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sale-600 ${
      fieldErrors[field] ? "border-red-400" : "border-sand-200"
    }`;

  const fields = [
    { name: "label", label: "اسم العنوان (المنزل، الشغل...)" },
    { name: "fullName", label: "الاسم بالكامل" },
    { name: "phone", label: "رقم الجوال (01xxxxxxxxx)" },
    { name: "city", label: "المدينة" },
    { name: "area", label: "الحي (اختياري)" },
  ];

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 className="font-display text-2xl text-brand-900">عناويني</h1>
        {!showForm && addresses.length < MAX_ADDRESSES && (
          <button
            onClick={() => openForm()}
            className="rounded-md bg-brand-900 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800"
          >
            + عنوان جديد
          </button>
        )}
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} noValidate className="mb-6 space-y-3 rounded-xl border border-sand-200 bg-white p-5">
          <h2 className="font-semibold">{editingId ? "تعديل العنوان" : "عنوان جديد"}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {fields.map((f) => (
              <div key={f.name}>
                <label htmlFor={`addr-${f.name}`} className="mb-1 block text-xs text-ink/50">
                  {f.label}
                </label>
                <input
                  id={`addr-${f.name}`}
                  value={form[f.name] || ""}
                  onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
                  onBlur={(e) => validateField(f.name, e.target.value)}
                  aria-invalid={!!fieldErrors[f.name]}
                  className={input(f.name)}
                />
                {fieldErrors[f.name] && <p className="mt-1 text-xs text-red-600">{fieldErrors[f.name]}</p>}
              </div>
            ))}
          </div>
          <div>
            <label htmlFor="addr-street" className="mb-1 block text-xs text-ink/50">
              اسم الشارع ورقم المبنى
            </label>
            <input
              id="addr-street"
              value={form.street || ""}
              onChange={(e) => setForm({ ...form, street: e.target.value })}
              onBlur={(e) => validateField("street", e.target.value)}
              aria-invalid={!!fieldErrors.street}
              className={input("street")}
            />
            {fieldErrors.street && <p className="mt-1 text-xs text-red-600">{fieldErrors.street}</p>}
          </div>
          <div>
            <label htmlFor="addr-notes" className="mb-1 block text-xs text-ink/50">
              ملاحظات للمندوب (اختياري)
            </label>
            <input
              id="addr-notes"
              value={form.notes || ""}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className={input("notes")}
            />
          </div>
          {error && (
            <p className="text-sm text-red-600" role="alert">
              {error}
            </p>
          )}
          <div className="flex gap-2">
            <LoadingButton
              type="submit"
              loading={saving}
              loadingText="جارِ الحفظ..."
              className="rounded-md bg-brand-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800"
            >
              حفظ العنوان
            </LoadingButton>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              disabled={saving}
              className="rounded-md border border-sand-200 px-5 py-2.5 text-sm hover:bg-sand-100 disabled:opacity-60"
            >
              إلغاء
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : addresses.length === 0 && !showForm ? (
        <div className="rounded-xl border border-sand-200 bg-white p-10 text-center">
          <p className="mb-2 text-4xl">📍</p>
          <p className="mb-4 text-ink/60">لسه ما حفظتش أي عنوان. احفظ عنوانك عشان تخلّص طلباتك أسرع.</p>
          <button onClick={() => openForm()} className="rounded-md bg-brand-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800">
            + إضافة عنوان
          </button>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {addresses.map((address) => (
            <div key={address._id} className="rounded-xl border border-sand-200 bg-white p-4 text-sm">
              <p className="mb-1 font-semibold">📍 {address.label}</p>
              <p className="leading-relaxed text-ink/70">
                {address.fullName} — {address.phone}
                <br />
                {address.city}
                {address.area ? `، ${address.area}` : ""}
                <br />
                {address.street}
              </p>
              <div className="mt-3 flex gap-3">
                <button onClick={() => openForm(address)} className="text-brand-700 hover:underline">
                  تعديل
                </button>
                <LoadingButton
                  onClick={() => handleDelete(address._id)}
                  loading={deletingId === address._id}
                  loadingText="جارِ الحذف..."
                  className="text-red-600 hover:underline"
                >
                  حذف
                </LoadingButton>
              </div>
            </div>
          ))}
        </div>
      )}
      {addresses.length >= MAX_ADDRESSES && (
        <p className="mt-3 text-xs text-ink/50">وصلت للحد الأقصى ({MAX_ADDRESSES} عناوين). احذف عنوان لو عايز تضيف جديد.</p>
      )}
    </div>
  );
}
