import mongoose from "mongoose";

/**
 * خيار شراء (مقاس / لون ...). المنتج اللي ليه أكتر من variant لازم العميل
 * يختار واحد منهم، والمخزون والسعر بيتحسبوا على مستوى الـ variant.
 * options مثال: { "مقاس": "XL", "لون": "أسود" }
 */
const VariantSchema = new mongoose.Schema({
  sku: String,
  price: { type: Number, required: true },
  stock: { type: Number, default: 0 },
  image: String, // صورة الخيار (مثلاً صورة اللون) — بتظهر لما العميل يختاره
  options: { type: mongoose.Schema.Types.Mixed, default: {} },
});

const ProductSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    description: { type: String, default: "" },
    price: { type: Number, required: true }, // لو في variants: أقل سعر بينهم
    compareAtPrice: { type: Number }, // السعر قبل الخصم
    images: [{ type: String }],
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    stock: { type: Number, default: 0 }, // لو في variants: مجموع مخزونهم
    sku: { type: String },
    variants: [VariantSchema],
    sourceId: Number, // رقم المنتج في المصدر الأصلي (للاستيراد بدون تكرار)
    rating: { type: Number, default: 0 },
    numReviews: { type: Number, default: 0 },
    isFeatured: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

ProductSchema.index({ name: "text", description: "text" });
ProductSchema.index({ category: 1, isActive: 1 });
ProductSchema.index({ sourceId: 1 });

export default mongoose.models.Product ||
  mongoose.model("Product", ProductSchema);
