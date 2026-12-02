/**
 * دوال نقية (من غير قاعدة بيانات) لشجرة الأقسام — سهلة الاختبار.
 * الأقسام اللي ملهاش level (الأقسام القديمة المسطّحة) بتتتجاهل.
 */

const byArabicName = (a, b) => a.name.localeCompare(b.name, "ar");
const idOf = (value) => (value == null ? null : String(value));

/**
 * بيبني الشجرة من قايمة أقسام.
 * @param categories  [{ _id, name, icon, image, parent, level, isHidden }]
 * @param countsById  { [categoryId]: عدد المنتجات المباشرة }
 * @param options.pruneEmpty  شيل الأقسام اللي مفيهاش منتجات (هي ولا فروعها)
 */
export function buildCategoryTree(categories, countsById = {}, { pruneEmpty = true } = {}) {
  const nodes = new Map();
  for (const c of categories) {
    if (!(c.level >= 1) || c.isHidden) continue;
    nodes.set(idOf(c._id), {
      _id: idOf(c._id),
      name: c.name,
      icon: c.icon || "🏷️",
      image: c.image || null,
      level: c.level,
      parent: idOf(c.parent),
      productCount: countsById[idOf(c._id)] || 0,
      children: [],
    });
  }

  const roots = [];
  for (const node of nodes.values()) {
    const parent = node.parent ? nodes.get(node.parent) : null;
    if (parent) parent.children.push(node);
    else if (!node.parent) roots.push(node);
  }

  const finalize = (node) => {
    node.children.sort(byArabicName);
    node.children.forEach(finalize);
    node.productCount += node.children.reduce((sum, child) => sum + child.productCount, 0);
    // الصورة: صورة القسم نفسه، وإلا أول صورة من فروعه
    if (!node.image) node.image = node.children.find((child) => child.image)?.image || null;
    if (pruneEmpty) node.children = node.children.filter((child) => child.productCount > 0);
  };
  roots.sort(byArabicName);
  roots.forEach(finalize);

  return pruneEmpty ? roots.filter((root) => root.productCount > 0) : roots;
}

/** كل الـ ids الخاصة بالقسم وكل فروعه (بما فيهم القسم نفسه). */
export function collectDescendantIds(categories, categoryId) {
  const childrenOf = new Map();
  for (const c of categories) {
    if (!(c.level >= 1) || !c.parent) continue;
    const parentId = idOf(c.parent);
    if (!childrenOf.has(parentId)) childrenOf.set(parentId, []);
    childrenOf.get(parentId).push(idOf(c._id));
  }
  const result = [];
  const queue = [idOf(categoryId)];
  const seen = new Set();
  while (queue.length) {
    const current = queue.shift();
    if (seen.has(current)) continue;
    seen.add(current);
    result.push(current);
    queue.push(...(childrenOf.get(current) || []));
  }
  return result;
}

/** مسار القسم من الرئيسي لحد القسم نفسه: [{ _id, name }] */
export function buildBreadcrumb(categories, categoryId) {
  const byId = new Map(categories.map((c) => [idOf(c._id), c]));
  const trail = [];
  const seen = new Set();
  let current = byId.get(idOf(categoryId));
  while (current && !seen.has(idOf(current._id))) {
    seen.add(idOf(current._id));
    trail.unshift({ _id: idOf(current._id), name: current.name });
    current = current.parent ? byId.get(idOf(current.parent)) : null;
  }
  return trail;
}

/** بيدوّر على قسم جوه الشجرة (على أي مستوى). */
export function findNode(roots, categoryId) {
  const target = idOf(categoryId);
  for (const root of roots) {
    if (root._id === target) return root;
    const found = findNode(root.children, target);
    if (found) return found;
  }
  return null;
}
