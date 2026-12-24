/** A provider's work pictures. Shows nothing when there are none. Has no hooks, so server pages can use it too. */
export function PortfolioGrid({
  images,
  title = "Portfolio",
  alt = "Work sample",
}: {
  images?: string[] | null;
  title?: string;
  alt?: string;
}) {
  if (!images || images.length === 0) return null;
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold">{title}</h2>
      <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {images.map((src, i) => (
          <li key={`${i}-${src}`} className="overflow-hidden rounded-xl bg-slate-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={`${alt} ${i + 1}`} loading="lazy" className="aspect-square w-full object-cover" />
          </li>
        ))}
      </ul>
    </section>
  );
}
