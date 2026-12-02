import Link from "next/link";

/** مسار التنقل: items = [{ label, href? }] — آخر عنصر بيتعرض كنص بدون رابط. */
export default function Breadcrumbs({ items }) {
  if (!items?.length) return null;
  return (
    <nav aria-label="مسار التنقل" className="text-sm text-ink/60">
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li key={`${item.label}-${index}`} className="flex items-center gap-1.5">
              {item.href && !isLast ? (
                <Link href={item.href} className="hover:text-brand-700 hover:underline">
                  {item.label}
                </Link>
              ) : (
                <span className={isLast ? "text-ink font-medium" : ""}>{item.label}</span>
              )}
              {!isLast && <span aria-hidden="true">‹</span>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
