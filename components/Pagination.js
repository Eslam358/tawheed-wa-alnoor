import Link from "next/link";

/**
 * ترقيم صفحات بسيط (Server Component). buildHref(page) بيرجّع رابط الصفحة.
 * بيعرض: السابق، أرقام قريبة من الصفحة الحالية، التالي.
 */
export default function Pagination({ page, pages, buildHref }) {
  if (pages <= 1) return null;

  const numbers = [];
  for (let n = Math.max(1, page - 2); n <= Math.min(pages, page + 2); n++) numbers.push(n);

  const base = "rounded-md border px-3 py-1.5 text-sm";
  const idle = `${base} border-sand-200 bg-white hover:bg-sand-100`;

  return (
    <nav className="mt-8 flex flex-wrap items-center justify-center gap-2" aria-label="صفحات المنتجات">
      {page > 1 && (
        <Link href={buildHref(page - 1)} className={idle}>
          السابق
        </Link>
      )}
      {numbers[0] > 1 && (
        <>
          <Link href={buildHref(1)} className={idle}>1</Link>
          {numbers[0] > 2 && <span className="text-ink/40">…</span>}
        </>
      )}
      {numbers.map((n) => (
        <Link
          key={n}
          href={buildHref(n)}
          aria-current={n === page ? "page" : undefined}
          className={n === page ? `${base} border-brand-900 bg-brand-900 text-white` : idle}
        >
          {n}
        </Link>
      ))}
      {numbers[numbers.length - 1] < pages && (
        <>
          {numbers[numbers.length - 1] < pages - 1 && <span className="text-ink/40">…</span>}
          <Link href={buildHref(pages)} className={idle}>{pages}</Link>
        </>
      )}
      {page < pages && (
        <Link href={buildHref(page + 1)} className={idle}>
          التالي
        </Link>
      )}
    </nav>
  );
}
