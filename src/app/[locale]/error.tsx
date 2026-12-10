"use client";

import { useEffect } from "react";

export default function LocaleError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error("[app-error]", error);
  }, [error]);

  const digest =
    error !== null &&
    typeof error === "object" &&
    "digest" in error &&
    typeof (error as { digest?: unknown }).digest === "string"
      ? (error as { digest: string }).digest
      : "";

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col items-center gap-4 px-margin py-16 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-error-container">
        <span className="material-symbols-outlined text-[32px] text-on-error-container">
          report
        </span>
      </div>
      <h1 className="font-headline-sm text-headline-sm font-bold text-on-surface">
        เกิดข้อผิดพลาดบางอย่าง
      </h1>
      <p className="max-w-md font-body-md text-body-md text-on-surface-variant">
        ขออภัย ระบบไม่สามารถแสดงหน้านี้ได้ในขณะนี้
        กรุณาลองใหม่อีกครั้ง หากยังพบปัญหาโปรดติดต่อฝ่ายบริการลูกค้า
      </p>
      {digest !== "" ? (
        <p className="rounded-lg bg-surface-container-low px-3 py-1 font-body-sm text-body-sm text-tertiary">
          รหัสอ้างอิง: {digest}
        </p>
      ) : null}
      <button
        type="button"
        onClick={() => retry()}
        className="rounded-xl bg-primary px-5 py-3 font-label-md text-label-md font-bold text-on-primary shadow-sm"
      >
        ลองใหม่
      </button>
    </main>
  );
}
