"use client";

import { useEffect, useMemo, useState } from "react";

const EMPTY_FORM = { name: "", icon: "🏷️", image: "", parent: "" };
const LEVEL_LABELS = { 1: "رئيسي", 2: "فرعي", 3: "تفصيلي" };

// بيرتّب الأقسام كشجرة (الأب ثم أبناؤه) عشان تتعرض بمسافات بادئة
function orderAsTree(categories) {
  const treeCategories = categories.filter((c) => c.level >= 1);
  const childrenOf = new Map();
  for (const c of treeCategories) {
    const key = c.parent || "root";
    if (!childrenOf.has(key)) childrenOf.set(key, []);
    childrenOf.get(key).push(c);
  }
  const ordered = [];
  const walk = (parentKey) => {
    const children = (childrenOf.get(parentKey) || []).sort((a, b) =>
      a.name.localeCompare(b.name, "ar")
    );
    for (const child of children) {
      ordered.push(child);
      walk(child._id);
    }
  };
  walk("root");
  return ordered;
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState(null);

  function loadCategories() {
    setLoading(true);
    fetch("/api/categories")
      .then((r) => r.json())
      .then((data) => setCategories(Array.isArray(data) ? data : []))
      .finally(() => setLoading(false));
  }

  useEffect(loadCategories, []);

  const orderedTree = useMemo(() => orderAsTree(categories), [categories]);
  const legacyCategories = useMemo(() => categories.filter((c) => !(c.level >= 1)), [categories]);
  const parentOptions = orderedTree.filter((c) => c.level < 3);

  function updateField(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function startEdit(cat) {
    setEditingId(cat._id);
    setForm({ name: cat.name, icon: cat.icon || "🏷️", image: cat.image || "", parent: cat.parent || "" });
  }

  function resetForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      const url = editingId ? `/api/categories/${editingId}` : "/api/categories";
      const res = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "حدث خطأ");
      resetForm();
      loadCategories();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    if (!confirm("حذف هذا القسم؟")) return;
    const res = await fetch(`/api/categories/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json();
      alert(data.message || "تعذّر حذف القسم");
      return;
    }
    loadCategories();
  }

  const inputClass =
    "rounded-lg border border-sand-200 px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-sale-600";

  return (
    <div>
      <h1 className="font-display text-2xl text-brand-900 mb-6">الأقسام</h1>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-sand-200 bg-white p-5 mb-6 max-w-lg space-y-3"
      >
        <h2 className="font-semibold">{editingId ? "تعديل قسم" : "إضافة قسم جديد"}</h2>

        {!editingId && (
          <div>
            <label htmlFor="parent" className="block text-xs text-ink/50 mb-1">
              القسم الأب (سيبه فاضي لقسم رئيسي)
            </label>
            <select id="parent" name="parent" value={form.parent} onChange={updateField} className={`w-full ${inputClass}`}>
              <option value="">— قسم رئيسي —</option>
              {parentOptions.map((c) => (
                <option key={c._id} value={c._id}>
                  {"— ".repeat(c.level - 1)}
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="grid grid-cols-[80px_1fr] gap-3">
          <input
            name="icon"
            value={form.icon}
            onChange={updateField}
            aria-label="أيقونة القسم"
            placeholder="🏷️"
            className={`text-center ${inputClass}`}
          />
          <input
            required
            name="name"
            value={form.name}
            onChange={updateField}
            aria-label="اسم القسم"
            placeholder="اسم القسم"
            className={inputClass}
          />
        </div>
        <input
          name="image"
          value={form.image}
          onChange={updateField}
          aria-label="رابط صورة القسم"
          placeholder="رابط صورة القسم (اختياري)"
          className={`w-full ${inputClass}`}
        />
        {error && <p className="text-red-600 text-sm">{error}</p>}
        <div className="flex gap-2">
          <button
            type="submit"
            className="rounded-full bg-brand-900 px-5 py-2 text-sm font-semibold text-sand-50 hover:bg-brand-800"
          >
            {editingId ? "حفظ التعديلات" : "إضافة"}
          </button>
          {editingId && (
            <button type="button" onClick={resetForm} className="rounded-full border border-sand-200 px-5 py-2 text-sm">
              إلغاء
            </button>
          )}
        </div>
      </form>

      {loading ? (
        <p className="text-ink/50">جارِ التحميل...</p>
      ) : (
        <>
          <div className="rounded-xl border border-sand-200 bg-white divide-y divide-sand-100">
            {orderedTree.map((cat) => (
              <div
                key={cat._id}
                className="flex items-center justify-between gap-3 px-4 py-2.5"
                style={{ paddingInlineStart: `${1 + (cat.level - 1) * 1.5}rem` }}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span>{cat.icon}</span>
                  <span className={`truncate ${cat.level === 1 ? "font-bold" : ""}`}>{cat.name}</span>
                  <span className="text-xs text-ink/40 shrink-0">{LEVEL_LABELS[cat.level]}</span>
                  {cat.isHidden && <span className="text-xs text-ink/40 shrink-0">(مخفي)</span>}
                </span>
                <span className="flex gap-3 text-sm shrink-0">
                  <button onClick={() => startEdit(cat)} className="text-brand-700 hover:underline">
                    تعديل
                  </button>
                  <button onClick={() => handleDelete(cat._id)} className="text-red-600 hover:underline">
                    حذف
                  </button>
                </span>
              </div>
            ))}
            {orderedTree.length === 0 && (
              <p className="text-ink/40 text-center py-6">لا توجد أقسام بعد</p>
            )}
          </div>

          {legacyCategories.length > 0 && (
            <details className="mt-6 rounded-xl border border-sand-200 bg-white p-4">
              <summary className="cursor-pointer text-sm font-semibold text-ink/70">
                أقسام قديمة مخفية من الموقع ({legacyCategories.length})
              </summary>
              <p className="my-2 text-xs text-ink/50">
                دي أقسام من الهيكل القديم (من غير مستويات)، مش بتظهر في الموقع. تقدر تحذفها بعد ما تتأكد إن مفيش منتجات عليها.
              </p>
              <div className="divide-y divide-sand-100">
                {legacyCategories.map((cat) => (
                  <div key={cat._id} className="flex items-center justify-between py-1.5 text-sm">
                    <span>{cat.name}</span>
                    <button onClick={() => handleDelete(cat._id)} className="text-red-600 hover:underline">
                      حذف
                    </button>
                  </div>
                ))}
              </div>
            </details>
          )}
        </>
      )}
    </div>
  );
}
