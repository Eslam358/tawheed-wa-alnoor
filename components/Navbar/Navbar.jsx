"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useSession, signOut } from "next-auth/react";
import TNLogo from "@/components/common/TNLogo";
import { useCart } from "@/components/CartContext";
import { SIDEBAR_ID } from "@/components/Sidebar/MobileSidebar";

// خيارات القسم في فلتر البحث: كل قسم رئيسي مجموعة، وتحته فروعه
function CategoryOptions({ tree }) {
  return (
    <>
      <option value="">كل الأقسام</option>
      {tree.map((root) => (
        <optgroup key={root._id} label={root.name}>
          <option value={root._id}>كل {root.name}</option>
          {root.children.map((sub) => (
            <option key={sub._id} value={sub._id}>
              {sub.name}
            </option>
          ))}
        </optgroup>
      ))}
    </>
  );
}

export default function Navbar() {
  const { data: session } = useSession();
  const { itemsCount } = useCart();
  const router = useRouter();

  const [tree, setTree] = useState([]);
  const [search, setSearch] = useState("");
  const [searchCategory, setSearchCategory] = useState("");
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  useEffect(() => {
    fetch("/api/categories?tree=1")
      .then((r) => r.json())
      .then((data) => setTree(Array.isArray(data) ? data : []))
      .catch(() => {});
  }, []);

  function handleSearch(e) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (searchCategory) params.set("category", searchCategory);
    router.push(`/products?${params.toString()}`);
    setMobileSearchOpen(false);
  }

  return (
    <header className="sticky top-0 z-40 shadow-sm">
      <div className="bg-brand-900 text-white">
        <div className="mx-auto max-w-7xl px-4">
          <div className="flex h-16 items-center justify-between gap-4">
            {/* القائمة + الشعار (موبايل) */}
            <div className="flex items-center gap-3 md:hidden">
              <button
                type="button"
                data-hs-overlay={`#${SIDEBAR_ID}`}
                aria-controls={SIDEBAR_ID}
                aria-label="فتح القائمة"
                className="text-2xl"
              >
                ☰
              </button>
            </div>

            <Link href="/" className="flex items-center gap-2 shrink-0">
              <TNLogo size={34} className="rounded-lg" />
              <span className="font-display font-extrabold md:text-lg">
                التوحيد والنور
              </span>
            </Link>

            {/* البحث + فلتر القسم (ديسكتوب) */}
            <form
              onSubmit={handleSearch}
              className="hidden md:flex flex-1 max-w-2xl"
            >
              <label htmlFor="search-category" className="sr-only">
                القسم
              </label>
              <select
                id="search-category"
                value={searchCategory}
                onChange={(e) => setSearchCategory(e.target.value)}
                className="rounded-s-md bg-sand-100 border-e border-sand-200 px-3 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-500 max-w-[9rem]"
              >
                <CategoryOptions tree={tree} />
              </select>
              <label htmlFor="site-search" className="sr-only">
                ابحث عن منتجات
              </label>
              <input
                id="site-search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                type="text"
                placeholder="ابحث عن منتجات، ماركات وأكثر..."
                className="w-full bg-sand-50 px-4 py-2.5 text-sm text-ink placeholder:text-ink/40 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
              <button
                type="submit"
                className="rounded-e-md bg-brand-700 px-5 text-white font-semibold hover:bg-brand-600 transition"
                aria-label="بحث"
              >
                🔍
              </button>
            </form>

            {/* روابط ديسكتوب */}
            <nav className="hidden md:flex items-center gap-5 text-sm shrink-0">
              {session?.user?.role === "admin" && (
                <Link href="/admin" className="hover:text-brand-200 transition">
                  لوحة التحكم
                </Link>
              )}
              {session ? (
                <>
                  <Link
                    href="/account/orders"
                    className="hover:text-brand-200 transition"
                  >
                    طلباتي
                  </Link>
                  <Link
                    href="/account"
                    className= "flex hover:text-brand-200 transition"
                  >
                    {/* 👤  */}

                    {session.user.image ? (
                      <span className="w-5 h-5 inline-block rounded-full overflow-hidden ml-2">
                        <img src={session.user.image} />
                      </span>
                    ) : (
                      "👤"
                    )}
                    {session.user.name ? session.user.name : " حسابي"}

                  </Link>
                  {/* <button
                    onClick={() => signOut({ callbackUrl: "/" })}
                    className="hover:text-brand-200 transition"
                  >
                    خروج
                  </button> */}
                </>
              ) : (
                <Link href="/login" className="hover:text-brand-200 transition">
                  👤 حسابي
                </Link>
              )}
              <Link
                href="/cart"
                className="relative flex items-center gap-1 rounded-md bg-brand-800 px-3 py-1.5 hover:bg-brand-700 transition"
              >
                🛒 السلة
                {itemsCount > 0 && (
                  <span className="absolute -top-2 -left-2 flex h-5 w-5 items-center justify-center rounded-full bg-sale-500 text-[11px] font-bold text-white">
                    {itemsCount}
                  </span>
                )}
              </Link>
              <button
                type="button"
                data-hs-overlay={`#${SIDEBAR_ID}`}
                aria-controls={SIDEBAR_ID}
                aria-label="فتح القائمة الجانبية"
                className="text-xl hover:text-brand-200 transition"
              >
                ☰
              </button>
            </nav>

            {/* السلة + البحث (موبايل) */}
            <div className="flex md:hidden items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileSearchOpen((v) => !v)}
                aria-label="بحث"
                className="text-xl"
              >
                🔍
              </button>
              <Link
                href="/cart"
                className="relative text-xl"
                aria-label="السلة"
              >
                🛒
                {itemsCount > 0 && (
                  <span className="absolute -top-2 -left-2 flex h-5 w-5 items-center justify-center rounded-full bg-sale-500 text-[11px] font-bold text-white">
                    {itemsCount}
                  </span>
                )}
              </Link>
            </div>
          </div>

          {/* البحث + فلتر القسم (موبايل) */}
          {mobileSearchOpen && (
            <form onSubmit={handleSearch} className="md:hidden pb-3 space-y-2">
              <select
                value={searchCategory}
                onChange={(e) => setSearchCategory(e.target.value)}
                className="w-full rounded-md bg-sand-50 px-3 py-2 text-sm text-ink focus:outline-none"
              >
                <CategoryOptions tree={tree} />
              </select>
              <div className="flex">
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  type="text"
                  placeholder="ابحث عن منتج..."
                  className="w-full rounded-s-md bg-sand-50 px-4 py-2.5 text-sm text-ink focus:outline-none"
                />
                <button className="rounded-e-md bg-brand-700 px-4 text-white font-semibold">
                  🔍
                </button>
              </div>
            </form>
          )}
        </div>

        {/* شريط لون البراند المميّز */}
        <div className="h-1 bg-gradient-to-l from-brand-500 via-sale-500 to-brand-500" />
      </div>

      {/* شريط الأقسام الرئيسية (ديسكتوب) — القائمة الكبيرة بتظهر لما تقف على القسم */}
      {tree.length > 0 && (
        <nav
          aria-label="الأقسام"
          className="hidden md:block relative bg-sand-50 border-b border-sand-200"
        >
          <div className="mx-auto max-w-7xl px-4">
            <ul className="flex flex-wrap items-center text-sm text-ink/80">
              {tree.map((root) => (
                <li key={root._id} className="group">
                  <Link
                    href={`/products?category=${root._id}`}
                    className="block px-3 py-2.5 font-medium hover:text-brand-700 focus-visible:text-brand-700"
                  >
                    {root.name}
                  </Link>
                  {root.children.length > 0 && (
                    <div className="invisible opacity-0 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100 transition absolute inset-x-0 top-full z-50 border-b border-sand-200 bg-white shadow-lg">
                      <div className="mx-auto max-w-7xl px-4 py-5 grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-5">
                        {root.children.map((sub) => (
                          <div key={sub._id}>
                            <Link
                              href={`/products?category=${sub._id}`}
                              className="block mb-1.5 font-bold text-brand-900 hover:text-brand-700"
                            >
                              {sub.name}
                            </Link>
                            <ul className="space-y-1">
                              {sub.children.map((leaf) => (
                                <li key={leaf._id}>
                                  <Link
                                    href={`/products?category=${leaf._id}`}
                                    className="text-ink/70 hover:text-brand-700"
                                  >
                                    {leaf.name}
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </li>
              ))}
              <li>
                <Link href="/offers" className="block px-3 py-2.5 font-bold text-sale-500 hover:text-sale-600">
                  🔥 العروض
                </Link>
              </li>
            </ul>
          </div>
        </nav>
      )}
    </header>
  );
}
