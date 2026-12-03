import type { SocialProvider } from "@/app/Api/mainApi";

/**
 * ปลายทาง callback ของผู้ให้บริการภายนอก — ใช้ URL เดียวร่วมทุกภาษา
 * ผู้ให้บริการ OAuth ตรวจ redirect URI แบบตรงตัว (ไม่มี wildcard) ถ้าฝัง locale
 * จะต้องลงทะเบียนใหม่ทุกครั้งที่เพิ่มภาษา จึงใช้ path กลางแล้วให้ proxy เติม locale
 */
export function socialCallbackUrl(provider: SocialProvider): string {
  return `${window.location.origin}/auth/callback/${provider.toLowerCase()}`;
}

/** locale ของหน้าปัจจุบัน (ค่าเริ่มต้น th ตาม proxy) */
export function currentLocale(): "en" | "th" {
  const segment = window.location.pathname.split("/")[1];
  return segment === "en" ? "en" : "th";
}
