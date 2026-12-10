"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  apiCreatePlan,
  apiDeletePlan,
  apiListActivities,
  apiListPlans,
  apiSearchStaysFiltered,
  apiSearchVehicles,
} from "@/app/Api/mainApi";
import { useAuthStore } from "@/app/stores/auth.stores";

type CatalogType = "ACTIVITY" | "STAY" | "TRANSPORT";

type CatalogItem = {
  key: string;
  type: CatalogType;
  id: string;
  name: string;
  price: number;
  image: string | null;
  meta: string;
};

type PlanItem = {
  id: string;
  day: number;
  order: number;
  type: string;
  targetId: string;
  note: string | null;
};

type SavedPlan = {
  id: string;
  title: string;
  description: string | null;
  startDate: string;
  endDate: string;
  createdAt: string;
  items: PlanItem[];
};

type DraftItem = {
  day: number;
  order: number;
  type: CatalogType;
  targetId: string;
};

const TYPE_META: Record<CatalogType, { label: string; icon: string }> = {
  ACTIVITY: { label: "Activities", icon: "attractions" },
  STAY: { label: "Stays", icon: "hotel" },
  TRANSPORT: { label: "Car rental", icon: "directions_car" },
};

const MONEY = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const DATE_LABEL = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

function errorMessage(error: unknown, fallback: string) {
  const err = error as { response?: { data?: { message?: string } } };
  const message = err?.response?.data?.message;
  return typeof message === "string" && message.trim() !== "" ? message : fallback;
}

function toISODate(date: Date) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseISODate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) {
    return null;
  }
  return new Date(year, month - 1, day);
}

function formatRange(start: string, end: string) {
  const startDate = parseISODate(start.slice(0, 10));
  const endDate = parseISODate(end.slice(0, 10));
  if (startDate === null || endDate === null) {
    return "-";
  }
  return `${DATE_LABEL.format(startDate)} – ${DATE_LABEL.format(endDate)}`;
}

function dayCountBetween(start: string, end: string) {
  const startDate = parseISODate(start);
  const endDate = parseISODate(end);
  if (startDate === null || endDate === null) {
    return 1;
  }
  const diff = Math.round((endDate.getTime() - startDate.getTime()) / 86_400_000);
  return Math.min(14, Math.max(1, diff + 1));
}

function CatalogThumb({ item }: { item: CatalogItem }) {
  return (
    <div className="h-12 w-12 flex-shrink-0 overflow-hidden rounded-lg bg-surface-container">
      {item.image !== null ? (
        <img alt={item.name} src={item.image} className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-on-surface-variant">
          <span className="material-symbols-outlined text-[20px]">{TYPE_META[item.type].icon}</span>
        </div>
      )}
    </div>
  );
}

export function PlanExplorer() {
  const token = useAuthStore((state) => state.token);
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState("");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState(() => toISODate(new Date()));
  const [endDate, setEndDate] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() + 2);
    return toISODate(date);
  });
  const [activeDay, setActiveDay] = useState(1);
  const [pickerType, setPickerType] = useState<CatalogType>("ACTIVITY");
  const [draftItems, setDraftItems] = useState<DraftItem[]>([]);
  const [saving, setSaving] = useState(false);

  const [plans, setPlans] = useState<SavedPlan[]>([]);
  const [plansLoading, setPlansLoading] = useState(false);
  const [plansError, setPlansError] = useState("");
  const [plansReloadKey, setPlansReloadKey] = useState(0);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [expandedPlan, setExpandedPlan] = useState<string | null>(null);

  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current !== null) {
      clearTimeout(toastTimer.current);
    }
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current !== null) {
        clearTimeout(toastTimer.current);
      }
    };
  }, []);

  // โหลดสินค้าจริงที่เอามาใส่แผนได้ (กิจกรรม / ที่พัก / รถเช่า)
  useEffect(() => {
    let active = true;
    setCatalogLoading(true);
    setCatalogError("");

    Promise.allSettled([
      apiListActivities(),
      apiSearchStaysFiltered({ size: 50 }),
      apiSearchVehicles({ size: 50 }),
    ])
      .then(([activitiesResult, staysResult, vehiclesResult]) => {
        if (!active) {
          return;
        }
        const items: CatalogItem[] = [];

        if (activitiesResult.status === "fulfilled") {
          const list = (activitiesResult.value.data ?? {}) as { data?: unknown[] };
          for (const raw of Array.isArray(list.data) ? list.data : []) {
            const row = raw as {
              id?: string;
              title?: string;
              pricePerPerson?: number;
              duration?: string | null;
              imageUrl?: string | null;
            };
            if (typeof row.id !== "string" || typeof row.title !== "string") {
              continue;
            }
            items.push({
              key: `ACTIVITY:${row.id}`,
              type: "ACTIVITY",
              id: row.id,
              name: row.title,
              price: Number(row.pricePerPerson ?? 0),
              image: typeof row.imageUrl === "string" ? row.imageUrl : null,
              meta: typeof row.duration === "string" ? row.duration : "กิจกรรม",
            });
          }
        }

        if (staysResult.status === "fulfilled") {
          const payload = (staysResult.value.data ?? {}) as {
            items?: {
              id?: string;
              name?: string;
              location?: string;
              price?: number;
              image?: string | null;
            }[];
          };
          for (const row of Array.isArray(payload.items) ? payload.items : []) {
            if (typeof row.id !== "string" || typeof row.name !== "string") {
              continue;
            }
            items.push({
              key: `STAY:${row.id}`,
              type: "STAY",
              id: row.id,
              name: row.name,
              price: Number(row.price ?? 0),
              image: typeof row.image === "string" ? row.image : null,
              meta: typeof row.location === "string" ? row.location : "ที่พัก",
            });
          }
        }

        if (vehiclesResult.status === "fulfilled") {
          const payload = (vehiclesResult.value.data ?? {}) as {
            data?: {
              items?: {
                id?: string;
                name?: string;
                pricePerDay?: number;
                imageUrl?: string | null;
                seats?: number;
              }[];
            };
          };
          const list = payload.data?.items ?? [];
          for (const row of Array.isArray(list) ? list : []) {
            if (typeof row.id !== "string" || typeof row.name !== "string") {
              continue;
            }
            items.push({
              key: `TRANSPORT:${row.id}`,
              type: "TRANSPORT",
              id: row.id,
              name: row.name,
              price: Number(row.pricePerDay ?? 0),
              image: typeof row.imageUrl === "string" ? row.imageUrl : null,
              meta:
                typeof row.seats === "number" ? `รถเช่า • ${row.seats} ที่นั่ง` : "รถเช่า",
            });
          }
        }

        setCatalog(items);
        if (items.length === 0) {
          setCatalogError("ยังไม่มีกิจกรรม/ที่พัก/รถเช่าให้เลือกในระบบ");
        }
      })
      .finally(() => {
        if (active) {
          setCatalogLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  // โหลดแผนที่บันทึกไว้ (ต้องล็อกอิน)
  useEffect(() => {
    let active = true;
    if (token === null) {
      setPlans([]);
      setPlansError("");
      setPlansLoading(false);
      return () => {
        active = false;
      };
    }

    setPlansLoading(true);
    setPlansError("");
    apiListPlans()
      .then((res) => {
        const payload = (res.data ?? {}) as { data?: SavedPlan[] };
        if (active) {
          setPlans(Array.isArray(payload.data) ? payload.data : []);
        }
      })
      .catch(() => {
        if (active) {
          setPlans([]);
          setPlansError("โหลดแผนที่บันทึกไว้ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง");
        }
      })
      .finally(() => {
        if (active) {
          setPlansLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [token, plansReloadKey]);

  const days = dayCountBetween(startDate, endDate);

  useEffect(() => {
    if (activeDay > days) {
      setActiveDay(days);
    }
  }, [activeDay, days]);

  const catalogMap = useMemo(() => {
    const map = new Map<string, CatalogItem>();
    for (const item of catalog) {
      map.set(item.key, item);
    }
    return map;
  }, [catalog]);

  const pickable = useMemo(
    () => catalog.filter((item) => item.type === pickerType),
    [catalog, pickerType],
  );

  const dayItems = useMemo(
    () => draftItems.filter((item) => item.day === activeDay),
    [activeDay, draftItems],
  );

  const estimatedTotal = useMemo(
    () =>
      draftItems.reduce((sum, item) => sum + (catalogMap.get(`${item.type}:${item.targetId}`)?.price ?? 0), 0),
    [catalogMap, draftItems],
  );

  const addItem = (item: CatalogItem) => {
    const exists = draftItems.some(
      (draft) => draft.day === activeDay && draft.type === item.type && draft.targetId === item.id,
    );
    if (exists) {
      showToast("รายการนี้อยู่ในวันนี้แล้ว");
      return;
    }
    setDraftItems((prev) => {
      const order = prev.filter((draft) => draft.day === activeDay).length;
      return [...prev, { day: activeDay, order, type: item.type, targetId: item.id }];
    });
  };

  const removeItem = (type: CatalogType, targetId: string, day: number) => {
    setDraftItems((prev) =>
      prev.filter((draft) => !(draft.day === day && draft.type === type && draft.targetId === targetId)),
    );
  };

  const resetDraft = () => {
    setTitle("");
    setDescription("");
    setDraftItems([]);
    setActiveDay(1);
  };

  const savePlan = async () => {
    if (token === null) {
      showToast("กรุณาเข้าสู่ระบบก่อนบันทึกแผน");
      return;
    }
    if (title.trim() === "") {
      showToast("กรุณาตั้งชื่อแผนทริปก่อนบันทึก");
      return;
    }
    if (draftItems.length === 0) {
      showToast("เพิ่มรายการในแผนอย่างน้อย 1 รายการก่อนบันทึก");
      return;
    }
    if (saving) {
      return;
    }

    setSaving(true);
    try {
      await apiCreatePlan({
        title: title.trim(),
        description: description.trim(),
        startDate,
        endDate,
        items: draftItems.map((item) => ({
          day: item.day,
          order: item.order,
          type: item.type,
          targetId: item.targetId,
        })),
      });
      showToast("บันทึกแผนทริปแล้ว");
      resetDraft();
      setPlansReloadKey((value) => value + 1);
    } catch (error) {
      showToast(errorMessage(error, "บันทึกแผนไม่สำเร็จ กรุณาลองใหม่"));
    } finally {
      setSaving(false);
    }
  };

  const deletePlan = async (plan: SavedPlan) => {
    if (deleting !== null) {
      return;
    }
    if (typeof window !== "undefined" && !window.confirm(`ลบแผน "${plan.title}" ใช่หรือไม่?`)) {
      return;
    }
    setDeleting(plan.id);
    try {
      await apiDeletePlan(plan.id);
      setPlans((prev) => prev.filter((item) => item.id !== plan.id));
      if (expandedPlan === plan.id) {
        setExpandedPlan(null);
      }
      showToast("ลบแผนแล้ว");
    } catch (error) {
      showToast(errorMessage(error, "ลบแผนไม่สำเร็จ กรุณาลองใหม่"));
    } finally {
      setDeleting(null);
    }
  };

  const planTotal = (plan: SavedPlan) =>
    plan.items.reduce((sum, item) => sum + (catalogMap.get(`${item.type}:${item.targetId}`)?.price ?? 0), 0);

  return (
    <>
      {token === null ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl bg-surface-container-lowest p-8 text-center shadow-sm">
          <span className="material-symbols-outlined text-[40px] text-primary">map</span>
          <h2 className="font-headline-sm text-headline-sm font-bold text-on-surface">
            เข้าสู่ระบบเพื่อสร้างแผนทริป
          </h2>
          <p className="max-w-md font-body-md text-body-md text-on-surface-variant">
            แผนทริปจะถูกบันทึกไว้ในบัญชีของคุณ และเปิดดูได้ทุกอุปกรณ์
          </p>
          <Link
            href="/login"
            className="rounded-xl bg-primary px-4 py-2 font-label-md text-label-md font-bold text-on-primary"
          >
            เข้าสู่ระบบ
          </Link>
        </div>
      ) : (
        <>
          {/* Trip meta */}
          <div className="rounded-2xl bg-surface-container-lowest p-space-md shadow-sm">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-label-sm text-label-sm font-bold uppercase tracking-wider text-primary">
                <span className="material-symbols-outlined text-[16px] text-primary">
                  edit_calendar
                </span>
                <span>สร้างแผนทริปใหม่</span>
              </div>
              <span className="rounded-full bg-surface-container px-2.5 py-1 font-label-sm text-label-sm text-tertiary">
                {days} วัน
              </span>
            </div>

            <div className="flex flex-col gap-2">
              <input
                type="text"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="ชื่อแผน เช่น เชียงใหม่ 3 วัน งบ 15,000"
                maxLength={120}
                className="h-11 w-full rounded-xl bg-surface-container-low px-3 font-body-md text-body-md text-on-surface placeholder:text-outline focus:bg-surface-container-lowest focus:outline-none focus:shadow-[0_0_0_2px_#0066ff]"
              />
              <input
                type="text"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="จุดหมาย / โน้ตสั้น ๆ (ไม่บังคับ)"
                maxLength={200}
                className="h-11 w-full rounded-xl bg-surface-container-low px-3 font-body-md text-body-md text-on-surface placeholder:text-outline focus:bg-surface-container-lowest focus:outline-none focus:shadow-[0_0_0_2px_#0066ff]"
              />
              <div className="grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-1 font-label-sm text-label-sm text-on-surface-variant">
                  วันเริ่ม
                  <input
                    type="date"
                    value={startDate}
                    onChange={(event) => setStartDate(event.target.value)}
                    className="h-11 rounded-xl bg-surface-container-low px-3 font-body-md text-body-md text-on-surface focus:outline-none focus:shadow-[0_0_0_2px_#0066ff]"
                  />
                </label>
                <label className="flex flex-col gap-1 font-label-sm text-label-sm text-on-surface-variant">
                  วันสิ้นสุด
                  <input
                    type="date"
                    value={endDate}
                    min={startDate}
                    onChange={(event) => setEndDate(event.target.value)}
                    className="h-11 rounded-xl bg-surface-container-low px-3 font-body-md text-body-md text-on-surface focus:outline-none focus:shadow-[0_0_0_2px_#0066ff]"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Day tabs */}
          <div className="mt-4 flex gap-1 overflow-x-auto rounded-xl bg-surface-container-high p-1">
            {Array.from({ length: days }).map((_, index) => {
              const dayNumber = index + 1;
              const active = dayNumber === activeDay;
              const count = draftItems.filter((item) => item.day === dayNumber).length;
              return (
                <button
                  key={dayNumber}
                  type="button"
                  onClick={() => setActiveDay(dayNumber)}
                  className={`flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-lg px-3 py-1.5 font-label-md text-label-md transition-all ${
                    active
                      ? "bg-surface-container-lowest font-bold text-primary shadow-sm"
                      : "font-semibold text-tertiary"
                  }`}
                >
                  Day {dayNumber}
                  {count > 0 ? (
                    <span className="rounded-full bg-primary-container px-1.5 text-[10px] font-bold text-on-primary-container">
                      {count}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* Day items */}
          <div className="mt-3 rounded-2xl bg-surface-container-lowest p-space-md shadow-sm">
            <div className="flex items-center justify-between pb-2">
              <h3 className="font-headline-sm text-headline-sm text-on-surface">
                กำหนดการ Day {activeDay}
              </h3>
              <span className="rounded-full bg-surface-container px-2.5 py-1 font-label-sm text-label-sm text-tertiary">
                {dayItems.length} รายการ
              </span>
            </div>

            {dayItems.length === 0 ? (
              <p className="py-4 text-center font-body-sm text-body-sm text-on-surface-variant">
                ยังไม่มีรายการในวันนี้ — เลือกจากรายการด้านล่างเพื่อเพิ่ม
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {dayItems.map((item) => {
                  const catalogItem = catalogMap.get(`${item.type}:${item.targetId}`);
                  const meta = TYPE_META[item.type];
                  return (
                    <li
                      key={`${item.day}-${item.type}-${item.targetId}`}
                      className="flex items-center gap-3 rounded-xl bg-surface-container-low p-2.5"
                    >
                      {catalogItem !== undefined ? (
                        <CatalogThumb item={catalogItem} />
                      ) : (
                        <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-surface-container text-on-surface-variant">
                          <span className="material-symbols-outlined text-[20px]">{meta.icon}</span>
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-label-md text-label-md font-bold text-on-surface">
                          {catalogItem?.name ?? item.targetId}
                        </p>
                        <p className="truncate font-body-sm text-body-sm text-on-surface-variant">
                          {meta.label}
                          {catalogItem !== undefined ? ` • ฿${MONEY.format(catalogItem.price)}` : ""}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label="ลบรายการ"
                        onClick={() => removeItem(item.type, item.targetId, item.day)}
                        className="flex h-8 w-8 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:text-error"
                      >
                        <span className="material-symbols-outlined text-[18px]">close</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="mt-3 flex items-center justify-between border-t border-outline-variant/40 pt-2">
              <span className="font-label-sm text-label-sm text-on-surface-variant">ราคาประเมิน</span>
              <span className="font-headline-sm text-headline-sm font-extrabold text-on-surface">
                ฿{MONEY.format(estimatedTotal)}
              </span>
            </div>
          </div>

          {/* Catalog picker */}
          <div className="mt-4 rounded-2xl bg-surface-container-lowest p-space-md shadow-sm">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-headline-sm text-headline-sm text-on-surface">เพิ่มรายการ</h3>
              <div className="flex gap-1">
                {(Object.keys(TYPE_META) as CatalogType[]).map((type) => {
                  const active = type === pickerType;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setPickerType(type)}
                      className={`flex items-center gap-1 rounded-full px-2.5 py-1 font-label-sm text-label-sm transition-colors ${
                        active
                          ? "bg-primary-container font-bold text-on-primary-container"
                          : "bg-surface-container text-on-surface-variant"
                      }`}
                    >
                      <span className="material-symbols-outlined text-[14px]">
                        {TYPE_META[type].icon}
                      </span>
                      {TYPE_META[type].label}
                    </button>
                  );
                })}
              </div>
            </div>

            {catalogLoading ? (
              <p className="py-4 text-center font-body-sm text-body-sm text-on-surface-variant">
                กำลังโหลดรายการ...
              </p>
            ) : catalogError !== "" ? (
              <p className="py-4 text-center font-body-sm text-body-sm text-on-surface-variant">
                {catalogError}
              </p>
            ) : pickable.length === 0 ? (
              <p className="py-4 text-center font-body-sm text-body-sm text-on-surface-variant">
                ยังไม่มี{TYPE_META[pickerType].label}ในระบบ
              </p>
            ) : (
              <ul className="flex max-h-80 flex-col gap-2 overflow-y-auto pr-1">
                {pickable.map((item) => {
                  const added = draftItems.some(
                    (draft) => draft.day === activeDay && draft.type === item.type && draft.targetId === item.id,
                  );
                  return (
                    <li
                      key={item.key}
                      className="flex items-center gap-3 rounded-xl bg-surface-container-low p-2.5"
                    >
                      <CatalogThumb item={item} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-label-md text-label-md font-bold text-on-surface">
                          {item.name}
                        </p>
                        <p className="truncate font-body-sm text-body-sm text-on-surface-variant">
                          ฿{MONEY.format(item.price)} • {item.meta}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => addItem(item)}
                        disabled={added}
                        className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-label-sm text-label-sm font-bold ${
                          added
                            ? "bg-surface-container-high text-tertiary"
                            : "bg-primary-container text-on-primary-container"
                        }`}
                      >
                        <span className="material-symbols-outlined text-[15px]">
                          {added ? "check" : "add"}
                        </span>
                        {added ? "เพิ่มแล้ว" : `Day ${activeDay}`}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Save bar */}
          <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-surface-container-lowest p-space-md shadow-sm">
            <div>
              <p className="font-label-sm text-label-sm text-on-surface-variant">
                {draftItems.length} รายการ • {days} วัน
              </p>
              <p className="font-headline-sm text-headline-sm font-extrabold text-on-surface">
                ฿{MONEY.format(estimatedTotal)}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={resetDraft}
                className="rounded-xl bg-surface-container px-3 py-2 font-label-md text-label-md font-semibold text-on-surface"
              >
                ล้าง
              </button>
              <button
                type="button"
                onClick={() => void savePlan()}
                disabled={saving}
                className="flex items-center gap-1.5 rounded-xl bg-secondary-container px-4 py-2 font-label-md text-label-md font-bold text-on-secondary shadow-sm disabled:opacity-60"
              >
                <span className="material-symbols-outlined text-[18px]">save</span>
                {saving ? "กำลังบันทึก..." : "บันทึกแผน"}
              </button>
            </div>
          </div>

          {/* Saved plans */}
          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">แผนที่บันทึกไว้</h2>
              <button
                type="button"
                onClick={() => setPlansReloadKey((value) => value + 1)}
                className="flex items-center gap-1 font-label-sm text-label-sm font-bold text-primary"
              >
                <span className="material-symbols-outlined text-[16px]">refresh</span>
                รีเฟรช
              </button>
            </div>

            {plansLoading ? (
              <p className="py-6 text-center font-body-sm text-body-sm text-on-surface-variant">
                กำลังโหลดแผน...
              </p>
            ) : plansError !== "" ? (
              <div className="flex flex-col items-center gap-2 rounded-2xl bg-surface-container-lowest p-6 text-center shadow-sm">
                <span className="material-symbols-outlined text-[32px] text-error">error</span>
                <p className="font-body-md text-body-md text-on-surface">{plansError}</p>
                <button
                  type="button"
                  onClick={() => setPlansReloadKey((value) => value + 1)}
                  className="rounded-xl bg-primary px-4 py-2 font-label-md text-label-md font-bold text-on-primary"
                >
                  ลองใหม่
                </button>
              </div>
            ) : plans.length === 0 ? (
              <div className="flex flex-col items-center gap-2 rounded-2xl bg-surface-container-lowest p-6 text-center shadow-sm">
                <span className="material-symbols-outlined text-[36px] text-on-surface-variant">
                  luggage
                </span>
                <p className="font-body-md text-body-md text-on-surface">ยังไม่มีแผนที่บันทึกไว้</p>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  สร้างแผนด้านบนแล้วกด &quot;บันทึกแผน&quot; เพื่อเก็บไว้ดูภายหลัง
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {plans.map((plan) => {
                  const expanded = expandedPlan === plan.id;
                  const grouped = new Map<number, PlanItem[]>();
                  for (const item of plan.items) {
                    const list = grouped.get(item.day) ?? [];
                    list.push(item);
                    grouped.set(item.day, list);
                  }
                  const daysSorted = [...grouped.keys()].sort((a, b) => a - b);

                  return (
                    <div
                      key={plan.id}
                      className="rounded-2xl bg-surface-container-lowest p-space-md shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="truncate font-headline-sm text-headline-sm font-bold text-on-surface">
                            {plan.title}
                          </h3>
                          <p className="font-body-sm text-body-sm text-on-surface-variant">
                            {formatRange(plan.startDate, plan.endDate)} • {plan.items.length} รายการ
                          </p>
                          {plan.description !== null && plan.description.trim() !== "" ? (
                            <p className="mt-0.5 line-clamp-1 font-body-sm text-body-sm text-tertiary">
                              {plan.description}
                            </p>
                          ) : null}
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setExpandedPlan(expanded ? null : plan.id)}
                            className="flex h-8 items-center gap-1 rounded-full bg-surface-container px-2.5 font-label-sm text-label-sm font-bold text-on-surface"
                          >
                            <span className="material-symbols-outlined text-[16px]">
                              {expanded ? "expand_less" : "expand_more"}
                            </span>
                            {expanded ? "ย่อ" : "ดูแผน"}
                          </button>
                          <button
                            type="button"
                            aria-label={`ลบแผน ${plan.title}`}
                            onClick={() => void deletePlan(plan)}
                            disabled={deleting === plan.id}
                            className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-container text-on-surface-variant transition-colors hover:text-error disabled:opacity-50"
                          >
                            <span className="material-symbols-outlined text-[18px]">delete</span>
                          </button>
                        </div>
                      </div>

                      <div className="mt-2 flex items-center justify-between">
                        <span className="font-label-sm text-label-sm text-on-surface-variant">
                          ราคาประเมิน
                        </span>
                        <span className="font-label-md text-label-md font-bold text-on-surface">
                          ฿{MONEY.format(planTotal(plan))}
                        </span>
                      </div>

                      {expanded ? (
                        <div className="mt-3 flex flex-col gap-2 border-t border-outline-variant/40 pt-3">
                          {daysSorted.map((dayNumber) => (
                            <div key={dayNumber}>
                              <p className="mb-1 font-label-sm text-label-sm font-bold uppercase tracking-wider text-primary">
                                Day {dayNumber}
                              </p>
                              <ul className="flex flex-col gap-1.5">
                                {(grouped.get(dayNumber) ?? []).map((item) => {
                                  const catalogItem = catalogMap.get(`${item.type}:${item.targetId}`);
                                  return (
                                    <li
                                      key={item.id}
                                      className="flex items-center justify-between gap-2 rounded-lg bg-surface-container-low px-2.5 py-1.5"
                                    >
                                      <span className="min-w-0 truncate font-body-sm text-body-sm text-on-surface">
                                        {catalogItem?.name ?? item.note ?? item.targetId}
                                      </span>
                                      <span className="shrink-0 font-label-sm text-label-sm text-on-surface-variant">
                                        {item.type === "ACTIVITY"
                                          ? "กิจกรรม"
                                          : item.type === "STAY"
                                            ? "ที่พัก"
                                            : item.type === "TRANSPORT"
                                              ? "รถเช่า"
                                              : item.type}
                                      </span>
                                    </li>
                                  );
                                })}
                              </ul>
                            </div>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      {/* Toast */}
      <div
        className={`fixed bottom-24 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-inverse-surface px-4 py-2 font-label-md text-label-md text-inverse-on-surface shadow-xl transition-all duration-300 md:bottom-8 ${
          toast !== null ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0"
        }`}
      >
        <span className="material-symbols-outlined text-[18px] text-secondary-container">
          check_circle
        </span>
        <span>{toast ?? ""}</span>
      </div>
    </>
  );
}
