"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

/**
 * شجرة الأقسام في القائمة الجانبية: كل قسم رئيسي قابل للفتح، وتحته الفروع
 * والأقسام التفصيلية. بنستخدم <details> عشان يشتغل من غير state ويكون سهل الاستخدام بلوحة المفاتيح.
 */
export default function SidebarCategories({ sidebarId }) {
  const [tree, setTree] = useState([]);

  useEffect(() => {
    fetch("/api/categories?tree=1")
      .then((r) => r.json())
      .then((data) => setTree(Array.isArray(data) ? data : []))
      .catch(() => {});
  }, []);

  if (tree.length === 0) return null;

  const closeAttr = sidebarId ? `#${sidebarId}` : undefined;
  const linkClass = "block rounded-md px-3 py-1.5 text-sm text-ink/80 hover:bg-sand-100 hover:text-brand-700";

  return (
    <div className="px-4 pb-4">
      <p className="px-3 text-xs font-semibold text-ink/40 mb-1">الأقسام</p>
      <div className="space-y-0.5">
        {tree.map((root) => (
          <details key={root._id} className="group rounded-md">
            <summary className="flex cursor-pointer list-none items-center justify-between rounded-md px-3 py-2 text-sm font-medium text-ink hover:bg-sand-100 [&::-webkit-details-marker]:hidden">
              <span className="flex items-center gap-2">
                <span>{root.icon}</span>
                <span>{root.name}</span>
              </span>
              <span className="text-ink/40 transition group-open:rotate-180" aria-hidden="true">
                ▾
              </span>
            </summary>
            <div className="pb-2 ps-3">
              <Link
                href={`/products?category=${root._id}`}
                data-hs-overlay={closeAttr}
                className={`${linkClass} font-medium text-brand-800`}
              >
                كل {root.name}
              </Link>
              {root.children.map((sub) => (
                <div key={sub._id} className="mt-1">
                  <Link
                    href={`/products?category=${sub._id}`}
                    data-hs-overlay={closeAttr}
                    className={`${linkClass} font-semibold text-ink`}
                  >
                    {sub.name}
                  </Link>
                  {sub.children.map((leaf) => (
                    <Link
                      key={leaf._id}
                      href={`/products?category=${leaf._id}`}
                      data-hs-overlay={closeAttr}
                      className={`${linkClass} ps-6`}
                    >
                      {leaf.name}
                    </Link>
                  ))}
                </div>
              ))}
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}
