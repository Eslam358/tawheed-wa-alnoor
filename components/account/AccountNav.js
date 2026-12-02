"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";

const LINKS = [
  { href: "/account", label: "نظرة عامة", icon: "🏠", exact: true },
  { href: "/account/orders", label: "طلباتي", icon: "📦" },
  { href: "/account/addresses", label: "عناويني", icon: "📍" },
  { href: "/account/profile", label: "بياناتي وكلمة المرور", icon: "👤" },
];

export default function AccountNav({ name }) {
  const pathname = usePathname();

  return (
    <aside className="mb-6 md:mb-0 md:w-60 shrink-0">
      <div className="mb-3 rounded-xl border border-sand-200 bg-white p-4">
        <p className="text-xs text-ink/50">أهلاً بيك</p>
        <p className="font-display font-bold text-brand-900 truncate">{name}</p>
      </div>
      <nav aria-label="حسابي" className="grid grid-cols-2 gap-2 md:grid-cols-1">
        {LINKS.map((link) => {
          const active = link.exact ? pathname === link.href : pathname.startsWith(link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-sm transition ${
                active
                  ? "border-brand-900 bg-brand-900 font-semibold text-white"
                  : "border-sand-200 bg-white text-ink hover:bg-sand-100"
              }`}
            >
              <span aria-hidden="true">{link.icon}</span>
              {link.label}
            </Link>
          );
        })}
        <button
          onClick={() => signOut({ callbackUrl: "/" })}
          className="flex items-center gap-2 rounded-lg border border-sand-200 bg-white px-3 py-2.5 text-sm text-red-600 hover:bg-red-50 transition"
        >
          <span aria-hidden="true">↩</span>
          تسجيل الخروج
        </button>
      </nav>
    </aside>
  );
}
