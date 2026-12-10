import Link from "next/link";
import {
  formatVoucherDiscount,
  formatVoucherMeta,
  type PublicVoucher,
} from "@/lib/vouchers";

const API_BASE =
  process.env["NEXT_PUBLIC_API_BASE_URL"] ?? "http://localhost:4000";

// คูปองจริงจากระบบ — ถ้ายิงไม่ได้/ยังไม่มีคูปอง ให้ซ่อนทั้งแบนเนอร์
async function fetchFeaturedVoucher(): Promise<PublicVoucher | null> {
  try {
    const res = await fetch(`${API_BASE}/vouchers`, {
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) {
      return null;
    }
    const json = (await res.json()) as { data?: PublicVoucher[] };
    if (!Array.isArray(json.data) || json.data.length === 0) {
      return null;
    }
    const percent = json.data.find((voucher) => voucher.type === "PERCENT");
    return percent ?? json.data[0] ?? null;
  } catch {
    return null;
  }
}

export async function VoucherSpotlight() {
  const voucher = await fetchFeaturedVoucher();

  if (voucher === null) {
    return null;
  }

  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-primary to-primary-container p-4 text-on-primary shadow-md">
      <div className="pointer-events-none absolute -bottom-6 -right-6 h-32 w-32 rounded-full bg-white/10 blur-xl" />
      <div className="relative z-10 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-secondary-container px-2.5 py-0.5 font-label-sm text-label-sm font-bold uppercase tracking-wider text-on-secondary">
            <span className="material-symbols-outlined text-[14px]">loyalty</span>
            Coupon available
          </div>
          <h3 className="pt-1 font-headline-sm text-headline-sm font-bold">
            {formatVoucherDiscount(voucher)}
          </h3>
          <p className="font-body-sm text-body-sm text-on-primary/80">{voucher.title}</p>
          <p className="font-body-sm text-[11px] text-on-primary/70">
            {formatVoucherMeta(voucher)}
          </p>
        </div>
        <div className="flex items-center gap-2 sm:flex-col sm:items-end">
          <span className="rounded-lg border border-dashed border-white/50 bg-white/15 px-2.5 py-1 font-label-md text-label-md font-bold tracking-wider text-on-primary backdrop-blur-md">
            {voucher.code}
          </span>
          <Link
            href="/promotions"
            className="flex items-center gap-0.5 whitespace-nowrap rounded-full bg-surface-container-lowest px-3 py-1 font-label-sm text-label-sm font-bold text-primary shadow-sm"
          >
            ดูทั้งหมด
            <span className="material-symbols-outlined text-[14px]">chevron_right</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
