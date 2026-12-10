"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiSearchStaysFiltered } from "@/app/Api/mainApi";
import { SkeletonStayCard, StayCard, type StayCardItem } from "@/components/StayCard";

export function PopularStays() {
  const [items, setItems] = useState<StayCardItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    apiSearchStaysFiltered({ sort: "rating", size: 6 })
      .then((res) => {
        const data = (res.data ?? {}) as { items?: StayCardItem[] };
        if (active) {
          setItems(Array.isArray(data.items) ? data.items : []);
        }
      })
      .catch(() => {
        if (active) {
          setItems([]);
          setError("โหลดรายการที่พักไม่สำเร็จ กรุณาลองใหม่อีกครั้ง");
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-headline-sm text-headline-sm font-bold text-on-surface">
            Popular Stays
          </h2>
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            ที่พักที่เปิดให้จองจริงบน WanderGo
          </p>
        </div>
        <Link
          href="/bookingdetails"
          className="flex items-center font-label-md text-label-md font-semibold text-primary"
        >
          Explore
          <span className="material-symbols-outlined text-[16px]">chevron_right</span>
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <SkeletonStayCard key={index} />
          ))}
        </div>
      ) : error !== "" ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl bg-surface-container-lowest p-6 text-center shadow-sm">
          <span className="material-symbols-outlined text-[32px] text-error">error</span>
          <p className="font-body-md text-body-md text-on-surface">{error}</p>
          <button
            type="button"
            onClick={() => setReloadKey((value) => value + 1)}
            className="rounded-xl bg-primary px-4 py-2 font-label-md text-label-md font-bold text-on-primary"
          >
            ลองใหม่
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl bg-surface-container-lowest p-6 text-center shadow-sm">
          <span className="material-symbols-outlined text-[36px] text-on-surface-variant">
            hotel
          </span>
          <p className="font-body-md text-body-md text-on-surface">
            ยังไม่มีที่พักที่เปิดให้จองตอนนี้
          </p>
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            ที่พักใหม่จะแสดงที่นี่ทันทีเมื่อเจ้าของที่พักเปิดให้จอง
          </p>
          <Link
            href="/resort"
            className="rounded-xl bg-primary px-4 py-2 font-label-md text-label-md font-bold text-on-primary"
          >
            ดูรีสอร์ท
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <StayCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </section>
  );
}
