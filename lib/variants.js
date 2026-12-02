/**
 * دوال نقية لاختيار المقاس/اللون (variants). مستخدمة في صفحة المنتج.
 * variant = { _id, sku, price, stock, options: { مقاس: "XL", لون: "أسود" } }
 */

export function hasVariantChoice(product) {
  return (product?.variants?.length || 0) > 1;
}

export function variantLabel(variant) {
  return Object.values(variant?.options || {}).join(" / ");
}

/** أسماء الخيارات بالترتيب (مثلاً ["مقاس", "لون"]). */
export function getOptionNames(variants) {
  const names = [];
  for (const variant of variants) {
    for (const name of Object.keys(variant.options || {})) {
      if (!names.includes(name)) names.push(name);
    }
  }
  return names;
}

export function getOptionValues(variants, optionName) {
  const values = [];
  for (const variant of variants) {
    const value = variant.options?.[optionName];
    if (value != null && !values.includes(value)) values.push(value);
  }
  return values;
}

const matches = (variant, selected, ignoreName) =>
  Object.entries(selected).every(
    ([name, value]) => name === ignoreName || variant.options?.[name] === value
  );

/** الـ variant اللي بيطابق كل الاختيارات (أو null لو الاختيار لسه ناقص). */
export function findVariant(variants, selected) {
  const names = getOptionNames(variants);
  if (names.some((name) => selected[name] == null)) return null;
  return variants.find((variant) => matches(variant, selected)) || null;
}

/** هل القيمة دي ليها variant متاح (مخزونه > 0) مع باقي الاختيارات الحالية؟ */
export function isValueAvailable(variants, optionName, value, selected) {
  return variants.some(
    (variant) =>
      variant.options?.[optionName] === value &&
      variant.stock > 0 &&
      matches(variant, selected, optionName)
  );
}

export function getPriceRange(variants) {
  const prices = variants.map((variant) => variant.price);
  return { min: Math.min(...prices), max: Math.max(...prices) };
}

/**
 * لو المنتج ليه أكتر من variant: إجمالي مخزونه = مجموع مخزون الـ variants،
 * وسعره = أقل سعر بينهم. بنطبّق ده قبل الحفظ عشان الأرقام تفضل متسقة.
 */
export function applyVariantTotals(data) {
  const variants = data?.variants;
  if (!Array.isArray(variants) || variants.length <= 1) return data;
  return {
    ...data,
    stock: variants.reduce((sum, variant) => sum + (Number(variant.stock) || 0), 0),
    price: Math.min(...variants.map((variant) => Number(variant.price) || 0)),
  };
}

/** هل الخيار ده لون؟ (بنعرض له معاينة صغيرة بصورته). */
export function isColorOption(optionName) {
  return /^(لون|الوان|ألوان|color|colour)$/i.test(String(optionName).trim());
}

/**
 * صورة الاختيار الحالي: أول خيار (يفضّل المتاح) بيطابق اللي اتختار لحد دلوقتي
 * وليه صورة. بتشتغل حتى لو اختار اللون بس ولسه ما اختارش المقاس.
 */
export function getImageForSelection(variants, selected) {
  const chosen = Object.entries(selected).filter(([, value]) => value != null);
  if (chosen.length === 0) return null;
  const candidates = variants.filter(
    (variant) => variant.image && chosen.every(([name, value]) => variant.options?.[name] === value)
  );
  return (candidates.find((variant) => variant.stock > 0) || candidates[0])?.image || null;
}

/** صورة معاينة لقيمة خيار (مثلاً صورة اللون الأسود). */
export function getSwatchImage(variants, optionName, value) {
  const variant =
    variants.find((v) => v.image && v.stock > 0 && v.options?.[optionName] === value) ||
    variants.find((v) => v.image && v.options?.[optionName] === value);
  return variant?.image || null;
}
