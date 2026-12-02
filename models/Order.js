import mongoose from "mongoose";

const OrderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
    name: String,
    image: String,
    price: Number,
    quantity: { type: Number, default: 1 },
    variantId: { type: mongoose.Schema.Types.ObjectId },
    variantLabel: String, // مثال: "XL / أسود"
  },
  { _id: false }
);

const OrderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    items: [OrderItemSchema],
    shippingAddress: {
      fullName: String,
      phone: String,
      city: String,
      area: String,
      street: String,
      notes: String,
    },
    paymentMethod: {
      type: String,
      enum: ["cod", "card"],
      default: "cod",
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed"],
      default: "pending",
    },
    stripeSessionId: String,
    itemsPrice: Number,
    shippingPrice: { type: Number, default: 0 },
    totalPrice: Number,
    stockNote: String,
    cancelledAt: Date,
    cancelledBy: { type: String, enum: ["customer", "admin"] },
    cancelReason: String,
    status: {
      type: String,
      enum: ["قيد المراجعة", "قيد التجهيز", "تم الشحن", "تم التسليم", "ملغي"],
      default: "قيد المراجعة",
    },
  },
  { timestamps: true }
);

export default mongoose.models.Order || mongoose.model("Order", OrderSchema);
