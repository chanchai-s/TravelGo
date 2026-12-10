import Link from "next/link";
import { LEGAL_ENTITY } from "@/data/legal";

const SERVICE_LINKS = [
  { href: "/bookingdetails", label: "ค้นหาที่พัก" },
  { href: "/activities", label: "กิจกรรม" },
  { href: "/rentcars", label: "รถเช่า" },
  { href: "/ride", label: "เรียกรถ" },
  { href: "/promotions", label: "คูปอง" },
];

const LEGAL_LINKS = [
  { href: "/terms", label: "ข้อกำหนดการใช้บริการ" },
  { href: "/privacy", label: "นโยบายความเป็นส่วนตัว" },
  { href: "/cookie", label: "นโยบายคุกกี้" },
];

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-8 border-t border-outline-variant/60 bg-surface-container-lowest pb-24 md:pb-0">
      <div className="mx-auto w-full max-w-6xl px-margin py-8">
        <div className="grid gap-6 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <p className="font-headline-sm text-headline-sm font-bold text-on-surface">
              {LEGAL_ENTITY.siteName}
            </p>
            <p className="mt-1 max-w-sm font-body-sm text-body-sm leading-relaxed text-on-surface-variant">
              จองที่พัก กิจกรรม และรถเช่า พร้อมเรียกโดยสารในแอปเดียว
            </p>
            <p className="mt-3 font-body-sm text-body-sm text-on-surface-variant">
              ต้องการความช่วยเหลือ?{" "}
              <span className="font-semibold text-on-surface">
                {LEGAL_ENTITY.contactEmail}
              </span>
            </p>
          </div>

          <nav aria-label="บริการ">
            <p className="font-label-md text-label-md font-bold uppercase tracking-wider text-tertiary">
              บริการ
            </p>
            <ul className="mt-2 space-y-1.5">
              {SERVICE_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="font-body-sm text-body-sm text-on-surface-variant transition-colors hover:text-primary"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="ข้อกำหนดและนโยบาย">
            <p className="font-label-md text-label-md font-bold uppercase tracking-wider text-tertiary">
              ข้อกำหนดและนโยบาย
            </p>
            <ul className="mt-2 space-y-1.5">
              {LEGAL_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="font-body-sm text-body-sm text-on-surface-variant transition-colors hover:text-primary"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-6 flex flex-col gap-1 border-t border-outline-variant/60 pt-4 md:flex-row md:items-center md:justify-between">
          <p className="font-body-sm text-[12px] text-on-surface-variant">
            © {year} {LEGAL_ENTITY.companyName} สงวนลิขสิทธิ์
          </p>
          <p className="font-body-sm text-[12px] text-on-surface-variant">
            เลขทะเบียน {LEGAL_ENTITY.registrationNumber} ·{" "}
            {LEGAL_ENTITY.address}
          </p>
        </div>
      </div>
    </footer>
  );
}
