"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  apiAdminApproveActivity,
  apiAdminCreateActivity,
  apiAdminDeleteActivity,
  apiAdminListActivities,
  apiAdminRejectActivity,
  apiAdminUpdateActivity,
} from "@/app/Api/mainApi";
import { AdminGate } from "@/components/ride/AdminGate";
import { BottomSheet } from "@/components/ride/BottomSheet";
import { EmptyState } from "@/components/ride/EmptyState";

type ActivityStatus = "PENDING" | "PUBLISHED" | "REJECTED" | "DRAFT";

type ActivityItem = {
  id: string;
  title: string;
  rating: number | null;
  reviewCount: number;
  duration: string;
  pricePerPerson: number;
  oldPrice: number | null;
  perks: string[] | null;
  imageUrl: string | null;
  status: ActivityStatus | string;
  rejectedReason: string | null;
  createdBy: string;
  createdAt: string;
};

type FormState = {
  title: string;
  duration: string;
  pricePerPerson: string;
  oldPrice: string;
  rating: string;
  perks: string;
  imageUrl: string;
};

const EMPTY_FORM: FormState = {
  title: "",
  duration: "",
  pricePerPerson: "",
  oldPrice: "",
  rating: "",
  perks: "",
  imageUrl: "",
};

const TABS: { key: "ALL" | ActivityStatus; label: string }[] = [
  { key: "PENDING", label: "รออนุมัติ" },
  { key: "PUBLISHED", label: "เผยแพร่" },
  { key: "REJECTED", label: "ตีกลับ" },
  { key: "DRAFT", label: "ฉบับร่าง" },
  { key: "ALL", label: "ทั้งหมด" },
];

const STATUS_TEXT: Record<string, string> = {
  PENDING: "รออนุมัติ",
  PUBLISHED: "เผยแพร่",
  REJECTED: "ตีกลับ",
  DRAFT: "ฉบับร่าง",
};

const STATUS_STYLE: Record<string, string> = {
  PENDING: "bg-secondary-fixed text-on-secondary-fixed",
  PUBLISHED: "bg-secondary-container text-on-secondary",
  REJECTED: "bg-error-container text-on-error-container",
  DRAFT: "bg-surface-container-high text-on-surface",
};

const CURRENCY = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

function messageOf(error: unknown, fallback: string): string {
  const message = (error as { response?: { data?: { message?: string } } })?.response?.data
    ?.message;
  return typeof message === "string" && message !== "" ? message : fallback;
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function AdminActivitiesPageInner() {
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"ALL" | ActivityStatus>("PENDING");
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  // ฟอร์มสร้าง/แก้ไข
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [formStatus, setFormStatus] = useState<"PUBLISHED" | "DRAFT">("PUBLISHED");
  const [formError, setFormError] = useState("");

  // กล่องตีกลับ / ลบ
  const [rejectTarget, setRejectTarget] = useState<ActivityItem | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<ActivityItem | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await apiAdminListActivities();
      const data = ((res.data ?? {}) as { data?: ActivityItem[] }).data ?? [];
      setActivities(data);
    } catch (err) {
      setError(messageOf(err, "โหลดรายการกิจกรรมไม่สำเร็จ"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { ALL: activities.length };
    for (const item of activities) {
      map[item.status] = (map[item.status] ?? 0) + 1;
    }
    return map;
  }, [activities]);

  const visible = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return activities.filter((item) => {
      if (tab !== "ALL" && item.status !== tab) return false;
      if (keyword !== "" && !item.title.toLowerCase().includes(keyword)) return false;
      return true;
    });
  }, [activities, tab, query]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormStatus("PUBLISHED");
    setFormError("");
    setEditorOpen(true);
  };

  const openEdit = (item: ActivityItem) => {
    setEditingId(item.id);
    setForm({
      title: item.title,
      duration: item.duration,
      pricePerPerson: String(item.pricePerPerson),
      oldPrice: item.oldPrice === null ? "" : String(item.oldPrice),
      rating: item.rating === null ? "" : String(item.rating),
      perks: (item.perks ?? []).join(", "),
      imageUrl: item.imageUrl ?? "",
    });
    setFormStatus(item.status === "DRAFT" ? "DRAFT" : "PUBLISHED");
    setFormError("");
    setEditorOpen(true);
  };

  const submitEditor = async () => {
    setFormError("");

    const title = form.title.trim();
    const duration = form.duration.trim();
    const pricePerPerson = Number(form.pricePerPerson);
    const oldPrice = form.oldPrice.trim() === "" ? null : Number(form.oldPrice);
    const rating = form.rating.trim() === "" ? null : Number(form.rating);

    if (title.length < 2) return setFormError("กรุณาระบุชื่อกิจกรรมอย่างน้อย 2 ตัวอักษร");
    if (duration.length < 2) return setFormError("กรุณาระบุระยะเวลา");
    if (!Number.isInteger(pricePerPerson) || pricePerPerson < 1) {
      return setFormError("ราคาต่อคนต้องเป็นจำนวนเต็มและมากกว่า 0");
    }
    if (oldPrice !== null && (!Number.isInteger(oldPrice) || oldPrice < pricePerPerson)) {
      return setFormError("ราคาเดิมต้องมากกว่าหรือเท่ากับราคาปัจจุบัน");
    }
    if (rating !== null && (Number.isNaN(rating) || rating < 0 || rating > 5)) {
      return setFormError("คะแนนต้องอยู่ระหว่าง 0-5");
    }

    const payload = {
      title,
      duration,
      pricePerPerson,
      oldPrice,
      rating,
      perks: form.perks
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
      imageUrl: form.imageUrl.trim() === "" ? null : form.imageUrl.trim(),
    };

    setBusy(true);
    try {
      if (editingId === null) {
        await apiAdminCreateActivity({ ...payload, status: formStatus });
        setNotice("สร้างกิจกรรมแล้ว");
      } else {
        const current = activities.find((item) => item.id === editingId);
        const statusEditable =
          current?.status === "DRAFT" || current?.status === "PUBLISHED";
        await apiAdminUpdateActivity(editingId, {
          ...payload,
          ...(statusEditable ? { status: formStatus } : {}),
        });
        setNotice("บันทึกการแก้ไขแล้ว");
      }
      setEditorOpen(false);
      await load();
    } catch (err) {
      setFormError(messageOf(err, "บันทึกกิจกรรมไม่สำเร็จ"));
    } finally {
      setBusy(false);
    }
  };

  const approve = async (item: ActivityItem) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await apiAdminApproveActivity(item.id);
      setNotice(`อนุมัติ “${item.title}” แล้ว`);
      await load();
    } catch (err) {
      setError(messageOf(err, "อนุมัติกิจกรรมไม่สำเร็จ"));
    } finally {
      setBusy(false);
    }
  };

  const reject = async () => {
    if (rejectTarget === null) return;
    if (rejectReason.trim() === "") {
      setFormError("กรุณาระบุเหตุผลที่ตีกลับ");
      return;
    }

    setBusy(true);
    setFormError("");
    try {
      await apiAdminRejectActivity(rejectTarget.id, rejectReason.trim());
      setNotice(`ตีกลับ “${rejectTarget.title}” แล้ว`);
      setRejectTarget(null);
      setRejectReason("");
      await load();
    } catch (err) {
      setFormError(messageOf(err, "ตีกลับกิจกรรมไม่สำเร็จ"));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (deleteTarget === null) return;
    setBusy(true);
    setError("");
    try {
      await apiAdminDeleteActivity(deleteTarget.id);
      setNotice(`ลบ “${deleteTarget.title}” แล้ว`);
      setDeleteTarget(null);
      await load();
    } catch (err) {
      setError(messageOf(err, "ลบกิจกรรมไม่สำเร็จ"));
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  };

  const canChooseStatus =
    editingId === null ||
    activities.find((item) => item.id === editingId)?.status === "DRAFT" ||
    activities.find((item) => item.id === editingId)?.status === "PUBLISHED";

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-headline-md text-headline-md font-bold text-on-surface">
            จัดการกิจกรรม
          </h1>
          <p className="font-body-sm text-body-sm text-tertiary">
            ตรวจ/อนุมัติกิจกรรมจากโฮสต์ และดูแลกิจกรรมที่แอดมินสร้างเอง
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 font-label-md text-label-md font-bold text-on-primary shadow-sm"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          สร้างกิจกรรม
        </button>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-1.5 rounded-xl bg-surface-container-lowest px-3 py-2 shadow-sm">
          <span className="material-symbols-outlined text-[18px] text-tertiary">search</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="ค้นหาชื่อกิจกรรม"
            aria-label="ค้นหาชื่อกิจกรรม"
            className="min-w-0 flex-1 bg-transparent font-body-sm text-body-sm text-on-surface outline-none placeholder:text-outline"
          />
        </div>
        <span className="rounded-full bg-surface-container px-3 py-1 font-label-sm text-label-sm text-tertiary">
          {visible.length} รายการ
        </span>
      </div>

      <div className="mt-3 flex w-full items-center gap-1 overflow-x-auto pb-2">
        {TABS.map((item) => {
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`whitespace-nowrap rounded-full px-4 py-2 font-label-md text-label-md shadow-sm transition-all ${
                active
                  ? "bg-primary-container text-on-primary"
                  : "bg-surface-container-lowest text-on-surface hover:bg-surface-container-high"
              }`}
            >
              {item.label}
              <span className={`ml-1.5 ${active ? "text-on-primary/80" : "text-tertiary"}`}>
                {counts[item.key] ?? 0}
              </span>
            </button>
          );
        })}
      </div>

      {notice !== "" ? (
        <p className="mt-3 rounded-xl bg-secondary-container/50 px-4 py-2 font-body-md text-body-md text-on-secondary">
          {notice}
        </p>
      ) : null}
      {error !== "" ? (
        <p className="mt-3 rounded-xl bg-error-container/50 px-4 py-2 font-body-md text-body-md text-on-error-container">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p className="mt-6 font-body-md text-body-md text-tertiary">กำลังโหลด...</p>
      ) : null}

      {!loading && visible.length === 0 && error === "" ? (
        <div className="mt-4">
          <EmptyState
            icon="event_busy"
            title={query.trim() === "" ? "ไม่มีกิจกรรมในสถานะนี้" : "ไม่พบกิจกรรมที่ค้นหา"}
            description={
              query.trim() === "" ? "ลองเปลี่ยนแท็บ หรือสร้างกิจกรรมใหม่" : "ลองแก้คำค้นหา"
            }
          />
        </div>
      ) : null}

      <div className="mt-4 flex flex-col gap-3">
        {visible.map((item) => {
          const status = String(item.status);
          const perks = item.perks ?? [];
          return (
            <div key={item.id} className="rounded-2xl bg-surface-container-lowest p-4 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt=""
                      className="h-14 w-14 shrink-0 rounded-xl object-cover"
                    />
                  ) : (
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-surface-container-low">
                      <span className="material-symbols-outlined text-[22px] text-outline">
                        local_activity
                      </span>
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-headline-sm text-headline-sm font-bold text-on-surface">
                      {item.title}
                    </p>
                    <p className="font-body-sm text-body-sm text-tertiary">
                      {item.duration} · ฿{CURRENCY.format(item.pricePerPerson)}/คน
                      {item.oldPrice ? (
                        <span className="ml-1.5 line-through">
                          ฿{CURRENCY.format(item.oldPrice)}
                        </span>
                      ) : null}
                      {item.rating !== null ? ` · ⭐ ${item.rating}` : ""}
                    </p>
                    <p className="mt-0.5 font-label-sm text-label-sm text-outline">
                      {item.createdBy === "HOST" ? "ส่งโดยโฮสต์" : "สร้างโดยแอดมิน"} ·{" "}
                      {formatDate(item.createdAt)}
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 font-label-sm text-label-sm font-bold ${
                    STATUS_STYLE[status] ?? "bg-surface-container text-on-surface"
                  }`}
                >
                  {STATUS_TEXT[status] ?? status}
                </span>
              </div>

              {perks.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-1">
                  {perks.map((perk, index) => (
                    <span
                      key={`${perk}-${index}`}
                      className="rounded-full bg-surface-container px-2 py-0.5 font-label-sm text-label-sm text-on-surface-variant"
                    >
                      {perk}
                    </span>
                  ))}
                </div>
              ) : null}

              {item.rejectedReason ? (
                <p className="mt-2 rounded-xl bg-error-container/40 px-3 py-2 font-body-sm text-body-sm text-on-error-container">
                  เหตุผลที่ตีกลับ: {item.rejectedReason}
                </p>
              ) : null}

              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-outline-variant/40 pt-3">
                {status !== "PUBLISHED" ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void approve(item)}
                    className="h-9 rounded-xl bg-primary px-3 font-label-md text-label-md font-bold text-on-primary disabled:opacity-50"
                  >
                    {status === "REJECTED" ? "อนุมัติอีกครั้ง" : "อนุมัติ"}
                  </button>
                ) : null}
                {status !== "REJECTED" ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setRejectTarget(item);
                      setRejectReason("");
                      setFormError("");
                    }}
                    className="h-9 rounded-xl bg-error-container px-3 font-label-md text-label-md font-bold text-on-error-container disabled:opacity-50"
                  >
                    ตีกลับ
                  </button>
                ) : null}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => openEdit(item)}
                  className="h-9 rounded-xl bg-surface-container px-3 font-label-md text-label-md font-semibold text-on-surface disabled:opacity-50"
                >
                  แก้ไข
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setDeleteTarget(item)}
                  className="ml-auto h-9 rounded-xl px-3 font-label-md text-label-md font-semibold text-error disabled:opacity-50"
                >
                  ลบ
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* สร้าง / แก้ไขกิจกรรม */}
      <BottomSheet
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editingId === null ? "สร้างกิจกรรม" : "แก้ไขกิจกรรม"}
        subtitle="ช่องที่มี * จำเป็นต้องกรอก"
        footer={
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              className="h-11 flex-1 rounded-xl bg-surface-container font-label-md text-label-md font-bold text-on-surface"
            >
              ยกเลิก
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void submitEditor()}
              className="h-11 flex-1 rounded-xl bg-primary font-label-md text-label-md font-bold text-on-primary disabled:opacity-50"
            >
              {busy ? "กำลังบันทึก..." : "บันทึก"}
            </button>
          </div>
        }
      >
        <div className="flex flex-col gap-3 pb-2">
          <label className="flex flex-col gap-1">
            <span className="font-label-sm text-label-sm text-tertiary">ชื่อกิจกรรม *</span>
            <input
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              className="h-11 rounded-xl bg-surface-container px-3 font-body-md text-body-md text-on-surface outline-none"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label-sm text-label-sm text-tertiary">ระยะเวลา *</span>
            <input
              value={form.duration}
              onChange={(event) => setForm({ ...form, duration: event.target.value })}
              placeholder="เช่น 2 ชั่วโมง / ครึ่งวัน"
              className="h-11 rounded-xl bg-surface-container px-3 font-body-md text-body-md text-on-surface outline-none placeholder:text-outline"
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1">
              <span className="font-label-sm text-label-sm text-tertiary">ราคาต่อคน (฿) *</span>
              <input
                type="number"
                min={1}
                value={form.pricePerPerson}
                onChange={(event) =>
                  setForm({ ...form, pricePerPerson: event.target.value })
                }
                className="h-11 rounded-xl bg-surface-container px-3 font-body-md text-body-md text-on-surface outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label-sm text-label-sm text-tertiary">ราคาเดิม (฿)</span>
              <input
                type="number"
                min={0}
                value={form.oldPrice}
                onChange={(event) => setForm({ ...form, oldPrice: event.target.value })}
                className="h-11 rounded-xl bg-surface-container px-3 font-body-md text-body-md text-on-surface outline-none"
              />
            </label>
          </div>
          <label className="flex flex-col gap-1">
            <span className="font-label-sm text-label-sm text-tertiary">คะแนน (0-5)</span>
            <input
              type="number"
              min={0}
              max={5}
              step={0.1}
              value={form.rating}
              onChange={(event) => setForm({ ...form, rating: event.target.value })}
              className="h-11 rounded-xl bg-surface-container px-3 font-body-md text-body-md text-on-surface outline-none"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label-sm text-label-sm text-tertiary">
              สิทธิประโยชน์ (คั่นด้วยเครื่องหมายจุลภาค)
            </span>
            <input
              value={form.perks}
              onChange={(event) => setForm({ ...form, perks: event.target.value })}
              placeholder="ไกด์, อุปกรณ์, อาหารกลางวัน"
              className="h-11 rounded-xl bg-surface-container px-3 font-body-md text-body-md text-on-surface outline-none placeholder:text-outline"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label-sm text-label-sm text-tertiary">รูปภาพ (URL)</span>
            <input
              value={form.imageUrl}
              onChange={(event) => setForm({ ...form, imageUrl: event.target.value })}
              placeholder="https://..."
              className="h-11 rounded-xl bg-surface-container px-3 font-body-md text-body-md text-on-surface outline-none placeholder:text-outline"
            />
          </label>
          {canChooseStatus ? (
            <label className="flex flex-col gap-1">
              <span className="font-label-sm text-label-sm text-tertiary">สถานะ</span>
              <select
                value={formStatus}
                onChange={(event) =>
                  setFormStatus(event.target.value === "DRAFT" ? "DRAFT" : "PUBLISHED")
                }
                className="h-11 rounded-xl bg-surface-container px-3 font-body-md text-body-md text-on-surface outline-none"
              >
                <option value="PUBLISHED">เผยแพร่ทันที</option>
                <option value="DRAFT">บันทึกเป็นฉบับร่าง</option>
              </select>
            </label>
          ) : null}

          {formError !== "" ? (
            <p className="rounded-xl bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-on-error-container">
              {formError}
            </p>
          ) : null}
        </div>
      </BottomSheet>

      {/* ตีกลับ */}
      <BottomSheet
        open={rejectTarget !== null}
        onClose={() => setRejectTarget(null)}
        title="ตีกลับกิจกรรม"
        subtitle={rejectTarget?.title}
        footer={
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setRejectTarget(null)}
              className="h-11 flex-1 rounded-xl bg-surface-container font-label-md text-label-md font-bold text-on-surface"
            >
              ยกเลิก
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void reject()}
              className="h-11 flex-1 rounded-xl bg-error-container font-label-md text-label-md font-bold text-on-error-container disabled:opacity-50"
            >
              {busy ? "กำลังบันทึก..." : "ยืนยันตีกลับ"}
            </button>
          </div>
        }
      >
        <div className="flex flex-col gap-2 pb-2">
          <label className="font-label-sm text-label-sm text-tertiary">
            เหตุผล / สิ่งที่ต้องแก้ไข *
          </label>
          <textarea
            value={rejectReason}
            onChange={(event) => setRejectReason(event.target.value)}
            rows={4}
            className="rounded-xl bg-surface-container px-3 py-2 font-body-md text-body-md text-on-surface outline-none"
          />
          {formError !== "" ? (
            <p className="rounded-xl bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-on-error-container">
              {formError}
            </p>
          ) : null}
        </div>
      </BottomSheet>

      {/* ลบ */}
      <BottomSheet
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        title="ลบกิจกรรม"
        subtitle={deleteTarget?.title}
        footer={
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="h-11 flex-1 rounded-xl bg-surface-container font-label-md text-label-md font-bold text-on-surface"
            >
              ยกเลิก
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void remove()}
              className="h-11 flex-1 rounded-xl bg-error font-label-md text-label-md font-bold text-on-error disabled:opacity-50"
            >
              {busy ? "กำลังลบ..." : "ยืนยันลบ"}
            </button>
          </div>
        }
      >
        <p className="pb-2 font-body-md text-body-md text-tertiary">
          ลบแล้วกู้คืนไม่ได้ และกิจกรรมจะหายจากหน้าเว็บทันที
        </p>
      </BottomSheet>
    </div>
  );
}

export default function AdminActivitiesPage() {
  return (
    <AdminGate>
      <AdminActivitiesPageInner />
    </AdminGate>
  );
}
