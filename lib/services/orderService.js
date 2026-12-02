import mongoose from "mongoose";
import Product from "@/models/Product";
import Order from "@/models/Order";
import { hasVariantChoice, variantLabel } from "@/lib/variants";
import { getCancelEligibility, wasStockDeducted } from "@/lib/orderRules";

const FREE_SHIPPING_THRESHOLD = 500;
const SHIPPING_COST = 50;

/**
 * خطأ مخصص لنفاد المخزون، بيحمل اسم المنتج اللي المشكلة فيه
 * عشان نقدر نوريه للمستخدم برسالة واضحة.
 */
export class InsufficientStockError extends Error {
  constructor(productName) {
    super(`الكمية المتاحة من "${productName}" غير كافية حالياً`);
    this.name = "InsufficientStockError";
    this.productName = productName;
  }
}

/**
 * خطأ في بيانات السلة نفسها (مثلاً منتج محتاج اختيار مقاس ومفيش اختيار).
 * الـ routes بترجّعه للعميل برسالة واضحة بدل "حصل خطأ" عامة.
 */
export class OrderValidationError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = "OrderValidationError";
    this.status = status;
  }
}

/**
 * بيعيد حساب أسعار السلة من قاعدة البيانات (منقدرش نثق بالسعر القادم
 * من العميل)، وبيتأكد إن كل منتج لسه متاح ومخزونه كافي.
 * بيرجع orderItems جاهزة للحفظ + itemsPrice + shippingPrice + totalPrice.
 */
export async function buildOrderItems(cartItems) {
  let itemsPrice = 0;
  const orderItems = [];

  for (const cartItem of cartItems) {
    const product = await Product.findById(cartItem.productId);
    if (!product || !product.isActive) continue;

    const quantity = Math.max(1, cartItem.quantity);
    let unitPrice = product.price;
    let variant = null;

    if (hasVariantChoice(product)) {
      // المنتج ده ليه مقاسات/ألوان: لازم يتحدد الاختيار، والسعر والمخزون من الـ variant
      if (!cartItem.variantId) {
        throw new OrderValidationError(`من فضلك اختر المقاس/الخيار المطلوب لـ "${product.name}"`);
      }
      variant = product.variants.id(cartItem.variantId);
      if (!variant) {
        throw new OrderValidationError(`الخيار اللي اخترته من "${product.name}" لم يعد متاحاً`);
      }
      if (variant.stock < quantity) {
        throw new InsufficientStockError(`${product.name} (${variantLabel(variant)})`);
      }
      unitPrice = variant.price;
    } else if (product.stock < quantity) {
      throw new InsufficientStockError(product.name);
    }

    itemsPrice += unitPrice * quantity;
    orderItems.push({
      product: product._id,
      name: product.name,
      image: variant?.image || product.images?.[0] || "",
      price: unitPrice,
      quantity,
      variantId: variant?._id,
      variantLabel: variant ? variantLabel(variant) : undefined,
    });
  }

  if (orderItems.length === 0) {
    throw new OrderValidationError("لا يوجد منتجات صالحة في السلة");
  }

  const shippingPrice = itemsPrice >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_COST;
  return {
    orderItems,
    itemsPrice,
    shippingPrice,
    totalPrice: itemsPrice + shippingPrice,
  };
}

/**
 * فلتر + تحديث خصم المخزون لبند واحد. لو البند ليه variant بنخصم من الـ variant
 * ومن إجمالي مخزون المنتج مع بعض (في نفس العملية الذرّية).
 */
function buildStockUpdate(item, direction) {
  const delta = direction * item.quantity;
  if (item.variantId) {
    return {
      filter:
        direction < 0
          ? { _id: item.product, variants: { $elemMatch: { _id: item.variantId, stock: { $gte: item.quantity } } } }
          : { _id: item.product, "variants._id": item.variantId },
      update: { $inc: { "variants.$.stock": delta, stock: delta } },
    };
  }
  return {
    filter: direction < 0 ? { _id: item.product, stock: { $gte: item.quantity } } : { _id: item.product },
    update: { $inc: { stock: delta } },
  };
}

function itemDisplayName(item) {
  return item.variantLabel ? `${item.name} (${item.variantLabel})` : item.name;
}

/**
 * بيخصم المخزون لكل منتجات الطلب بشكل ذرّي (atomic)، مع شرط
 * stock >= quantity في نفس الاستعلام عشان يمنع negative stock لو
 * حصل تزامن بين أكتر من طلب في نفس اللحظة.
 * لو فشل أي منتج، بيرجّع كل المنتجات اللي اتخصمت قبله (rollback يدوي)
 * ويرمي InsufficientStockError.
 */
async function decrementStock(orderItems, mongoSession) {
  const decremented = [];

  for (const item of orderItems) {
    const { filter, update } = buildStockUpdate(item, -1);
    const updated = await Product.findOneAndUpdate(filter, update, {
      new: true,
      session: mongoSession,
    });

    if (!updated) {
      // رجّع المنتجات اللي اتخصمت قبل الفشل ده
      for (const done of decremented) {
        const undo = buildStockUpdate(done, +1);
        await Product.updateOne(undo.filter, undo.update, { session: mongoSession });
      }
      throw new InsufficientStockError(itemDisplayName(item));
    }

    decremented.push(item);
  }
}

/**
 * إنشاء طلب "الدفع عند الاستلام": بيخصم المخزون فوراً لأن الطلب
 * بيتأكد مباشرة من غير خطوة دفع إلكتروني منفصلة.
 * العملية كلها جوه transaction واحدة: لو أي خطوة فشلت، كل حاجة بترجع
 * زي ما كانت (مفيش طلب ناقص أو مخزون متخصم غلط).
 */
export async function createCodOrder({ userId, cartItems, shippingAddress }) {
  const mongoSession = await mongoose.startSession();
  try {
    let order;
    await mongoSession.withTransaction(async () => {
      const { orderItems, itemsPrice, shippingPrice, totalPrice } =
        await buildOrderItems(cartItems);

      await decrementStock(orderItems, mongoSession);

      const created = await Order.create(
        [
          {
            user: userId,
            items: orderItems,
            shippingAddress,
            paymentMethod: "cod",
            paymentStatus: "pending",
            itemsPrice,
            shippingPrice,
            totalPrice,
          },
        ],
        { session: mongoSession }
      );
      order = created[0];
    });
    return order;
  } finally {
    await mongoSession.endSession();
  }
}

/**
 * إنشاء طلب "دفع إلكتروني": الطلب بيتعمل بحالة pending من غير خصم
 * مخزون (الخصم بيحصل بس لما الدفع يتأكد فعلاً عبر الـ webhook، عشان
 * منحجزش مخزون لطلبات هتتلغي أو الدفع فيها هيفشل).
 */
export async function createPendingCardOrder({ userId, cartItems, shippingAddress }) {
  const { orderItems, itemsPrice, shippingPrice, totalPrice } =
    await buildOrderItems(cartItems);

  const order = await Order.create({
    user: userId,
    items: orderItems,
    shippingAddress,
    paymentMethod: "card",
    paymentStatus: "pending",
    itemsPrice,
    shippingPrice,
    totalPrice,
  });

  return order;
}

/**
 * بتتنفذ من Stripe webhook بعد تأكيد نجاح الدفع فعلياً.
 * بتخصم المخزون دلوقتي (أول مرة في دورة حياة طلب الدفع الإلكتروني).
 * لو المخزون مش كافي لمنتج معين وقت التأكيد (حد تاني اشتراه قبله)،
 * الطلب بيتحط في حالة "قيد المراجعة" مع ملاحظة واضحة بدل ما يتعلّق
 * بصمت — الأدمن يقدر يراجعه ويتواصل مع العميل يدوياً.
 */
export async function confirmPaidCardOrder(orderId) {
  const order = await Order.findById(orderId);
  if (!order) return null;

  // العميل لغى الطلب قبل ما الدفع يتأكد: منخصمش مخزون، وننبّه الأدمن إن في فلوس محتاجة تتردّ
  if (order.status === "ملغي") {
    order.paymentStatus = "paid";
    order.stockNote = "تم الدفع بعد إلغاء الطلب — يحتاج استرداد المبلغ يدوياً";
    await order.save();
    return order;
  }

  // Stripe بيعيد إرسال الـ webhook أحياناً: لو الطلب اتأكد قبل كده، منخصمش المخزون تاني
  if (order.paymentStatus === "paid") return order;

  const mongoSession = await mongoose.startSession();
  try {
    await mongoSession.withTransaction(async () => {
      try {
        await decrementStock(order.items, mongoSession);
        order.status = "قيد التجهيز";
        order.stockNote = undefined;
      } catch (err) {
        if (err instanceof InsufficientStockError) {
          order.status = "قيد المراجعة";
          order.stockNote = `تنبيه: ${err.message} — الدفع تم لكن المخزون غير كافٍ، يحتاج مراجعة يدوية.`;
        } else {
          throw err;
        }
      }
      order.paymentStatus = "paid";
      await order.save({ session: mongoSession });
    });
  } finally {
    await mongoSession.endSession();
  }

  return order;
}

/**
 * إلغاء طلب (من العميل أو الأدمن).
 * - القواعد في lib/orderRules.js (العميل بيلغي بس قبل بدء التجهيز، والمدفوع بالبطاقة محتاج خدمة العملاء).
 * - المخزون بيرجع بس لو اتخصم فعلاً (COD من لحظة الطلب، والبطاقة بعد تأكيد الدفع).
 * - كل ده جوه transaction واحدة.
 */
export async function cancelOrder({ orderId, requester, reason }) {
  if (!mongoose.isValidObjectId(orderId)) {
    throw new OrderValidationError("الطلب غير موجود", 404);
  }
  const isAdmin = requester.role === "admin";

  const mongoSession = await mongoose.startSession();
  try {
    let cancelled;
    await mongoSession.withTransaction(async () => {
      const order = await Order.findById(orderId).session(mongoSession);
      // نرجّع "غير موجود" حتى لو الطلب بتاع عميل تاني، عشان منكشفش وجوده
      if (!order || (!isAdmin && String(order.user) !== String(requester.id))) {
        throw new OrderValidationError("الطلب غير موجود", 404);
      }

      const eligibility = getCancelEligibility(order, { isAdmin });
      if (!eligibility.allowed) throw new OrderValidationError(eligibility.reason, 409);

      if (wasStockDeducted(order)) {
        for (const item of order.items) {
          const undo = buildStockUpdate(item, +1);
          await Product.updateOne(undo.filter, undo.update, { session: mongoSession });
        }
      }

      order.status = "ملغي";
      order.cancelledAt = new Date();
      order.cancelledBy = isAdmin ? "admin" : "customer";
      order.cancelReason = reason ? String(reason).trim().slice(0, 200) : undefined;
      if (order.paymentMethod === "card" && order.paymentStatus === "paid") {
        order.stockNote = "تم إلغاء طلب مدفوع بالبطاقة — يحتاج استرداد المبلغ يدوياً";
      }
      await order.save({ session: mongoSession });
      cancelled = order;
    });
    return cancelled;
  } finally {
    await mongoSession.endSession();
  }
}
