"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  apiClaimVoucher,
  apiListMyVouchers,
  apiListPublicVouchers,
  apiValidateVoucher,
} from "@/app/Api/mainApi";
import { useAuthStore } from "@/app/stores/auth.stores";
import {
  CATEGORY_CHIPS,
  PROMO_HEADER,
  PROMO_SEARCH,
  type VoucherFilter,
} from "@/data/promotions";

type PublicVoucher = {
  id: string;
  code: string;
  title: string;
  type: string;
  value: number;
  minSpend: number;
  maxDiscount: number | null;
  category: string;
  condition: string | null;
  scope: string;
  expiresAt: string | null;
  remaining: number | null;
};

const CATEGORY_META: Record<
  string,
  { chip: VoucherFilter; label: string; icon: string; highlight: boolean }
> = {
  STAYS: { chip: "stays", label: "Stays", icon: "hotel", highlight: false },
  FLIGHTS: { chip: "flights", label: "Flights", icon: "flight", highlight: false },
  ACTIVITIES: { chip: "activities", label: "Tours", icon: "attractions", highlight: true },
  TRANSPORT: { chip: "transport", label: "Rental", icon: "directions_car", highlight: false },
  GENERAL: { chip: "all", label: "General", icon: "local_offer", highlight: false },
};

const MONEY = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const EXPIRY = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

function errorMessage(error: unknown, fallback: string) {
  const err = error as { response?: { data?: { message?: string } } };
  const message = err?.response?.data?.message;
  return typeof message === "string" && message.trim() !== "" ? message : fallback;
}

function metaOf(voucher: PublicVoucher) {
  return CATEGORY_META[voucher.category] ?? CATEGORY_META.GENERAL!;
}

function discountMain(voucher: PublicVoucher) {
  return voucher.type === "PERCENT"
    ? `${voucher.value}%`
    : `฿${MONEY.format(voucher.value)}`;
}

function discountSub(voucher: PublicVoucher) {
  return voucher.type === "PERCENT" ? "OFF" : "Instant";
}

function conditionText(voucher: PublicVoucher) {
  if (voucher.condition !== null && voucher.condition.trim() !== "") {
    return voucher.condition;
  }
  const parts: string[] = [];
  if (voucher.minSpend > 0) {
    parts.push(`ขั้นต่ำ ฿${MONEY.format(voucher.minSpend)}`);
  } else {
    parts.push("ไม่มีขั้นต่ำ");
  }
  if (voucher.maxDiscount !== null && voucher.type === "PERCENT") {
    parts.push(`ลดสูงสุด ฿${MONEY.format(voucher.maxDiscount)}`);
  }
  return parts.join(" • ");
}

function expiryText(voucher: PublicVoucher) {
  if (voucher.expiresAt === null) {
    return "ไม่มีวันหมดอายุ";
  }
  const date = new Date(voucher.expiresAt);
  if (Number.isNaN(date.getTime())) {
    return "ไม่มีวันหมดอายุ";
  }
  return `Exp: ${EXPIRY.format(date)}`;
}

function VoucherCard({
  voucher,
  collected,
  busy,
  onCollect,
  onCopy,
}: {
  voucher: PublicVoucher;
  collected: boolean;
  busy: boolean;
  onCollect: () => void;
  onCopy: () => void;
}) {
  const meta = metaOf(voucher);
  const accent = meta.highlight ? "text-secondary-container" : "text-primary";
  const accentBg = meta.highlight ? "bg-secondary-container/10" : "bg-primary/10";

  return (
    <div className="relative flex flex-row items-stretch overflow-hidden rounded-2xl bg-surface-container-lowest shadow-sm">
      <div className={`flex w-28 flex-col items-center justify-center p-3 text-center ${accentBg}`}>
        <span
          className={`font-headline-lg text-headline-lg font-extrabold leading-none tracking-tight ${accent}`}
        >
          {discountMain(voucher)}
        </span>
        <span
          className={`mt-1 font-label-sm text-label-sm font-bold uppercase tracking-wider ${accent}`}
        >
          {discountSub(voucher)}
        </span>
        <div className={`mt-2 flex items-center gap-1 ${accent}`}>
          <span className="material-symbols-outlined text-[14px]">{meta.icon}</span>
          <span className="text-[10px] font-bold uppercase">{meta.label}</span>
        </div>
      </div>

      <div className="relative z-10 flex w-0 flex-col items-center justify-between">
        <div className="-ml-2 -mt-2 h-4 w-4 rounded-full bg-surface shadow-inner" />
        <div className="my-1 h-full border-l-2 border-dashed border-outline-variant/60" />
        <div className="-mb-2 -ml-2 h-4 w-4 rounded-full bg-surface shadow-inner" />
      </div>

      <div className="flex flex-1 flex-col justify-between p-3.5 pl-4">
        <div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="rounded bg-surface-container-high px-2 py-0.5 font-mono text-[11px] font-bold tracking-widest text-on-surface">
                {voucher.code}
              </span>
              {voucher.remaining !== null && voucher.remaining <= 50 ? (
                <span className="rounded-full bg-secondary-container px-1.5 py-0.5 font-label-sm text-[10px] font-extrabold text-on-secondary">
                  เหลือ {voucher.remaining}
                </span>
              ) : null}
            </div>
            <button
              type="button"
              aria-label={`Copy code ${voucher.code}`}
              onClick={onCopy}
              className="text-tertiary transition-colors hover:text-primary"
            >
              <span className="material-symbols-outlined text-[16px]">content_copy</span>
            </button>
          </div>
          <h3 className="mt-1.5 font-headline-sm text-[15px] font-bold leading-snug text-on-surface">
            {voucher.title}
          </h3>
          <p className="mt-0.5 font-body-sm text-body-sm text-on-surface-variant">
            {conditionText(voucher)}
          </p>
        </div>
        <div className="mt-3 flex items-center justify-between pt-2">
          <div className="flex items-center gap-1 font-body-sm text-[11px] text-on-surface-variant">
            <span className="material-symbols-outlined text-[13px]">event</span>
            <span>{expiryText(voucher)}</span>
          </div>
          <button
            type="button"
            onClick={onCollect}
            disabled={collected || busy}
            className={`flex items-center gap-1 rounded-xl px-3.5 py-1.5 font-label-sm text-label-sm font-bold shadow-sm transition-all active:scale-95 ${
              collected
                ? "bg-surface-container-high text-primary"
                : "bg-primary-container text-on-primary-container"
            } ${busy ? "opacity-60" : ""}`}
          >
            {collected ? (
              <>
                <span className="material-symbols-outlined text-[15px]">check_circle</span>
                <span>Collected</span>
              </>
            ) : busy ? (
              <span>กำลังเก็บ...</span>
            ) : (
              <span>Collect Voucher</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

function SkeletonCard() {
  return (
    <div className="flex h-[132px] overflow-hidden rounded-2xl bg-surface-container-lowest shadow-sm">
      <div className="w-28 animate-pulse bg-surface-container" />
      <div className="flex-1 space-y-3 p-4">
        <div className="h-3 w-24 animate-pulse rounded bg-surface-container" />
        <div className="h-4 w-3/4 animate-pulse rounded bg-surface-container" />
        <div className="h-3 w-1/2 animate-pulse rounded bg-surface-container" />
      </div>
    </div>
  );
}

export function PromotionsExplorer() {
  const token = useAuthStore((state) => state.token);
  const [promoInput, setPromoInput] = useState("");
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [validating, setValidating] = useState(false);
  const [filter, setFilter] = useState<VoucherFilter>("all");
  const [vouchers, setVouchers] = useState<PublicVoucher[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [collected, setCollected] = useState<ReadonlySet<string>>(new Set());
  const [collecting, setCollecting] = useState<string | null>(null);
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

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    apiListPublicVouchers()
      .then((res) => {
        const data = (res.data ?? {}) as { data?: PublicVoucher[] };
        if (active) {
          setVouchers(Array.isArray(data.data) ? data.data : []);
        }
      })
      .catch(() => {
        if (active) {
          setVouchers([]);
          setError("โหลดรายการคูปองไม่สำเร็จ กรุณาลองใหม่อีกครั้ง");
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

  useEffect(() => {
    let active = true;
    if (token === null) {
      setCollected(new Set());
      return () => {
        active = false;
      };
    }

    apiListMyVouchers()
      .then((res) => {
        const data = (res.data ?? {}) as { data?: { code?: string }[] };
        if (!active) {
          return;
        }
        const codes = (Array.isArray(data.data) ? data.data : [])
          .map((item) => item.code)
          .filter((code): code is string => typeof code === "string");
        setCollected(new Set(codes));
      })
      .catch(() => {
        // กระเป๋าคูปองโหลดไม่ได้ก็ไม่ควรทำให้หน้าพัง
      });

    return () => {
      active = false;
    };
  }, [token]);

  const visible = useMemo(() => {
    if (filter === "all") {
      return vouchers;
    }
    return vouchers.filter((voucher) => metaOf(voucher).chip === filter);
  }, [filter, vouchers]);

  const applyPromo = async () => {
    const code = promoInput.trim().toUpperCase();
    if (code === "") {
      setFeedback({ ok: false, text: "กรุณากรอกโค้ดคูปอง" });
      return;
    }
    if (validating) {
      return;
    }

    setValidating(true);
    try {
      const res = await apiValidateVoucher(code);
      const payload = (res.data ?? {}) as { data?: { voucher?: { title?: string } } };
      const title = payload.data?.voucher?.title;
      setFeedback({
        ok: true,
        text: `โค้ด "${code}" ใช้ได้${typeof title === "string" ? ` — ${title}` : ""}`,
      });
      setPromoInput("");
    } catch (err) {
      setFeedback({
        ok: false,
        text: errorMessage(err, `โค้ด "${code}" ไม่ถูกต้องหรือหมดอายุแล้ว`),
      });
    } finally {
      setValidating(false);
    }
  };

  const copyCode = (code: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard !== undefined) {
      navigator.clipboard.writeText(code).catch(() => undefined);
    }
    showToast(`คัดลอกโค้ด ${code} แล้ว`);
  };

  const collect = async (voucher: PublicVoucher) => {
    if (collected.has(voucher.code)) {
      showToast("คูปองนี้อยู่ในกระเป๋าของคุณแล้ว");
      return;
    }
    if (token === null) {
      showToast("กรุณาเข้าสู่ระบบก่อนเก็บคูปอง");
      return;
    }

    setCollecting(voucher.code);
    try {
      await apiClaimVoucher(voucher.code);
      setCollected((prev) => new Set(prev).add(voucher.code));
      showToast(`เก็บคูปอง ${voucher.code} แล้ว`);
    } catch (err) {
      showToast(errorMessage(err, "เก็บคูปองไม่สำเร็จ กรุณาลองใหม่"));
    } finally {
      setCollecting(null);
    }
  };

  return (
    <>
      {/* Title */}
      <div className="mb-3 flex items-center justify-between">
        <div>
          <p className="font-label-sm text-label-sm font-extrabold uppercase tracking-wider text-primary">
            {PROMO_HEADER.eyebrow}
          </p>
          <h1 className="font-headline-md text-headline-md font-extrabold tracking-tight text-on-surface">
            {PROMO_HEADER.title}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-full bg-secondary-fixed px-2.5 py-1 text-on-secondary-fixed shadow-sm">
            <span className="material-symbols-outlined text-[16px] text-secondary-container">
              local_fire_department
            </span>
            <span className="font-label-sm text-label-sm font-bold">
              {loading ? "..." : `${vouchers.length} Active`}
            </span>
          </div>
          <Link
            href="/vouchers"
            className="flex items-center gap-1 rounded-full bg-surface-container-lowest px-3 py-1 font-label-sm text-label-sm font-bold text-primary shadow-sm"
          >
            <span className="material-symbols-outlined text-[16px]">wallet</span>
            กระเป๋าคูปอง
          </Link>
        </div>
      </div>

      {/* Promo Code Search */}
      <div className="relative flex items-center rounded-xl bg-surface-container-lowest p-1.5 shadow-sm">
        <div className="flex items-center pl-2.5 pr-1 text-on-surface-variant">
          <span className="material-symbols-outlined text-[20px]">confirmation_number</span>
        </div>
        <input
          type="text"
          value={promoInput}
          onChange={(event) => setPromoInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              void applyPromo();
            }
          }}
          placeholder={PROMO_SEARCH.placeholder}
          className="w-full bg-transparent px-2 font-body-md text-body-md uppercase tracking-wide text-on-surface placeholder:text-outline focus:outline-none"
        />
        <button
          type="button"
          onClick={() => void applyPromo()}
          disabled={validating}
          className="whitespace-nowrap rounded-lg bg-primary-container px-4 py-2 font-label-md text-label-md font-bold text-on-primary-container shadow-sm transition-all hover:opacity-95 active:scale-95 disabled:opacity-60"
        >
          {validating ? "Checking..." : "Apply"}
        </button>
      </div>
      {feedback !== null ? (
        <p
          className={`mt-1.5 px-1 font-label-sm text-label-sm font-semibold ${
            feedback.ok ? "text-primary" : "text-error"
          }`}
        >
          {feedback.text}
        </p>
      ) : null}

      {/* Category Chips */}
      <div className="my-3">
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto text-nowrap pb-1">
          {CATEGORY_CHIPS.map((chip) => {
            const active = chip.id === filter;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setFilter(chip.id)}
                className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-label-md text-label-md shadow-sm transition-colors ${
                  active
                    ? "bg-primary-container font-bold text-on-primary"
                    : "bg-surface-container-lowest font-semibold text-on-surface"
                }`}
              >
                <span className="material-symbols-outlined text-[16px]">{chip.icon}</span>
                {chip.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Vouchers */}
      {loading ? (
        <div className="my-3 flex flex-col gap-3.5">
          {Array.from({ length: 3 }).map((_, index) => (
            <SkeletonCard key={index} />
          ))}
        </div>
      ) : error !== "" ? (
        <div className="my-4 flex flex-col items-center gap-3 rounded-2xl bg-surface-container-lowest p-8 text-center shadow-sm">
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
      ) : visible.length === 0 ? (
        <div className="my-4 flex flex-col items-center gap-3 rounded-2xl bg-surface-container-lowest p-8 text-center shadow-sm">
          <span className="material-symbols-outlined text-[40px] text-on-surface-variant">
            local_activity
          </span>
          <h2 className="font-headline-sm text-headline-sm font-bold text-on-surface">
            ยังไม่มีคูปองที่เปิดให้เก็บ
          </h2>
          <p className="max-w-md font-body-md text-body-md text-on-surface-variant">
            {vouchers.length === 0
              ? "ตอนนี้ยังไม่มีคูปองในระบบ กรุณากลับมาใหม่ภายหลัง"
              : "ไม่มีคูปองในหมวดนี้ ลองเลือกหมวดอื่นดูได้เลย"}
          </p>
          {vouchers.length > 0 ? (
            <button
              type="button"
              onClick={() => setFilter("all")}
              className="rounded-xl bg-primary px-4 py-2 font-label-md text-label-md font-bold text-on-primary"
            >
              ดูคูปองทั้งหมด
            </button>
          ) : null}
        </div>
      ) : (
        <div className="my-3 flex flex-col gap-3.5">
          {visible.map((voucher) => (
            <VoucherCard
              key={voucher.id}
              voucher={voucher}
              collected={collected.has(voucher.code)}
              busy={collecting === voucher.code}
              onCollect={() => void collect(voucher)}
              onCopy={() => copyCode(voucher.code)}
            />
          ))}
        </div>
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
