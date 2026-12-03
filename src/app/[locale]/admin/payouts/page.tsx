"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  apiAdminPayouts,
  apiAdminRejectPayoutRequest,
  apiAdminSendPayout,
} from "@/app/Api/mainApi";
import { AdminGate } from "@/components/ride/AdminGate";

type PayoutStatus = "PENDING" | "VERIFIED" | "REJECTED";

type PayoutItem = {
  id: string;
  amount: number;
  bookingId: string;
  booking: {
    ref: string;
    status: string;
    checkOut: string | null;
    totalPrice: number;
  } | null;
};

type PayoutAccount = {
  bankName: string;
  accountHolder: string;
  accountNumberMasked: string;
  status: string;
  stripeAccountId: string | null;
  stripeReady: boolean;
};

type Payout = {
  id: string;
  amount: number;
  status: PayoutStatus;
  requestedAt: string;
  processedAt: string | null;
  host: {
    id: string;
    displayName: string | null;
    contactPhone: string | null;
    user: { name: string; email: string } | null;
    payoutAccount: PayoutAccount | null;
  };
  items: PayoutItem[];
};

const STATUS_LABEL: Record<PayoutStatus, string> = {
  PENDING: "รอโอน",
  VERIFIED: "โอนแล้ว",
  REJECTED: "ปฏิเสธ",
};

const STATUS_TONE: Record<PayoutStatus, string> = {
  PENDING: "bg-secondary-container text-on-secondary",
  VERIFIED: "bg-primary-container text-on-primary-container",
  REJECTED: "bg-error-container text-on-error-container",
};

const ACCOUNT_STATUS_LABEL: Record<string, string> = {
  PENDING: "รอตรวจบัญชี",
  VERIFIED: "บัญชีผ่านการตรวจ",
  REJECTED: "บัญชีถูกตีกลับ",
};

const TABS: { key: "ALL" | PayoutStatus; label: string }[] = [
  { key: "PENDING", label: "รอโอน" },
  { key: "VERIFIED", label: "โอนแล้ว" },
  { key: "REJECTED", label: "ปฏิเสธ" },
  { key: "ALL", label: "ทั้งหมด" },
];

function money(value: number): string {
  return Number(value ?? 0).toLocaleString("th-TH");
}

function dateTime(value: string | null): string {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function messageOf(error: unknown, fallback: string): string {
  const message = (error as { response?: { data?: { message?: string } } })?.response?.data
    ?.message;
  return typeof message === "string" && message !== "" ? message : fallback;
}

function AdminPayoutsPageInner() {
  const [items, setItems] = useState<Payout[]>([]);
  const [tab, setTab] = useState<"ALL" | PayoutStatus>("PENDING");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await apiAdminPayouts("ALL");
      const data = ((res.data ?? {}) as { data?: Payout[] }).data ?? [];
      setItems(data);
    } catch (err: unknown) {
      setError(messageOf(err, "โหลดคิวจ่ายเงินไม่สำเร็จ"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const summary = useMemo(() => {
    const pending = items.filter((row) => row.status === "PENDING");
    const verified = items.filter((row) => row.status === "VERIFIED");
    return {
      pendingCount: pending.length,
      pendingAmount: pending.reduce((sum, row) => sum + row.amount, 0),
      verifiedAmount: verified.reduce((sum, row) => sum + row.amount, 0),
      rejectedCount: items.filter((row) => row.status === "REJECTED").length,
    };
  }, [items]);

  const visible = useMemo(
    () => (tab === "ALL" ? items : items.filter((row) => row.status === tab)),
    [items, tab],
  );

  const counts: Record<"ALL" | PayoutStatus, number> = {
    ALL: items.length,
    PENDING: summary.pendingCount,
    VERIFIED: items.filter((row) => row.status === "VERIFIED").length,
    REJECTED: summary.rejectedCount,
  };

  const run = async (id: string, action: () => Promise<unknown>, okText: string) => {
    setBusy(id);
    setError("");
    setNotice("");
    try {
      await action();
      setNotice(okText);
      await load();
    } catch (err: unknown) {
      setError(messageOf(err, "ทำรายการไม่สำเร็จ"));
    } finally {
      setBusy("");
    }
  };

  const send = (payout: Payout) => {
    const account = payout.host.payoutAccount;
    const ready = account?.status === "VERIFIED" && account.stripeReady;
    const warning = ready
      ? ""
      : "\n\nคำเตือน: บัญชีรับเงินหรือ Stripe Connect ของเจ้าของยังไม่พร้อม — ระบบอาจโอนไม่สำเร็จ";
    if (!window.confirm(`สั่งจ่าย ฿${money(payout.amount)} ให้ ${hostName(payout)} ใช่ไหม?${warning}`)) {
      return;
    }
    void run(
      payout.id,
      () => apiAdminSendPayout(payout.id),
      "สั่งจ่ายแล้ว — ระบบโอนเงินผ่าน Stripe เรียบร้อย",
    );
  };

  const reject = (payout: Payout) => {
    const reason = window.prompt(
      "เหตุผลที่ปฏิเสธคิวจ่ายนี้ (เจ้าของจะเห็นข้อความนี้)",
    );
    if (!reason || reason.trim() === "") {
      return;
    }
    void run(
      payout.id,
      () => apiAdminRejectPayoutRequest(payout.id, reason.trim()),
      "ปฏิเสธคิวจ่ายแล้ว",
    );
  };

  return (
    <main className="mx-auto w-full max-w-5xl px-margin py-4 md:py-8">
      <Link
        href="/admin"
        className="inline-flex items-center gap-1 font-label-md text-label-md font-bold text-primary"
      >
        <span className="material-symbols-outlined text-[18px]">arrow_back</span>
        หลังบ้านแอดมิน
      </Link>

      <h1 className="mt-3 font-headline-md text-headline-md font-extrabold tracking-tight text-on-surface">
        จัดการคิวจ่ายเงินเจ้าของที่พัก
      </h1>
      <p className="mt-1 font-body-sm text-body-sm text-tertiary">
        ตรวจบัญชีและสั่งโอนเงินผ่าน Stripe Connect — ถ้าโอนล้มเหลวรายการจะยังอยู่สถานะรอโอนเพื่อลองใหม่ได้
      </p>

      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="rounded-2xl bg-surface-container-lowest p-4 shadow-sm">
          <p className="font-label-sm text-label-sm text-tertiary">รอโอน</p>
          <p className="font-headline-sm text-headline-sm font-extrabold text-primary">
            ฿{money(summary.pendingAmount)}
          </p>
          <p className="font-body-sm text-body-sm text-tertiary">
            {summary.pendingCount} รายการ
          </p>
        </div>
        <div className="rounded-2xl bg-surface-container-lowest p-4 shadow-sm">
          <p className="font-label-sm text-label-sm text-tertiary">โอนแล้ว</p>
          <p className="font-headline-sm text-headline-sm font-extrabold text-on-surface">
            ฿{money(summary.verifiedAmount)}
          </p>
          <p className="font-body-sm text-body-sm text-tertiary">
            {counts.VERIFIED} รายการ
          </p>
        </div>
        <div className="rounded-2xl bg-surface-container-lowest p-4 shadow-sm">
          <p className="font-label-sm text-label-sm text-tertiary">ปฏิเสธ</p>
          <p className="font-headline-sm text-headline-sm font-extrabold text-on-surface">
            {summary.rejectedCount}
          </p>
          <p className="font-body-sm text-body-sm text-tertiary">รายการ</p>
        </div>
        <div className="rounded-2xl bg-surface-container-lowest p-4 shadow-sm">
          <p className="font-label-sm text-label-sm text-tertiary">ทั้งหมด</p>
          <p className="font-headline-sm text-headline-sm font-extrabold text-on-surface">
            {counts.ALL}
          </p>
          <p className="font-body-sm text-body-sm text-tertiary">รายการ</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`h-9 rounded-full px-3 font-label-sm text-label-sm font-semibold ${
              tab === item.key
                ? "bg-primary text-on-primary"
                : "bg-surface-container-low text-on-surface-variant"
            }`}
          >
            {item.label} ({counts[item.key]})
          </button>
        ))}
        <button
          type="button"
          onClick={() => void load()}
          className="ml-auto h-9 rounded-full bg-surface-container-low px-3 font-label-sm text-label-sm font-semibold text-on-surface-variant"
        >
          รีเฟรช
        </button>
      </div>

      {notice !== "" ? (
        <p className="mt-3 font-body-md text-body-md text-secondary">{notice}</p>
      ) : null}
      {error !== "" ? (
        <p className="mt-3 font-body-md text-body-md text-error">{error}</p>
      ) : null}

      <div className="mt-4 flex flex-col gap-3">
        {loading ? (
          <p className="font-body-md text-body-md text-tertiary">กำลังโหลด...</p>
        ) : null}

        {!loading && visible.length === 0 ? (
          <p className="rounded-2xl bg-surface-container-lowest p-8 text-center font-body-md text-body-md text-tertiary shadow-sm">
            ไม่มีรายการในคิวนี้
          </p>
        ) : null}

        {!loading &&
          visible.map((payout) => {
            const account = payout.host.payoutAccount;
            const accountReady = account?.status === "VERIFIED" && account.stripeReady;
            const disabled = busy === payout.id;

            return (
              <div
                key={payout.id}
                className="rounded-2xl bg-surface-container-lowest p-4 shadow-sm"
              >
                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                  <div className="min-w-0">
                    <p className="font-headline-sm text-headline-sm font-extrabold text-on-surface">
                      ฿{money(payout.amount)}
                      <span
                        className={`ml-2 rounded-full px-2 py-0.5 align-middle font-label-sm text-[10px] font-bold ${
                          STATUS_TONE[payout.status]
                        }`}
                      >
                        {STATUS_LABEL[payout.status]}
                      </span>
                    </p>
                    <p className="font-label-md text-label-md font-bold text-on-surface">
                      {hostName(payout)}
                    </p>
                    <p className="font-body-sm text-body-sm text-tertiary">
                      {payout.host.user?.email ?? "-"}
                      {payout.host.contactPhone ? ` · ${payout.host.contactPhone}` : ""}
                    </p>
                    <p className="font-body-sm text-body-sm text-tertiary">
                      ขอเมื่อ {dateTime(payout.requestedAt)}
                      {payout.processedAt ? ` · ดำเนินการ ${dateTime(payout.processedAt)}` : ""}
                    </p>
                  </div>

                  {payout.status === "PENDING" ? (
                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => send(payout)}
                        className="h-11 rounded-xl bg-primary px-4 font-label-md text-label-md font-bold text-on-primary shadow-sm disabled:opacity-60"
                      >
                        {disabled ? "กำลังทำ..." : "สั่งจ่าย"}
                      </button>
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => reject(payout)}
                        className="h-11 rounded-xl bg-error-container px-4 font-label-md text-label-md font-bold text-on-error-container disabled:opacity-60"
                      >
                        ปฏิเสธ
                      </button>
                    </div>
                  ) : (
                    <span className="shrink-0 rounded-full bg-surface-container-high px-3 py-1 font-label-sm text-label-sm font-bold text-on-surface-variant">
                      {STATUS_LABEL[payout.status]}
                    </span>
                  )}
                </div>

                <div className="mt-3 grid gap-2 md:grid-cols-2">
                  <div className="rounded-xl bg-surface-container-low p-3">
                    <p className="font-label-sm text-label-sm font-bold text-on-surface">
                      บัญชีรับเงิน
                    </p>
                    {account ? (
                      <>
                        <p className="font-body-sm text-body-sm text-tertiary">
                          {account.bankName || "-"} · {account.accountHolder || "-"}
                        </p>
                        <p className="font-body-sm text-body-sm text-tertiary">
                          เลขบัญชี {account.accountNumberMasked || "-"}
                        </p>
                        <p
                          className={`mt-1 font-label-sm text-label-sm font-bold ${
                            accountReady ? "text-secondary" : "text-error"
                          }`}
                        >
                          {ACCOUNT_STATUS_LABEL[account.status] ?? account.status}
                          {" · "}
                          {account.stripeReady ? "เชื่อม Stripe แล้ว" : "ยังไม่เชื่อม Stripe"}
                        </p>
                      </>
                    ) : (
                      <p className="font-body-sm text-body-sm text-error">
                        ยังไม่มีบัญชีรับเงิน
                      </p>
                    )}
                  </div>

                  <div className="rounded-xl bg-surface-container-low p-3">
                    <p className="font-label-sm text-label-sm font-bold text-on-surface">
                      รายการจองที่รวมในรอบนี้ ({payout.items.length})
                    </p>
                    <div className="mt-1 flex flex-col gap-1">
                      {payout.items.map((item) => (
                        <p
                          key={item.id}
                          className="font-body-sm text-body-sm text-tertiary"
                        >
                          {item.booking?.ref ?? item.bookingId.slice(0, 8)} · ฿
                          {money(item.amount)}
                          {item.booking?.checkOut
                            ? ` · เช็คเอาท์ ${dateTime(item.booking.checkOut)}`
                            : ""}
                        </p>
                      ))}
                      {payout.items.length === 0 ? (
                        <p className="font-body-sm text-body-sm text-tertiary">
                          ไม่มีรายการย่อย
                        </p>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
      </div>
    </main>
  );
}

function hostName(payout: Payout): string {
  return (
    payout.host.displayName ??
    payout.host.user?.name ??
    payout.host.user?.email ??
    "เจ้าของที่พัก"
  );
}

export default function AdminPayoutsPage() {
  return (
    <AdminGate>
      <AdminPayoutsPageInner />
    </AdminGate>
  );
}
