import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col items-center gap-4 px-margin py-16 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-container">
        <span className="material-symbols-outlined text-[32px] text-on-primary-container">
          travel_explore
        </span>
      </div>
      <p className="font-headline-lg text-headline-lg font-extrabold text-on-surface">
        404
      </p>
      <h1 className="font-headline-sm text-headline-sm font-bold text-on-surface">
        ไม่พบหน้าที่คุณต้องการ
      </h1>
      <p className="max-w-md font-body-md text-body-md text-on-surface-variant">
        ลิงก์อาจถูกเปลี่ยนหรือหน้าที่เคยอยู่ถูกนำออกแล้ว
        กลับไปเริ่มค้นหาที่พักหรือกิจกรรมที่ต้องการได้เลย
      </p>
      <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
        <Link
          href="/homepage"
          className="rounded-xl bg-primary px-5 py-3 font-label-md text-label-md font-bold text-on-primary shadow-sm"
        >
          กลับหน้าหลัก
        </Link>
        <Link
          href="/bookingdetails"
          className="rounded-xl bg-surface-container-lowest px-5 py-3 font-label-md text-label-md font-bold text-on-surface shadow-sm"
        >
          ค้นหาที่พัก
        </Link>
      </div>
    </main>
  );
}
