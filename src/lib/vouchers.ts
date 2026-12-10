// ตัวช่วยแสดงคูปองจาก GET /vouchers (ใช้ร่วมหน้า booking detail และ homepage)

export type PublicVoucher = {
  id: string;
  code: string;
  title: string;
  type: string;
  value: number;
  minSpend: number;
  maxDiscount: number | null;
  category: string;
  expiresAt: string | null;
};

const MONEY = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const DATE = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export function formatVoucherDiscount(voucher: PublicVoucher): string {
  if (voucher.type === "PERCENT") {
    return voucher.maxDiscount !== null && voucher.maxDiscount > 0
      ? `${MONEY.format(voucher.value)}% off · up to ฿${MONEY.format(voucher.maxDiscount)}`
      : `${MONEY.format(voucher.value)}% off`;
  }
  return `฿${MONEY.format(voucher.value)} off`;
}

export function formatVoucherMeta(voucher: PublicVoucher): string {
  const parts: string[] = [];
  if (voucher.minSpend > 0) {
    parts.push(`Min. spend ฿${MONEY.format(voucher.minSpend)}`);
  }
  if (voucher.expiresAt !== null) {
    const date = new Date(voucher.expiresAt);
    if (!Number.isNaN(date.getTime())) {
      parts.push(`Valid until ${DATE.format(date)}`);
    }
  }
  return parts.length > 0 ? parts.join(" · ") : "No minimum spend";
}
