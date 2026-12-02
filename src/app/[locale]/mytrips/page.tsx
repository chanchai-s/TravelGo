"use client";

import { useCallback, useEffect, useState } from "react";
import {
  apiCancelBooking,
  apiCancelRentalBooking,
  apiChangeBookingDates,
  apiCreateReview,
  apiCreateStayDeposit,
  apiMyBookings,
} from "@/app/Api/mainApi";
import type { RentalDetail } from "@/app/[locale]/rentcars/types/api";
import { useI18n } from "@/i18n";

type Booking = {
  id: string;
  ref: string;
  type: string;
  status: string;
  totalPrice: number;
  paymentStatus?: "PENDING" | "PAID" | "FAILED" | "REFUND_PENDING" | "REFUNDED";
  depositAmount?: number;
  balanceAmount?: number;
  travelDate: string | null;
  checkIn: string | null;
  checkOut: string | null;
  stay: {
    id: string;
    name: string;
    location: string;
    photos: { url: string }[];
  } | null;
  rentalDetail: RentalDetail | null;
  review: { id: string; rating: number; text: string | null } | null;
};

const TABS = [
  { key: "UPCOMING", label: "กำลังจะไป" },
  { key: "COMPLETED", label: "ไปแล้ว" },
  { key: "CANCELLED", label: "ยกเลิก" },
];

const STATUS_TEXT: Record<string, string> = {
  UPCOMING: "ยืนยันแล้ว",
  COMPLETED: "เสร็จสิ้น",
  CANCELLED: "ยกเลิกแล้ว",
};

/** สถานะละเอียดของการจองรถ (RentalDetail.status) */
const RENTAL_STATUS_TEXT: Record<string, string> = {
  PENDING_PARTNER: "รอพาร์ทเนอร์อนุมัติ",
  RESERVED: "อนุมัติแล้ว · ชำระเงินที่สาขา",
  PAID: "ชำระเงินแล้ว",
  PICKED_UP: "รับรถแล้ว",
  RETURNED: "คืนรถแล้ว",
  COMPLETED: "เสร็จสิ้น",
  CANCELLED: "ยกเลิกแล้ว",
  REJECTED: "พาร์ทเนอร์ปฏิเสธ",
  NO_SHOW: "ไม่มารับรถ",
};

/** รถที่ยังยกเลิกได้ (ก่อนรับรถ) */
const RENTAL_CANCELABLE = ["PENDING_PARTNER", "RESERVED", "PAID"];

function formatDateTime(value: string | null | undefined): string {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function MyTripsPage() {
  const { locale } = useI18n();
  const [tab, setTab] = useState("UPCOMING");
  const [items, setItems] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  // แบนเนอร์ผลลัพธ์กลับจาก Stripe Checkout (?payment=success|cancel)
  const [paymentBanner, setPaymentBanner] = useState<"success" | "cancel" | "">("");

  // กำลังเปลี่ยนวัน: bookingId
  const [editing, setEditing] = useState("");
  const [newCheckIn, setNewCheckIn] = useState("");
  const [newCheckOut, setNewCheckOut] = useState("");

  // กำลังเขียนรีวิว: stayId
  const [reviewStay, setReviewStay] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiMyBookings();
      setItems(((res.data ?? {}) as { data?: Booking[] }).data ?? []);
      setError("");
    } catch (err: unknown) {
      const code = (err as { response?: { status?: number } })?.response
        ?.status;
      setError(code === 401 ? "กรุณาล็อกอินก่อน" : "โหลดการจองไม่สำเร็จ");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // อ่านผลลัพธ์จาก Stripe ที่ส่งกลับมา แล้วล้าง query ออกจาก URL
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const payment = params.get("payment");
    if (payment !== "success" && payment !== "cancel") return;

    setPaymentBanner(payment);
    params.delete("payment");
    params.delete("booking");
    const query = params.toString();
    window.history.replaceState(
      {},
      "",
      `${window.location.pathname}${query ? `?${query}` : ""}`,
    );

    if (payment === "success") {
      // webhook อาจอัปเดตช้ากว่าการ redirect — รีเฟรชสถานะอีกครั้ง
      void load();
      const timer = window.setTimeout(() => void load(), 3000);
      return () => window.clearTimeout(timer);
    }
  }, [load]);

  const cancel = async (item: Booking) => {
    setError("");
    setNotice("");
    const isRental = item.rentalDetail !== null;
    const promptText = isRental
      ? "ยกเลิกการจองรถนี้ใช่ไหม? (ถ้าชำระเงินแล้วจะได้รับคืนเฉพาะเงินมัดจำที่สาขา)"
      : "ยกเลิกการจองนี้ใช่ไหม? (ถ้าชำระมัดจำแล้ว ระบบจะคืนเงินผ่าน Stripe อัตโนมัติ)";
    if (!window.confirm(promptText)) {
      return;
    }
    try {
      const res = isRental
        ? await apiCancelRentalBooking(item.id)
        : await apiCancelBooking(item.id);
      setNotice(
        ((res.data ?? {}) as { message?: string }).message ?? "ยกเลิกแล้ว",
      );
      await load();
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { message?: string } } })
        ?.response?.data?.message;
      setError(message ?? "ยกเลิกไม่สำเร็จ");
    }
  };

  const saveDates = async (id: string) => {
    setError("");
    setNotice("");
    try {
      await apiChangeBookingDates(id, newCheckIn, newCheckOut);
      setEditing("");
      setNotice("เปลี่ยนวันที่แล้ว");
      await load();
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { message?: string } } })
        ?.response?.data?.message;
      setError(message ?? "เปลี่ยนวันไม่สำเร็จ");
    }
  };

  const submitReview = async () => {
    setError("");
    try {
      await apiCreateReview(reviewStay, reviewRating, reviewText);
      setReviewStay("");
      setReviewText("");
      setReviewRating(5);
      await load();
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { message?: string } } })
        ?.response?.data?.message;
      setError(message ?? "ส่งรีวิวไม่สำเร็จ");
    }
  };

  const payDeposit = async (item: Booking) => {
    setError("");
    setNotice("");
    try {
      const res = await apiCreateStayDeposit(item.id, locale);
      const checkoutUrl = ((res.data ?? {}) as { data?: { url?: string } }).data
        ?.url;
      if (!checkoutUrl) throw new Error("ไม่สามารถสร้าง Stripe Checkout ได้");
      window.location.assign(checkoutUrl);
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { message?: string } } })
        ?.response?.data?.message;
      setError(message ?? "สร้างหน้าชำระเงินไม่สำเร็จ");
    }
  };

  const visible = items.filter((item) => item.status === tab);

  return (
    <div className="mx-auto w-full max-w-4xl px-margin py-4 md:py-8">
      <h1 className="font-headline-md text-headline-md font-extrabold tracking-tight text-on-surface">
        การเดินทางของฉัน
      </h1>

      <div className="mt-4 flex items-center justify-between gap-1 rounded-xl bg-surface-container-high p-1">
        {TABS.map((item) => {
          const count = items.filter((row) => row.status === item.key).length;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 font-label-md text-label-md ${
                tab === item.key
                  ? "bg-surface-container-lowest font-bold text-primary-container shadow-sm"
                  : "text-on-surface-variant"
              }`}
            >
              {item.label}
              <span className="rounded-full bg-primary-fixed px-1.5 py-0.5 text-[10px] font-bold text-on-primary-fixed">
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {paymentBanner === "success" ? (
        <p className="mt-3 flex items-center gap-2 rounded-xl bg-secondary-container px-3 py-2 font-body-md text-body-md font-bold text-on-secondary-container">
          <span className="material-symbols-outlined text-[18px]">
            check_circle
          </span>
          ชำระเงินมัดจำสำเร็จ — กำลังอัปเดตสถานะการจอง
        </p>
      ) : null}
      {paymentBanner === "cancel" ? (
        <p className="mt-3 flex items-center gap-2 rounded-xl bg-surface-container-high px-3 py-2 font-body-md text-body-md text-on-surface-variant">
          <span className="material-symbols-outlined text-[18px]">
            info
          </span>
          ยกเลิกการชำระเงินแล้ว — ยังไม่มีการตัดเงิน
        </p>
      ) : null}

      {notice !== "" ? (
        <p className="mt-3 font-body-md text-body-md text-secondary">
          {notice}
        </p>
      ) : null}
      {error !== "" ? (
        <p className="mt-3 font-body-md text-body-md text-error">{error}</p>
      ) : null}

      <div className="mt-4 flex flex-col gap-3">
        {loading ? (
          <p className="font-body-md text-body-md text-tertiary">
            กำลังโหลด...
          </p>
        ) : null}

        {!loading &&
          visible.map((item) => {
            const rental = item.rentalDetail;
            const image = rental
              ? (rental.vehicle?.imageUrl ?? null)
              : (item.stay?.photos[0]?.url ?? null);
            const title = rental
              ? (rental.vehicle?.name ?? "รถเช่า")
              : (item.stay?.name ?? "-");
            const subtitle = rental
              ? `${rental.branch?.name ?? "-"} · ${formatDateTime(rental.pickupAt)} → ${formatDateTime(rental.dropoffAt)}`
              : `${item.stay?.location ?? "-"} · ${formatDateTime(item.travelDate)}`;
            const statusLabel = rental
              ? (RENTAL_STATUS_TEXT[rental.status] ?? rental.status)
              : (STATUS_TEXT[item.status] ?? item.status);
            const canCancelRental =
              rental !== null && RENTAL_CANCELABLE.includes(rental.status);

            return (
              <div
                key={item.id}
                className="rounded-2xl bg-surface-container-lowest p-4 shadow-sm"
              >
                <div className="flex gap-3">
                  {image ? (
                    <img
                      src={image}
                      alt=""
                      className="h-20 w-24 shrink-0 rounded-xl object-cover"
                    />
                  ) : (
                    <div className="h-20 w-24 shrink-0 rounded-xl bg-surface-container-low" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-label-sm text-label-sm font-bold text-primary">
                      {item.ref} · {statusLabel}
                    </p>
                    <p className="truncate font-headline-sm text-headline-sm font-bold text-on-surface">
                      {title}
                      <span className="ml-2 rounded-full bg-secondary-container px-2 py-0.5 align-middle font-label-sm text-[10px] font-bold text-on-secondary">
                        {rental ? "รถเช่า" : "ที่พัก"}
                      </span>
                    </p>
                    <p className="font-body-sm text-body-sm text-tertiary">
                      {subtitle}
                    </p>
                    <p className="mt-1 font-label-md text-label-md font-bold text-on-surface">
                      ฿{item.totalPrice.toLocaleString()}
                      {rental ? (
                        <span className="ml-2 font-body-sm font-normal text-tertiary">
                          · มัดจำ ฿{rental.depositAmount.toLocaleString()}
                        </span>
                      ) : null}
                    </p>
                  </div>
                </div>

                {item.status === "UPCOMING" ? (
                  rental ? (
                    <>
                      <p className="mt-3 flex items-center gap-2 rounded-xl bg-primary-fixed/60 px-3 py-2 font-body-sm text-body-sm text-on-surface">
                        <span className="material-symbols-outlined text-[18px]">
                          directions_car
                        </span>
                        {rental.status === "PENDING_PARTNER"
                          ? "รอพาร์ทเนอร์อนุมัติ — จะแจ้งผลให้ทราบ"
                          : rental.status === "PAID"
                            ? "ชำระเงินแล้ว — นำใบจองไปรับรถที่สาขา"
                            : "อนุมัติแล้ว — ชำระเงินและรับรถที่สาขา"}
                      </p>

                      {canCancelRental ? (
                        <button
                          type="button"
                          onClick={() => cancel(item)}
                          className="mt-2 h-11 w-full rounded-xl bg-error-container font-label-md text-label-md font-bold text-on-error-container"
                        >
                          ยกเลิกการจองรถ
                        </button>
                      ) : null}
                    </>
                  ) : (
                    <>
                      <p className="mt-3 flex items-center gap-2 rounded-xl bg-primary-fixed/60 px-3 py-2 font-body-sm text-body-sm text-on-surface">
                        <span className="material-symbols-outlined text-[18px]">
                          qr_code_2
                        </span>
                        แสดงคิวอาร์ดตอนเช็คอินที่หน้าที่พัก
                      </p>

                      <div className="mt-2 flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(item.id);
                            setNewCheckIn(item.checkIn ?? "");
                            setNewCheckOut(item.checkOut ?? "");
                          }}
                          className="h-11 flex-1 rounded-xl bg-surface-container-low font-label-md text-label-md font-bold text-on-surface"
                        >
                          เปลี่ยนวัน
                        </button>
                        <button
                          type="button"
                          onClick={() => cancel(item)}
                          className="h-11 flex-1 rounded-xl bg-error-container font-label-md text-label-md font-bold text-on-error-container"
                        >
                          ยกเลิก
                        </button>
                      </div>

                      {editing === item.id ? (
                        <div className="mt-2 rounded-xl bg-surface-container-low p-3">
                          <div className="grid grid-cols-2 gap-2">
                            <label className="font-label-sm text-label-sm font-bold text-on-surface">
                              เช็คอิน
                              <input
                                type="date"
                                value={newCheckIn}
                                onChange={(event) =>
                                  setNewCheckIn(event.target.value)
                                }
                                className="mt-1 h-10 w-full rounded-lg bg-surface-container-lowest px-2"
                              />
                            </label>
                            <label className="font-label-sm text-label-sm font-bold text-on-surface">
                              เช็คเอาท์
                              <input
                                type="date"
                                value={newCheckOut}
                                onChange={(event) =>
                                  setNewCheckOut(event.target.value)
                                }
                                className="mt-1 h-10 w-full rounded-lg bg-surface-container-lowest px-2"
                              />
                            </label>
                          </div>
                          <p className="mt-2 font-body-sm text-body-sm text-tertiary">
                            ระบบจะเช็คห้องว่างของช่วงใหม่ก่อนบันทึก
                          </p>
                          <button
                            type="button"
                            onClick={() => saveDates(item.id)}
                            className="mt-2 h-10 w-full rounded-xl bg-primary font-label-md text-label-md font-bold text-on-primary"
                          >
                            บันทึกวันที่ใหม่
                          </button>
                        </div>
                      ) : null}
                    </>
                  )
                ) : null}

                {item.status === "COMPLETED" && item.stay ? (
                  item.review ? (
                    <div className="mt-3 rounded-xl bg-surface-container-low p-3">
                      <p className="font-label-sm text-label-sm font-bold text-on-surface">
                        รีวิวของคุณ: {"★".repeat(item.review.rating)}
                      </p>
                      {item.review.text ? (
                        <p className="font-body-sm text-body-sm text-tertiary">
                          {item.review.text}
                        </p>
                      ) : null}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setReviewStay(item.stay!.id)}
                      className="mt-3 h-11 w-full rounded-xl bg-secondary-container font-label-md text-label-md font-bold text-on-secondary"
                    >
                      เขียนรีวิว
                    </button>
                  )
                ) : null}

                {rental &&
                rental.status === "RESERVED" &&
                item.depositAmount ? (
                  <div className="mt-4 rounded-xl bg-surface-container-low p-3">
                    <p className="font-body-sm text-body-sm text-tertiary">
                      กรุณาชำระเงินมัดจำเพื่อยืนยันการจองรถ
                    </p>
                    <p className="mt-1 font-label-md text-label-md font-bold text-on-surface">
                      ฿{item.depositAmount.toLocaleString()}
                    </p>
                    <button
                      type="button"
                      onClick={() => payDeposit(item)}
                      className="mt-2 h-10 w-full rounded-xl bg-primary font-label-md text-label-md font-bold text-on-primary"
                    >
                      ชำระเงินมัดจำ
                    </button>
                  </div>
                ) : (
                  <>
                    {item.paymentStatus === "PAID" ? (
                      <p className="mt-3 flex items-center gap-2 rounded-xl bg-secondary-container px-3 py-2 font-body-sm text-body-sm text-on-secondary-container">
                        <span className="material-symbols-outlined text-[18px]">
                          check_circle
                        </span>
                        ชำระมัดจำแล้ว
                        {item.depositAmount
                          ? ` ฿${item.depositAmount.toLocaleString()}`
                          : ""}
                        {item.balanceAmount
                          ? ` · คงเหลือ ฿${item.balanceAmount.toLocaleString()}`
                          : ""}
                      </p>
                    ) : item.paymentStatus === "REFUND_PENDING" ? (
                      <p className="mt-3 flex items-center gap-2 rounded-xl bg-primary-fixed/60 px-3 py-2 font-body-sm text-body-sm text-on-surface">
                        <span className="material-symbols-outlined text-[18px]">
                          restore
                        </span>
                        กำลังคืนเงินมัดจำผ่าน Stripe
                      </p>
                    ) : item.paymentStatus === "REFUNDED" ? (
                      <p className="mt-3 flex items-center gap-2 rounded-xl bg-primary-fixed/60 px-3 py-2 font-body-sm text-body-sm text-on-surface">
                        <span className="material-symbols-outlined text-[18px]">
                          check_circle
                        </span>
                        คืนเงินมัดจำแล้ว
                      </p>
                    ) : (
                      <>
                        <p className="mt-3 flex items-center gap-2 rounded-xl bg-primary-fixed/60 px-3 py-2 font-body-sm text-body-sm text-on-surface">
                          <span className="material-symbols-outlined text-[18px]">
                            payments
                          </span>
                          ยังไม่ได้ชำระมัดจำผ่าน Stripe
                        </p>
                        {item.status === "UPCOMING" ? (
                          <button
                            type="button"
                            onClick={() => void payDeposit(item)}
                            className="mt-2 h-11 w-full rounded-xl bg-primary font-label-md text-label-md font-bold text-on-primary"
                          >
                            ชำระมัดจำ
                            {item.depositAmount
                              ? ` ฿${item.depositAmount.toLocaleString()}`
                              : ""}
                          </button>
                        ) : null}
                      </>
                    )}

                    <div className="mt-2 flex gap-2">
                      {/* payment-status-actions */}
                    </div>
                  </>
                )}
              </div>
            );
          })}
      </div>
    </div>
  );
}
