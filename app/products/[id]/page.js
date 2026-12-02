import dbConnect from "@/lib/dbConnect";
import Product from "@/models/Product";
import { notFound } from "next/navigation";
import Breadcrumbs from "@/components/Breadcrumbs";
import { getBreadcrumb } from "@/lib/services/categoryService";
import ProductDetailClient from "./ProductDetailClient";

export const dynamic = "force-dynamic";

async function getProduct(id) {
  await dbConnect();
  try {
    const product = await Product.findById(id).populate("category", "name");
    if (!product) return null;
    return JSON.parse(JSON.stringify(product));
  } catch {
    return null;
  }
}

export default async function ProductPage({ params }) {
  const { id } = await params;
  const product = await getProduct(id);
  if (!product) return notFound();

  const trail = product.category?._id ? await getBreadcrumb(product.category._id) : [];
  const breadcrumbItems = [
    { label: "الرئيسية", href: "/" },
    { label: "المنتجات", href: "/products" },
    ...trail.map((node) => ({ label: node.name, href: `/products?category=${node._id}` })),
    { label: product.name },
  ];

  return (
    <>
      <div className="mx-auto max-w-6xl px-4 pt-6">
        <Breadcrumbs items={breadcrumbItems} />
      </div>
      <ProductDetailClient product={product} />
    </>
  );
}
