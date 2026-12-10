import Link from "next/link";

export type StayCardItem = {
  id: string;
  name: string;
  location: string;
  country?: string;
  price: number;
  rating?: number;
  reviews?: number;
  stars?: number;
  image?: string;
  isNew?: boolean;
};

const CURRENCY = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

function Stars({ count }: { count: number }) {
  if (count <= 0) {
    return null;
  }
  return (
    <span className="flex items-center gap-0.5 text-amber-500" aria-label={`${count} ดาว`}>
      {Array.from({ length: Math.min(5, count) }).map((_, index) => (
        <span key={index} className="material-symbols-outlined text-[14px]">
          star
        </span>
      ))}
    </span>
  );
}

export function StayCard({ item, tag }: { item: StayCardItem; tag?: string }) {
  return (
    <Link
      href={`/showcase/${item.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl bg-surface-container-lowest shadow-[0_4px_16px_rgba(15,23,42,0.06)] transition-transform hover:-translate-y-0.5"
    >
      <div className="relative h-48 w-full overflow-hidden bg-surface-container">
        {item.image !== undefined && item.image !== "" ? (
          <img
            alt={item.name}
            src={item.image}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-gradient-to-br from-surface-container to-surface-container-high text-on-surface-variant">
            <span className="material-symbols-outlined text-[36px]">hotel</span>
            <span className="font-label-sm text-[11px]">ยังไม่มีรูปภาพ</span>
          </div>
        )}
        {item.isNew ? (
          <span className="absolute left-3 top-3 rounded-full bg-secondary-container px-2.5 py-1 font-label-sm text-[11px] font-bold text-on-secondary shadow-sm">
            ใหม่
          </span>
        ) : tag !== undefined ? (
          <span className="absolute left-3 top-3 rounded-full bg-surface-container-lowest/90 px-2.5 py-1 font-label-sm text-[11px] font-bold uppercase tracking-wider text-primary shadow-sm backdrop-blur-sm">
            {tag}
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-2 font-headline-sm text-headline-sm font-bold text-on-surface">
            {item.name}
          </h3>
          {item.rating !== undefined && item.rating > 0 ? (
            <span className="flex shrink-0 items-center gap-1 rounded-lg bg-surface-container-low px-2 py-1 font-label-sm text-label-sm font-bold text-on-surface">
              <span className="material-symbols-outlined text-[14px] text-amber-500">star</span>
              {item.rating.toFixed(1)}
            </span>
          ) : null}
        </div>

        <p className="flex items-center gap-1 font-body-sm text-body-sm text-on-surface-variant">
          <span className="material-symbols-outlined text-[16px]">location_on</span>
          {item.location}
          {item.country !== undefined && item.country !== "" ? `, ${item.country}` : ""}
        </p>

        <div className="flex items-center gap-2">
          <Stars count={item.stars ?? 0} />
          {item.reviews !== undefined && item.reviews > 0 ? (
            <span className="font-body-sm text-body-sm text-outline">({item.reviews} รีวิว)</span>
          ) : null}
        </div>

        <div className="mt-auto flex items-end justify-between pt-2">
          <div>
            <span className="font-headline-sm text-headline-sm font-extrabold text-on-surface">
              ฿{CURRENCY.format(item.price)}
            </span>
            <span className="font-body-sm text-body-sm text-tertiary"> / คืน</span>
          </div>
          <span className="flex items-center gap-1 font-label-md text-label-md font-bold text-primary">
            ดูรายละเอียด
            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
          </span>
        </div>
      </div>
    </Link>
  );
}

export function SkeletonStayCard() {
  return (
    <div className="overflow-hidden rounded-2xl bg-surface-container-lowest shadow-sm">
      <div className="h-48 w-full animate-pulse bg-surface-container" />
      <div className="space-y-3 p-4">
        <div className="h-4 w-3/4 animate-pulse rounded bg-surface-container" />
        <div className="h-3 w-1/2 animate-pulse rounded bg-surface-container" />
        <div className="h-5 w-1/3 animate-pulse rounded bg-surface-container" />
      </div>
    </div>
  );
}
