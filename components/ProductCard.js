"use client";

import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/components/CartContext";
import { hasVariantChoice } from "@/lib/variants";
import ProductImage from "@/components/common/ProductImage";

export default function ProductCard({ product }) {
  const { addItem } = useCart();
  const [justAdded, setJustAdded] = useState(false);
  const needsChoice = hasVariantChoice(product);
  const isUnavailable = product.stock === 0;
  const hasDiscount =
    product.compareAtPrice && product.compareAtPrice > product.price;
  const discountPercent = hasDiscount
    ? Math.round(100 - (product.price / product.compareAtPrice) * 100)
    : 0;

  return (
    <div className="card-hover group rounded-lg border border-sand-200 bg-white overflow-hidden">
      <Link href={`/products/${product._id}`} className="block">
        <div className="relative aspect-square bg-sand-100 overflow-hidden">
          {product.images?.[0] ? (
            <ProductImage
              src={product.images[0]}
              alt={product.name}
              sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
              className="object-cover group-hover:scale-105 transition duration-300"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-4xl text-brand-900/15">
              🛍️
            </div>
          )}
          {hasDiscount && (
            <span className="absolute top-2 right-2 rounded bg-sale-500 px-2 py-1 text-[11px] font-bold text-white">
              -{discountPercent}%
            </span>
          )}
        </div>
        <div className="p-3">
          <h3 className="line-clamp-2 text-sm font-medium text-ink min-h-[2.5rem]">
            {product.name}
          </h3>
          {product.description && (
            <p className="line-clamp-2 text-xs text-ink/50 mt-1 min-h-[2rem]">
              {product.description}
            </p>
          )}
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-ink font-bold">
              {needsChoice && <span className="text-xs font-normal text-ink/50">من </span>}
              {product.price} ج.م
            </span>
            {hasDiscount && (
              <span className="text-xs text-ink/40 line-through">
                {product.compareAtPrice} ج.م
              </span>
            )}
          </div>
        </div>
      </Link>
      <div className="px-3 pb-3">
        {needsChoice && !isUnavailable ? (
          <Link
            href={`/products/${product._id}`}
            className="block w-full rounded-md border border-brand-900 py-2 text-center text-sm font-semibold text-brand-900 hover:bg-brand-50 transition"
          >
            اختر المقاس / الخيارات
          </Link>
        ) : (
          <button
            onClick={() => {
              addItem(product, 1);
              setJustAdded(true);
              setTimeout(() => setJustAdded(false), 1200);
            }}
            disabled={isUnavailable || justAdded}
            className="w-full rounded-md bg-brand-900 py-2 text-sm font-semibold text-white hover:bg-brand-800 transition disabled:bg-gray-300 disabled:cursor-not-allowed"
          >
            {isUnavailable ? "غير متوفر" : justAdded ? "تمت الإضافة ✓" : "أضف للسلة"}
          </button>
        )}
      </div>
    </div>
  );
}
