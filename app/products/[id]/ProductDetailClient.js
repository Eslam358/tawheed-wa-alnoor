"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/components/CartContext";
import ProductImage from "@/components/common/ProductImage";
import LoadingButton from "@/components/ui/LoadingButton";
import {
  findVariant,
  getOptionNames,
  getImageForSelection,
  getOptionValues,
  getSwatchImage,
  hasVariantChoice,
  isColorOption,
  isValueAvailable,
  variantLabel,
} from "@/lib/variants";

const COLLAPSED_THUMBNAILS = 10;
const LOW_STOCK_THRESHOLD = 5;

export default function ProductDetailClient({ product }) {
  const { addItem } = useCart();
  const router = useRouter();
  const [qty, setQty] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [imageOverride, setImageOverride] = useState(null); // صورة خيار مش موجودة في المعرض
  const [showAllThumbnails, setShowAllThumbnails] = useState(false);
  const [added, setAdded] = useState(false);
  const [isNavigating, startNavigation] = useTransition();
  const [selected, setSelected] = useState({});

  const variants = product.variants || [];
  const needsChoice = hasVariantChoice(product);
  const optionNames = needsChoice ? getOptionNames(variants) : [];
  const selectedVariant = needsChoice ? findVariant(variants, selected) : null;
  const allChosen = optionNames.every((name) => selected[name] != null);

  const price = selectedVariant ? selectedVariant.price : product.price;
  const availableStock = needsChoice ? selectedVariant?.stock ?? 0 : product.stock;
  const canBuy = needsChoice ? !!selectedVariant && selectedVariant.stock > 0 : product.stock > 0;
  const isSoldOut = product.stock <= 0;
  const hasDiscount = !needsChoice && product.compareAtPrice && product.compareAtPrice > product.price;

  const images = product.images || [];
  const thumbnailsExpanded = showAllThumbnails || activeImage >= COLLAPSED_THUMBNAILS;
  const visibleThumbnails = thumbnailsExpanded ? images : images.slice(0, COLLAPSED_THUMBNAILS);
  const displayedImage = imageOverride || images[activeImage];

  function chooseOption(name, value) {
    const next = { ...selected, [name]: value };
    // لو اختيار تاني بقى مش متاح مع القيمة الجديدة، نشيله بدل ما نسيب تركيبة غلط
    for (const other of optionNames) {
      if (other === name || next[other] == null) continue;
      const { [other]: _removed, ...rest } = next;
      if (!isValueAvailable(variants, other, next[other], rest)) delete next[other];
    }
    setSelected(next);
    setQty(1);

    // الصورة تتغيّر حسب اللون/الخيار المختار
    const variantImage = getImageForSelection(variants, next);
    if (variantImage) {
      const index = images.indexOf(variantImage);
      if (index >= 0) {
        setActiveImage(index);
        setImageOverride(null);
      } else {
        setImageOverride(variantImage);
      }
    }
  }

  function showThumbnail(index) {
    setActiveImage(index);
    setImageOverride(null);
  }

  function addToCart() {
    const variant = selectedVariant && {
      _id: selectedVariant._id,
      price: selectedVariant.price,
      stock: selectedVariant.stock,
      image: selectedVariant.image,
      label: variantLabel(selectedVariant),
    };
    addItem(product, qty, variant);
  }

  function handleAdd() {
    if (added) return; // منع الضغط المتكرر
    addToCart();
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  }

  function handleBuyNow() {
    // بنستخدم transition: isNavigating بيفضل true لحد ما صفحة السلة تفتح فعلاً (علامة تحميل + منع الضغط المتكرر)
    addToCart();
    startNavigation(() => router.push("/cart"));
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 grid md:grid-cols-2 gap-8">
      <div>
        <div className="relative aspect-square rounded-2xl bg-sand-100 overflow-hidden mb-3">
          {displayedImage ? (
            <ProductImage
              src={displayedImage}
              alt={product.name}
              sizes="(min-width: 768px) 50vw, 100vw"
              priority
              className="object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-6xl text-brand-900/20">
              🛍️
            </div>
          )}
        </div>
        {images.length > 1 && (
          <div className="flex flex-wrap gap-2">
            {visibleThumbnails.map((img, i) => (
              <button
                key={i}
                onClick={() => showThumbnail(i)}
                aria-label={`صورة ${i + 1}`}
                className={`relative h-16 w-16 rounded-lg overflow-hidden border-2 ${
                  !imageOverride && activeImage === i ? "border-sale-500" : "border-transparent"
                }`}
              >
                <ProductImage src={img} alt="" sizes="64px" className="object-cover" />
              </button>
            ))}
            {!thumbnailsExpanded && images.length > COLLAPSED_THUMBNAILS && (
              <button
                onClick={() => setShowAllThumbnails(true)}
                className="h-16 w-16 rounded-lg border border-sand-200 bg-white text-sm text-ink/60 hover:bg-sand-100"
              >
                +{images.length - COLLAPSED_THUMBNAILS}
              </button>
            )}
          </div>
        )}
      </div>

      <div>
        {product.category?.name && (
          <span className="text-xs font-medium text-brand-700 bg-brand-50 rounded-full px-3 py-1">
            {product.category.name}
          </span>
        )}
        <h1 className="font-display text-2xl md:text-3xl text-ink mt-3 mb-2">
          {product.name}
        </h1>

        <div className="flex items-baseline gap-3 mb-4">
          <span className="text-2xl font-bold text-brand-900">
            {needsChoice && !selectedVariant && (
              <span className="text-sm font-normal text-ink/50">ابتداءً من </span>
            )}
            {price} ج.م
          </span>
          {hasDiscount && (
            <span className="text-base text-ink/40 line-through">
              {product.compareAtPrice} ج.م
            </span>
          )}
        </div>

        {needsChoice && !isSoldOut && (
          <div className="mb-5 space-y-4">
            {optionNames.map((name) => (
              <div key={name}>
                <p className="text-sm font-semibold mb-2">
                  {name}
                  {selected[name] != null && (
                    <span className="font-normal text-ink/60"> : {selected[name]}</span>
                  )}
                </p>
                <div className="flex flex-wrap gap-2">
                  {getOptionValues(variants, name).map((value) => {
                    const { [name]: _ignored, ...others } = selected;
                    const available = isValueAvailable(variants, name, value, others);
                    const isSelected = selected[name] === value;
                    const swatch = isColorOption(name) ? getSwatchImage(variants, name, value) : null;
                    return (
                      <button
                        key={value}
                        type="button"
                        disabled={!available}
                        aria-pressed={isSelected}
                        onClick={() => chooseOption(name, value)}
                        className={`flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm transition ${
                          isSelected
                            ? "border-brand-900 bg-brand-900 text-white"
                            : available
                            ? "border-sand-200 bg-white hover:border-brand-700"
                            : "border-sand-200 bg-sand-100 text-ink/30 line-through cursor-not-allowed"
                        }`}
                      >
                        {swatch && (
                          <span className="relative h-6 w-6 shrink-0 overflow-hidden rounded">
                            <ProductImage src={swatch} alt="" sizes="24px" className="object-cover" />
                          </span>
                        )}
                        {value}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        <p className="text-ink/70 leading-relaxed whitespace-pre-line mb-6">
          {product.description || "لا يوجد وصف لهذا المنتج بعد."}
        </p>

        <p className="text-sm mb-4" role="status">
          {isSoldOut ? (
            <span className="text-red-600">غير متوفر حالياً</span>
          ) : needsChoice && !allChosen ? (
            <span className="text-ink/60">اختر {optionNames.join(" و")} لإضافة المنتج للسلة</span>
          ) : needsChoice && !selectedVariant ? (
            <span className="text-red-600">التركيبة دي غير متاحة، جرّب اختيار تاني</span>
          ) : availableStock <= 0 ? (
            <span className="text-red-600">غير متوفر حالياً</span>
          ) : availableStock <= LOW_STOCK_THRESHOLD ? (
            <span className="text-sale-600">متبقي {availableStock} فقط</span>
          ) : (
            <span className="text-brand-700">✓ متوفر</span>
          )}
        </p>

        {!isSoldOut && (
          <>
            <div className="flex items-center gap-3 mb-5">
              <span className="text-sm">الكمية:</span>
              <div className="flex items-center border border-sand-200 rounded-full">
                <button
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="تقليل الكمية"
                  className="px-3 py-1 text-lg"
                >
                  −
                </button>
                <span className="px-3">{qty}</span>
                <button
                  onClick={() => setQty((q) => Math.min(Math.max(availableStock, 1), q + 1))}
                  aria-label="زيادة الكمية"
                  className="px-3 py-1 text-lg"
                >
                  +
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <LoadingButton
                onClick={handleAdd}
                disabled={!canBuy || added || isNavigating}
                className="flex-1 rounded-full border-2 border-brand-900 py-3 font-semibold text-brand-900 hover:bg-brand-50 transition"
              >
                {added ? "تمت الإضافة ✓" : "أضف للسلة"}
              </LoadingButton>
              <LoadingButton
                onClick={handleBuyNow}
                loading={isNavigating}
                loadingText="جارِ التحويل للسلة..."
                disabled={!canBuy}
                className="flex-1 rounded-full bg-brand-900 py-3 font-semibold text-sand-50 hover:bg-brand-800 transition"
              >
                اشترِ الآن
              </LoadingButton>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
