import Link from "next/link";
import { CATEGORIES, DESTINATIONS } from "@/data/homepage";
import { PopularStays } from "@/components/PopularStays";
import { SearchCard } from "@/components/SearchCard";
import { ServiceRail } from "@/components/ServiceRail";
import { VoucherSpotlight } from "@/components/VoucherSpotlight";

export default function Homepage() {
  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 px-margin py-4 md:py-8">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 md:hidden">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-on-primary shadow-sm">
            <span className="material-symbols-outlined text-[22px]">travel_explore</span>
          </div>
          <span className="font-headline-sm text-headline-sm font-bold text-on-surface">
            WanderGo
          </span>
        </div>
        <div className="relative">
          <button
            type="button"
            aria-label="Notifications"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface-container-lowest text-on-surface shadow-sm transition-colors hover:text-primary"
          >
            <span className="material-symbols-outlined text-[22px]">
              notifications
            </span>
          </button>
        </div>
      </div>

      <SearchCard />

      <ServiceRail />

      <div className="space-y-6">
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
          {CATEGORIES.map((category) => (
            <Link
              key={category.id}
              href={category.href}
              className="group flex flex-col items-center gap-1.5"
            >
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-2xl shadow-xs transition-transform group-hover:scale-105 ${category.tileClass}`}
              >
                <span
                  className={`material-symbols-outlined text-[24px] ${category.iconClass}`}
                >
                  {category.icon}
                </span>
              </div>
              <span className="w-full truncate text-center font-label-sm text-label-sm font-semibold text-on-surface">
                {category.label}
              </span>
            </Link>
          ))}
        </div>

        <VoucherSpotlight />

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-headline-sm text-headline-sm font-bold text-on-surface">
                Trending Destinations
              </h2>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                Explore popular destinations
              </p>
            </div>
            <Link
              href="/bookingdetails"
              className="flex items-center font-label-md text-label-md font-semibold text-primary"
            >
              See All
              <span className="material-symbols-outlined text-[16px]">
                chevron_right
              </span>
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {DESTINATIONS.map((destination) => (
              <Link
                key={destination.id}
                href={`/bookingdetails?destination=${encodeURIComponent(destination.name)}&country=${encodeURIComponent(destination.country)}`}
                className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl bg-surface-container-lowest shadow-[0_2px_8px_rgba(15,23,42,0.06)]"
              >
                <div className="relative h-28 overflow-hidden">
                  <img
                    alt={destination.imageAlt}
                    src={destination.image}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute left-2 top-2 flex items-center gap-0.5 rounded-full bg-surface-container-lowest/90 px-2 py-0.5 font-label-sm text-label-sm font-bold text-on-surface shadow-sm backdrop-blur-sm">
                    <span
                      className={`material-symbols-outlined text-[12px] ${destination.badgeIconClass}`}
                    >
                      {destination.badgeIcon}
                    </span>
                    {destination.badge}
                  </div>
                </div>
                <div className="flex flex-1 flex-col justify-between p-3">
                  <div>
                    <h4 className="font-label-lg text-label-lg font-bold text-on-surface">
                      {destination.name}
                    </h4>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">
                      {destination.country}
                    </p>
                  </div>
                  <div className="pt-2">
                    <p className="font-body-sm text-[11px] text-on-surface-variant">
                      Avg. stay
                    </p>
                    <p className="font-label-md text-label-md font-bold text-primary">
                      {destination.avgPrice}
                      <span className="text-[11px] font-normal text-on-surface-variant">
                        /night
                      </span>
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <PopularStays />
      </div>
    </main>
  );
}
