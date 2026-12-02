import mongoose from "mongoose";

/**
 * قسم في شجرة الأقسام.
 * - parent: القسم الأب (null للأقسام الرئيسية)
 * - level: 1 = رئيسي، 2 = فرعي، 3 = تفصيلي
 * الأقسام القديمة (المسطّحة) مفيهاش level، فبتتخفي تلقائياً من الشجرة.
 * - isHidden: قسم موجود لكن مش بيظهر في قوائم التنقل (زي "غير مصنف").
 */
const CategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    icon: { type: String, default: "🏷️" },
    image: String,
    parent: { type: mongoose.Schema.Types.ObjectId, ref: "Category", default: null },
    level: Number,
    isHidden: { type: Boolean, default: false },
  },
  { timestamps: true }
);

CategorySchema.index({ parent: 1 });

export default mongoose.models.Category ||
  mongoose.model("Category", CategorySchema);
