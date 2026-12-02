"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import LoadingButton from "@/components/ui/LoadingButton";

// المنتج يتربط بقسم "تفصيلي" (آخر مستوى): بنجمّعهم تحت مسارهم (رئيسي › فرعي)
function getCategoryGroups(tree) {
  const groups = [];
  for (const root of tree) {
    if (root.children.length === 0) {
      groups.push({ label: root.name, options: [root] });
      continue;
    }
    for (const sub of root.children) {
      if (sub.children.length > 0) {
        groups.push({ label: `${root.name} › ${sub.name}`, options: sub.children });
      } else {
        groups.push({ label: root.name, options: [sub] });
      }
    }
  }
  return groups;
}

export default function ProductForm({ initialProduct = null }) {
  const router = useRouter();
  const isEdit = !!initialProduct;
  const [tree, setTree] = useState([]);
  const [variants, setVariants] = useState(
    (initialProduct?.variants || []).map((v) => ({
      _id: v._id,
      sku: v.sku || "",
      price: v.price,
      stock: v.stock ?? 0,
      image: v.image,
      options: v.options || {},
    }))
  );
  // لو المنتج ليه أكتر من variant، السعر والمخزون بيتحسبوا منهم تلقائياً
  const hasVariantChoice = variants.length > 1;
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: initialProduct?.name || "",
    description: initialProduct?.description || "",
    price: initialProduct?.price || "",
    compareAtPrice: initialProduct?.compareAtPrice || "",
    category: initialProduct?.category?._id || initialProduct?.category || "",
    stock: initialProduct?.stock ?? 0,
    sku: initialProduct?.sku || "",
    images: initialProduct?.images?.join(", ") || "",
    isFeatured: initialProduct?.isFeatured || false,
    isActive: initialProduct?.isActive ?? true,
  });

  useEffect(() => {
    fetch("/api/categories?tree=1&all=1")
      .then((r) => r.json())
      .then((data) => setTree(Array.isArray(data) ? data : []));
  }, []);

  function updateField(e) {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === "checkbox" ? checked : value });
  }

  function updateVariant(index, field, value) {
    setVariants((prev) =>
      prev.map((variant, i) => (i === index ? { ...variant, [field]: value } : variant))
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const payload = {
      ...form,
      price: parseFloat(form.price),
      compareAtPrice: form.compareAtPrice ? parseFloat(form.compareAtPrice) : undefined,
      stock: parseInt(form.stock, 10),
      ...(hasVariantChoice && {
        variants: variants.map((v) => ({
          _id: v._id,
          sku: v.sku,
          image: v.image,
          options: v.options,
          price: Number(v.price) || 0,
          stock: Math.max(0, parseInt(v.stock, 10) || 0),
        })),
      }),
      images: form.images
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    };

    try {
      const url = isEdit
        ? `/api/products/${initialProduct._id}`
        : "/api/products";
      const res = await fetch(url, {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "حدث خطأ");
      router.push("/admin/products");
      router.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-2xl">
      <input
        required
        name="name"
        value={form.name}
        onChange={updateField}
        placeholder="اسم المنتج"
        className="w-full rounded-lg border border-sand-200 px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-sale-600"
      />
      <textarea
        name="description"
        value={form.description}
        onChange={updateField}
        placeholder="وصف المنتج"
        rows={4}
        className="w-full rounded-lg border border-sand-200 px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-sale-600"
      />

      <div className="grid sm:grid-cols-2 gap-4">
        <input
          required
          type="number"
          step="0.01"
          name="price"
          value={hasVariantChoice ? Math.min(...variants.map((v) => Number(v.price) || 0)) : form.price}
          onChange={updateField}
          readOnly={hasVariantChoice}
          title={hasVariantChoice ? "بيتحسب من أقل سعر بين الخيارات" : undefined}
          placeholder="السعر (ج.م)"
          className="rounded-lg border border-sand-200 px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-sale-600"
        />
        <input
          type="number"
          step="0.01"
          name="compareAtPrice"
          value={form.compareAtPrice}
          onChange={updateField}
          placeholder="السعر قبل الخصم (اختياري)"
          className="rounded-lg border border-sand-200 px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-sale-600"
        />
      </div>

      <select
        required
        name="category"
        value={form.category}
        onChange={updateField}
        className="w-full rounded-lg border border-sand-200 px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-sale-600"
      >
        <option value="">اختر التصنيف</option>
        {getCategoryGroups(tree).map((group) => (
          <optgroup key={group.label} label={group.label}>
            {group.options.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </optgroup>
        ))}
      </select>

      <div className="grid sm:grid-cols-2 gap-4">
        <input
          type="number"
          name="stock"
          value={hasVariantChoice ? variants.reduce((sum, v) => sum + (parseInt(v.stock, 10) || 0), 0) : form.stock}
          onChange={updateField}
          readOnly={hasVariantChoice}
          title={hasVariantChoice ? "بيتحسب من مجموع مخزون الخيارات" : undefined}
          placeholder="الكمية بالمخزون"
          className="rounded-lg border border-sand-200 px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-sale-600"
        />
        <input
          name="sku"
          value={form.sku}
          onChange={updateField}
          placeholder="رمز المنتج SKU (اختياري)"
          className="rounded-lg border border-sand-200 px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-sale-600"
        />
      </div>

      {hasVariantChoice && (
        <div className="rounded-lg border border-sand-200 bg-white p-3">
          <p className="mb-2 text-sm font-semibold">
            المقاسات والألوان ({variants.length}) — السعر والمخزون لكل خيار
          </p>
          <div className="max-h-72 overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="text-ink/50">
                <tr>
                  <th className="p-1 text-right font-medium">الخيار</th>
                  <th className="p-1 text-right font-medium w-28">السعر</th>
                  <th className="p-1 text-right font-medium w-24">المخزون</th>
                </tr>
              </thead>
              <tbody>
                {variants.map((variant, index) => (
                  <tr key={variant._id || index} className="border-t border-sand-100">
                    <td className="p-1">{Object.values(variant.options).join(" / ") || variant.sku}</td>
                    <td className="p-1">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={variant.price}
                        onChange={(e) => updateVariant(index, "price", e.target.value)}
                        aria-label="سعر الخيار"
                        className="w-full rounded border border-sand-200 px-2 py-1"
                      />
                    </td>
                    <td className="p-1">
                      <input
                        type="number"
                        min="0"
                        value={variant.stock}
                        onChange={(e) => updateVariant(index, "stock", e.target.value)}
                        aria-label="مخزون الخيار"
                        className="w-full rounded border border-sand-200 px-2 py-1"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <input
        name="images"
        value={form.images}
        onChange={updateField}
        placeholder="روابط الصور (افصل بينها بفاصلة ,)"
        className="w-full rounded-lg border border-sand-200 px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-sale-600"
      />

      <div className="flex gap-6">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="isFeatured"
            checked={form.isFeatured}
            onChange={updateField}
          />
          منتج مميز (يظهر بالصفحة الرئيسية)
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="isActive"
            checked={form.isActive}
            onChange={updateField}
          />
          نشط (ظاهر بالمتجر)
        </label>
      </div>

      {error && <p className="text-red-600 text-sm">{error}</p>}

      <LoadingButton
          type="submit"
          loading={loading}
          loadingText="جارِ الحفظ..."
          className="rounded-full bg-brand-900 px-6 py-3 font-semibold text-sand-50 hover:bg-brand-800 transition"
        >
          {isEdit ? "حفظ التعديلات" : "إضافة المنتج"}
        </LoadingButton>
    </form>
  );
}
