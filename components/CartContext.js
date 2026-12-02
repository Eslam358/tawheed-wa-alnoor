"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";

const CartContext = createContext(null);

/**
 * مفتاح البند في السلة: نفس المنتج بمقاسين مختلفين = بندين منفصلين.
 * (البنود القديمة اللي ملهاش variant مفتاحها هو productId بس.)
 */
export function lineKeyOf(item) {
  return item.variantId ? `${item.productId}:${item.variantId}` : item.productId;
}

export function CartProvider({ children }) {
  const { data: session, status } = useSession();
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const hasMergedRef = useRef(false);

  // تحميل أولي: من localStorage (للزائر أو كنسخة احتياطية سريعة)
  useEffect(() => {
    try {
      const stored = localStorage.getItem("tawheed-cart");
      if (stored) setItems(JSON.parse(stored));
    } catch (e) {
      console.error(e);
    }
    setLoaded(true);
  }, []);

  // لما يسجّل المستخدم الدخول: هات سلته المحفوظة وادمجها مع أي حاجة في localStorage
  useEffect(() => {
    if (status !== "authenticated" || hasMergedRef.current || !loaded) return;
    hasMergedRef.current = true;

    fetch("/api/cart")
      .then((r) => r.json())
      .then((data) => {
        const dbItems = data.items || [];
        setItems((localItems) => {
          const merged = [...dbItems];
          for (const localItem of localItems) {
            const existing = merged.find((i) => lineKeyOf(i) === lineKeyOf(localItem));
            if (existing) {
              existing.quantity += localItem.quantity;
            } else {
              merged.push(localItem);
            }
          }
          return merged;
        });
      })
      .catch((e) => console.error("تعذر تحميل السلة المحفوظة:", e));
  }, [status, loaded]);

  // احفظ في localStorage دايماً (كنسخة سريعة/للزوار)
  useEffect(() => {
    if (loaded) {
      localStorage.setItem("tawheed-cart", JSON.stringify(items));
    }
  }, [items, loaded]);

  // لو مسجّل دخول، احفظ في قاعدة البيانات كل ما تتغيّر السلة
  useEffect(() => {
    if (status !== "authenticated" || !loaded || !hasMergedRef.current) return;
    fetch("/api/cart", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items }),
    }).catch((e) => console.error("تعذر حفظ السلة:", e));
  }, [items, status, loaded]);

  // variant: اختياري، لو المنتج ليه مقاسات/ألوان ({ _id, price, stock, label })
  function addItem(product, quantity = 1, variant = null) {
    const newItem = {
      productId: product._id,
      variantId: variant?._id,
      variantLabel: variant?.label,
      name: product.name,
      price: variant ? variant.price : product.price,
      image: variant?.image || product.images?.[0] || "",
      stock: variant ? variant.stock : product.stock,
      quantity,
    };
    setItems((prev) => {
      const key = lineKeyOf(newItem);
      const existing = prev.find((i) => lineKeyOf(i) === key);
      if (existing) {
        return prev.map((i) =>
          lineKeyOf(i) === key ? { ...i, quantity: i.quantity + quantity } : i
        );
      }
      return [...prev, newItem];
    });
  }

  function updateQuantity(key, quantity) {
    setItems((prev) =>
      quantity <= 0
        ? prev.filter((i) => lineKeyOf(i) !== key)
        : prev.map((i) => (lineKeyOf(i) === key ? { ...i, quantity } : i))
    );
  }

  function removeItem(key) {
    setItems((prev) => prev.filter((i) => lineKeyOf(i) !== key));
  }

  function clearCart() {
    setItems([]);
  }

  const itemsCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        itemsCount,
        subtotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart يجب أن يُستخدم داخل CartProvider");
  return ctx;
}
