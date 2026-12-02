import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import Breadcrumbs from "@/components/Breadcrumbs";
import Pagination from "@/components/Pagination";
import { listProducts } from "@/lib/services/productService";
import { getBreadcrumb, getCategoryTree } from "@/lib/services/categoryService";
import { findNode } from "@/lib/categoryTree";

export const dynamic = "force-dynamic";

// الأقسام اللي نعرضها كفلاتر سريعة: فروع القسم الحالي، أو أخوته لو هو آخر مستوى، أو الأقسام الرئيسية
function getFilterCategories(tree, selectedId) {
  const selected = selectedId ? findNode(tree, selectedId) : null;
  if (!selected) return { items: tree, parent: null };
  if (selected.children.length > 0) return { items: selected.children, parent: selected };
  const parent = selected.parent ? findNode(tree, selected.parent) : null;
  return { items: parent ? parent.children : tree, parent };
}

export default async function ProductsPage({ searchParams }) {
  // في Next.js 15+ بقى searchParams عبارة عن Promise لازم تستناه
  const { search, category, page: pageParam } = await searchParams;

  const [{ products, total, page, pages }, tree, trail] = await Promise.all([
    listProducts({ search, category, page: pageParam }),
    getCategoryTree(),
    category ? getBreadcrumb(category) : [],
  ]);

  const { items: filterCategories, parent: filterParent } = getFilterCategories(tree, category);

  const buildHref = (targetPage) => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (category) params.set("category", category);
    if (targetPage > 1) params.set("page", String(targetPage));
    const queryString = params.toString();
    return queryString ? `/products?${queryString}` : "/products";
  };

  const breadcrumbItems = [
    { label: "الرئيسية", href: "/" },
    { label: "المنتجات", href: "/products" },
    ...trail.map((node) => ({ label: node.name, href: `/products?category=${node._id}` })),
  ];

  const pillClass = (active) =>
    `shrink-0 rounded-full px-4 py-1.5 text-sm border ${
      active ? "bg-brand-900 text-sand-50 border-brand-900" : "bg-white border-sand-200 text-ink"
    }`;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <Breadcrumbs items={breadcrumbItems} />

      <h1 className="font-display text-2xl text-brand-900 mt-3 mb-1">
        {search ? `نتائج البحث عن "${search}"` : trail.at(-1)?.name || "كل المنتجات"}
      </h1>
      <p className="text-sm text-ink/50 mb-5">{total} منتج</p>

      <div className="flex gap-2 overflow-x-auto pb-4 mb-4">
        <Link
          href={filterParent ? `/products?category=${filterParent._id}` : "/products"}
          className={pillClass(!category || category === filterParent?._id)}
        >
          {filterParent ? `كل ${filterParent.name}` : "الكل"}
        </Link>
        {filterCategories.map((cat) => (
          <Link
            key={cat._id}
            href={`/products?category=${cat._id}`}
            className={pillClass(category === cat._id)}
          >
            {cat.name}
          </Link>
        ))}
      </div>

      {products.length === 0 ? (
        <p className="text-center text-ink/50 py-16">
          لا توجد منتجات مطابقة. جرّب تصنيفاً آخر أو كلمة بحث مختلفة.
        </p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {products.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      )}

      <Pagination page={page} pages={pages} buildHref={buildHref} />
    </div>
  );
}
