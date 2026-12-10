"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiSearchStaysFiltered } from "@/app/Api/mainApi";
import { SkeletonStayCard, StayCard, type StayCardItem } from "@/components/StayCard";

type SortKey = "recommended" | "price_asc" | "rating";

const SORTS: { id: SortKey; label: string }[] = [
  { id: "recommended", label: "แนะนำ" },
  { id: "price_asc", label: "ราคาต่ำสุด" },
  { id: "rating", label: "คะแนนสูงสุด" },
];

export default function ResortPage() {
  const [items, setItems] = useState<StayCardItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sort, setSort] = useState<SortKey>("recommended");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    apiSearchStaysFiltered({ propertyType: "RESORT", sort, size: 24 })
      .then((res) => {
        const data = (res.data ?? {}) as { items?: StayCardItem[] };
        if (active) {
          setItems(data.items ?? []);
        }
      })
      .catch(() => {
        if (active) {
          setItems([]);
          setError("โหลดรายการรีสอร์ทไม่สำเร็จ กรุณาลองใหม่อีกครั้ง");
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
  }, [sort, reloadKey]);

  return (
    <main className="mx-auto w-full max-w-6xl px-margin py-4 md:py-8">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-space-sm">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-container">
            <span className="material-symbols-outlined text-[20px] text-on-primary-container">
              hotel
            </span>
          </div>
          <span className="font-headline-sm text-headline-sm font-bold tracking-tight text-on-surface">
            Resorts &amp; Retreats
          </span>
        </div>
        <Link
          href="/bookingdetails"
          className="flex items-center gap-1 rounded-xl bg-surface-container-low px-3 py-2 font-label-md text-label-md font-semibold text-primary"
        >
          <span className="material-symbols-outlined text-[18px]">search</span>
          ค้นหาที่พัก
        </Link>
      </div>

      <p className="mt-2 max-w-2xl font-body-md text-body-md text-on-surface-variant">
        รวมรีสอร์ทและที่พักบรรยากาศดีที่เปิดให้จองจริงบน WanderGo
        ทุกแห่งจองผ่านระบบเดียวกับที่พักอื่นในแอป
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {SORTS.map((option) => {
          const active = option.id === sort;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => setSort(option.id)}
              className={`flex h-9 items-center rounded-full px-4 font-label-md text-label-md transition-colors ${
                active
                  ? "bg-primary-container text-on-primary-container shadow-sm"
                  : "bg-surface-container-lowest text-on-surface shadow-[0_1px_4px_rgba(15,23,42,0.04)]"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <SkeletonStayCard key={index} />
          ))}
        </div>
      ) : error !== "" ? (
        <div className="mt-6 flex flex-col items-center gap-3 rounded-2xl bg-surface-container-lowest p-8 text-center shadow-sm">
          <span className="material-symbols-outlined text-[36px] text-error">error</span>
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
        <div className="mt-6 flex flex-col items-center gap-3 rounded-2xl bg-surface-container-lowest p-8 text-center shadow-sm">
          <span className="material-symbols-outlined text-[40px] text-on-surface-variant">
            hotel
          </span>
          <h2 className="font-headline-sm text-headline-sm font-bold text-on-surface">
            ยังไม่มีรีสอร์ทที่เปิดให้จอง
          </h2>
          <p className="max-w-md font-body-md text-body-md text-on-surface-variant">
            ตอนนี้ยังไม่มีรีสอร์ทในระบบ คุณสามารถค้นหาที่พักประเภทอื่นที่เปิดให้จองได้เลย
          </p>
          <Link
            href="/bookingdetails"
            className="rounded-xl bg-primary px-4 py-2 font-label-md text-label-md font-bold text-on-primary"
          >
            ค้นหาที่พักทั้งหมด
          </Link>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <StayCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </main>
  );
}
