import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "404 — ไม่พบหน้าเว็บ | WanderGo",
  description: "ไม่พบหน้าที่คุณต้องการ",
  robots: { index: false, follow: false },
};

// ใช้เมื่อ URL ไม่ตรงกับ route ใดเลย (อยู่นอก layout ปกติ จึงต้องมี html/body เอง)
export default function GlobalNotFound() {
  return (
    <html lang="th">
      <body className="bg-surface text-on-surface antialiased">
        <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col items-center justify-center gap-4 px-6 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-container">
            <span className="material-symbols-outlined text-[32px] text-on-primary-container">
              travel_explore
            </span>
          </div>
          <p className="text-[13px] font-bold uppercase tracking-[0.2em] text-tertiary">
            Error 404
          </p>
          <h1 className="text-2xl font-extrabold md:text-3xl">
            ไม่พบหน้าที่คุณต้องการ
          </h1>
          <p className="max-w-md text-[15px] leading-relaxed text-on-surface-variant">
            ลิงก์อาจถูกเปลี่ยนหรือหน้าที่เคยอยู่ถูกนำออกแล้ว
            กลับไปเริ่มค้นหาที่พักหรือกิจกรรมที่ต้องการได้เลย
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            <a
              href="/homepage"
              className="rounded-xl bg-primary px-5 py-3 text-[14px] font-bold text-on-primary shadow-sm"
            >
              กลับหน้าหลัก
            </a>
            <a
              href="/bookingdetails"
              className="rounded-xl bg-surface-container-lowest px-5 py-3 text-[14px] font-bold text-on-surface shadow-sm"
            >
              ค้นหาที่พัก
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
