# توحيد والنور 🕌

متجر إلكتروني شامل، مبني بـ **Next.js 16 (App Router) + React 19** و **MongoDB/Mongoose 9**، بتصميم عملي على غرار Noon (أخضر داكن + كريمي) باستخدام **Tailwind CSS v4** ومكونات **Preline UI v5**، مع لوحة تحكم أدمن كاملة.

## المميزات

- 🛍️ كتالوج منتجات مع تصنيفات، بحث، وفلترة
- 🛒 سلة تسوق (تُحفظ في المتصفح)
- 📦 نظام طلبات كامل مع تتبع الحالة
- 💵 الدفع عند الاستلام + 💳 الدفع الإلكتروني عبر Stripe
- 🔐 تسجيل دخول بالبريد/كلمة المرور أو بحساب Google (NextAuth)
- 🧑‍💼 لوحة تحكم أدمن: إدارة المنتجات، التصنيفات، الطلبات، وإحصائيات
- 🌙 تصميم عربي RTL بالكامل بخط Cairo

## التشغيل محلياً

### 1. المتطلبات
- **Node.js 20.19 أو أحدث** (مطلوب لـ Mongoose 9 وNext.js 16 — تأكد من نسختك بـ `node --version`)
- حساب MongoDB (يُفضّل [MongoDB Atlas](https://www.mongodb.com/atlas) المجاني، لازم يكون Replica Set — الافتراضي في Atlas، مطلوب عشان الـ transactions)

### 2. التثبيت

```bash
npm install
```

### 3. إعداد المتغيرات البيئية

انسخ `.env.example` إلى `.env.local` واملأ القيم:

```bash
cp .env.example .env.local
```

- **MONGODB_URI**: رابط الاتصال بقاعدة بياناتك على MongoDB Atlas
- **NEXTAUTH_SECRET**: أي نص عشوائي طويل (يمكنك توليده بـ `openssl rand -base64 32`)
- **GOOGLE_CLIENT_ID / SECRET**: من [Google Cloud Console](https://console.cloud.google.com/apis/credentials) (اختياري، فقط لو عايز تفعّل الدخول بجوجل)
- **STRIPE_SECRET_KEY / WEBHOOK_SECRET / PUBLISHABLE_KEY**: من [Stripe Dashboard](https://dashboard.stripe.com/apikeys) (اختياري، فقط لو عايز تفعّل الدفع الإلكتروني — الموقع يشتغل بدونه بالدفع عند الاستلام فقط)
- **ADMIN_EMAIL**: أي إيميل تسجّل بيه هيتحول تلقائياً لحساب أدمن

### 4. تعبئة بيانات تجريبية (اختياري لكن مفيد للتجربة)

```bash
npm run seed
```

ده هيضيف 13 قسم و25 منتج تجريبي، كل منتج بـ 3 صور حقيقية (من [LoremFlickr](https://loremflickr.com)) مرتبطة بنوع المنتج — تقدر تستبدلها لاحقاً بصور منتجاتك الفعلية من لوحة التحكم (حقل "روابط الصور"، افصل بين كل رابط وتاني بفاصلة).

### 5. تشغيل السيرفر

```bash
npm run dev
```

افتح http://localhost:3000

### 6. الدخول كأدمن

1. سجّل حساب جديد بنفس الإيميل اللي حطيته في `ADMIN_EMAIL`
2. هتلاقي رابط "لوحة التحكم" ظاهر في القائمة العلوية
3. من لوحة التحكم تقدر تضيف/تعدّل منتجات وتصنيفات، وتتابع الطلبات

## هيكل المشروع

```
app/
  api/            → كل الـ API routes (منتجات، طلبات، دفع، مصادقة)
  admin/          → لوحة التحكم (محمية بـ proxy.js)
  products/       → صفحات المتجر (قائمة + تفاصيل)
  cart, checkout, orders, login, register, account
  globals.css     → كل تصميم Tailwind v4 (ألوان، خطوط) — CSS-first، مفيش tailwind.config.js
components/
  Navbar/         → Navbar.jsx (حاوية) + Desktop/Mobile/SearchBar/CategoriesBar
  Sidebar/        → MobileSidebar.jsx (قائمة جانبية Preline، معزولة عن الـ Navbar) + AdminSidebar + SidebarCategories
  common/         → TNLogo وأي عنصر بصري عام
  ProductCard, CartContext, ProductForm... (مكونات مستقلة)
models/           → موديلات Mongoose (User, Product, Category, Order, Cart)
lib/
  services/       → منطق الأعمال (orderService: حساب الأسعار، خصم المخزون بـ transaction)
  validation.js   → Zod schemas
  authHelpers.js  → requireAuth / requireAdmin
  rateLimit.js    → in-memory rate limiter
scripts/seed.js   → بيانات تجريبية
proxy.js          → (بديل middleware.js في Next.js 16) حماية المسارات المحمية
```

### الـ Sidebar (Preline UI)

القائمة الجانبية (`components/Sidebar/MobileSidebar.jsx`) مكوّن مستقل تماماً عن الـ Navbar — بتتفعّل من أي زرار في أي مكان في الموقع عن طريق `data-hs-overlay="#hs-sidebar"` (مكتبة [Preline](https://preline.co) بتتولى الفتح/الإغلاق والـ animation). زرار القائمة موجود في الـ Navbar لكن المكوّن نفسه بيتعرض لوحده في `app/layout.js`.

شريط الأقسام في الـ Navbar (`CategoriesBar.jsx`) بقى `flex-wrap` بدل `overflow-x-auto` — يعني مفيش سكرول أفقي في الـ Navbar خالص.

## ملاحظات هامة قبل النشر (Production)

- فعّل webhook حقيقي من Stripe يشاور على `https://yourdomain.com/api/webhooks/stripe`
- غيّر `NEXTAUTH_URL` و`NEXT_PUBLIC_BASE_URL` لدومينك الحقيقي
- فعّل صلاحيات IP Whitelist في MongoDB Atlas
- ارفع الصور على خدمة تخزين سحابي (مثل Cloudinary) بدل روابط خارجية عشوائية

## الأمان وجودة الكود (تحديث)

- **خصم المخزون**: بيحصل تلقائياً وبشكل آمن (atomic transaction) عند تأكيد الطلب — COD وقت إنشاء الطلب، والدفع الإلكتروني وقت تأكيد الدفع عبر Webhook. لو المخزون غير كافٍ، الطلب بيتوقف برسالة واضحة بدل ما يسمح بمخزون سالب.
- **Rate Limiting**: محاولات تسجيل الدخول (5/15 دقيقة)، إنشاء حساب (3/ساعة)، والدفع الإلكتروني (10/15 دقيقة) — كلها محدودة لكل IP. الحل الحالي in-memory (مناسب لحجم استخدام متوسط)، وجاهز للترقية لـ Upstash Redis لاحقاً (اختياري، شوف `.env.example`).
- **Validation بـ Zod**: كل البيانات القادمة من المستخدم (تسجيل، عنوان شحن، تعديل الحساب) بتتفحص بدقة (رقم هاتف مصري صحيح، إيميل، كلمة مرور قوية) قبل ما توصل لقاعدة البيانات.
- **استجابات API موحّدة**: كل الأخطاء بترجع بنفس الشكل `{ success: false, message }`.
- **lib/services و lib/authHelpers**: منطق الطلبات والتحقق من الصلاحيات متجمّع في مكان واحد بدل ما يتكرر في كل route.


## نشر المشروع

المشروع جاهز للنشر مباشرة على [Vercel](https://vercel.com) (المنصة الرسمية لـ Next.js):

```bash
npx vercel
```

لا تنسَ إضافة نفس متغيرات `.env.local` في إعدادات المشروع على Vercel.

## شجرة الأقسام والمقاسات (تحديث)

- **الأقسام شجرة من 3 مستويات**: رئيسي › فرعي › تفصيلي (`parent` و`level` في `models/Category.js`). فلتر القسم بيشمل منتجات كل الفروع. الأقسام الفاضية أو اللي `isHidden` مش بتظهر في الموقع. الأقسام القديمة المسطّحة (من غير `level`) بتختفي من الموقع تلقائياً.
- **المقاسات والألوان (variants)**: المنتج اللي ليه أكتر من خيار لازم العميل يختار (مقاس/لون) قبل الإضافة للسلة. السعر والمخزون لكل خيار، والخصم بيتم على الخيار ذاته جوه نفس الـ transaction (`lib/services/orderService.js`).
- **ترقيم الصفحات**: صفحة المنتجات بتعرض 24 منتج في الصفحة، ولوحة التحكم فيها بحث وترقيم.

### استيراد المنتجات والأقسام

```bash
# حط الملفين في scripts/data/categories_1.json و scripts/data/products_1.json
node scripts/import-store-data.js --dry-run                  # تجربة بدون كتابة
node scripts/import-store-data.js                            # إضافة فقط
node scripts/import-store-data.js --retire-legacy            # + نقل/إخفاء المنتجات القديمة
```

- الوضع الافتراضي إضافة فقط: مفيش حذف ولا تعديل.
- `--retire-legacy`: المنتجات القديمة الموجودة كمان في الملف الجديد بتتنقل لقسمها الجديد، والباقي بيتخفي (`isActive=false`) من غير حذف.
- **المخزون**: الملف مفيهوش كميات حقيقية، فكل خيار متاح = 10 قطع وغير المتاح = 0. عدّل الكميات من لوحة التحكم. (`--stock-per-variant=N` لتغيير الرقم الافتراضي.)
- `scripts/seed.js` هيكل قديم مسطّح (من غير level)، فالأقسام اللي بيعملها مش بتظهر في الموقع. استخدم سكريبت الاستيراد بدله.

### صور الألوان (variant images)

كل خيار (لون) ممكن يكون ليه صورة (`variants[].image`)، وبتتغيّر صورة المنتج لما العميل يختار اللون (حتى قبل ما يختار المقاس)، وبتظهر معاينة صغيرة جنب اسم اللون وفي السلة والطلب.

- الصور بتيجي من ملف Shopify الأصلي `scripts/data/all-products.json`.
- **منتجات مستوردة قبل كده:** `node scripts/add-variant-images.js --dry-run` ثم من غير `--dry-run`. بيضيف حقل `image` بس، من غير ما يلمس المخزون أو الأسعار.
- **استيراد جديد:** `import-store-data.js` بيقرا الملف الأصلي تلقائياً لو موجود في `scripts/data/`.

## حساب العميل وإلغاء الطلب

صفحات حساب العميل كلها تحت `/account`: نظرة عامة، طلباتي (مع فلترة وتفاصيل وتتبع حالة)، عناويني المحفوظة (بتظهر في صفحة الدفع)، وبياناتي وكلمة المرور. الروابط القديمة `/orders` بتحوّل تلقائياً.

**قواعد إلغاء الطلب** (`lib/orderRules.js`):
- العميل بيلغي بس وهو **"قيد المراجعة"** (قبل بدء التجهيز). بعد كده بيتواصل مع خدمة العملاء.
- الطلب المدفوع بالبطاقة محتاج خدمة العملاء (الاسترداد يدوي)، وأي دفع بيوصل بعد الإلغاء بيتنبّه له الأدمن.
- الأدمن يلغي أي طلب لسه ماتسلّمش. الإلغاء من الأدمن بيمر على نفس المنطق، والطلب الملغي مينفعش يتعدّل.
- المخزون بيرجع تلقائياً (جوه transaction) بس لو كان اتخصم فعلاً.

## الصور (next/image)

الصور بتتعرض بـ`next/image` (`components/common/ProductImage.js`) مع loader مخصص (`lib/imageLoader.js`) بيطلب من Shopify CDN المقاس المناسب لكل مكان (`width=`)، فمفيش اعتماد على تحسين الصور بتاع Vercel وحدوده. أي مصدر صور تاني بيتعرض زي ما هو.

## تنضيف كتالوج تجريبي

```bash
node scripts/cleanup-catalog.js --stock=100 --remove-uncategorized --dry-run   # تجربة
node scripts/cleanup-catalog.js --stock=100 --remove-uncategorized             # تنفيذ
```
- `--stock=N`: كل خيار/منتج يبقى مخزونه N (يظهر متاح).
- `--remove-uncategorized`: يخفي قسم "غير مصنف" ومنتجاته (`=delete` للحذف النهائي).
- سكريبت الاستيراد بيستبعد "غير مصنف" تلقائياً.
