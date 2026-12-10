import Link from "next/link";

/**
 * แบนเนอร์สำหรับฟีเจอร์ที่ยังไม่เปิดให้บริการจริง
 * ใช้กับหน้าที่ข้อมูลยังเป็น mock เพื่อไม่ให้ผู้ใช้เข้าใจผิดว่าจอง/ซื้อได้
 */
export function ComingSoonNotice({ feature }: { feature: string }) {
  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-2">
        <span className="material-symbols-outlined text-[22px] text-amber-700">
          info
        </span>
        <div>
          <p className="font-label-lg text-label-lg font-bold text-amber-900">
            {feature} ยังไม่เปิดให้บริการ
          </p>
          <p className="font-body-sm text-body-sm text-amber-800">
            หน้านี้เป็นตัวอย่างเพื่อพัฒนา ยังไม่สามารถจองหรือชำระเงินได้จริง
          </p>
        </div>
      </div>
      <Link
        href="/homepage"
        className="shrink-0 rounded-xl bg-amber-900 px-4 py-2 text-center font-label-md text-label-md font-bold text-white"
      >
        กลับหน้าหลัก
      </Link>
    </div>
  );
}
