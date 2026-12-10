// ข้อมูลนิติบุคคลสำหรับหน้า legal — เติมค่าจริงก่อนเปิดให้บริการ
// ค่าที่อยู่ในวงเล็บเหลี่ยมจะแสดงบนหน้าเว็บตรง ๆ เพื่อเตือนว่าまだไม่ครบ

export const LEGAL_ENTITY = {
  siteName: "WanderGo",
  companyName: "[ชื่อนิติบุคคล]",
  registrationNumber: "[เลขทะเบียนนิติบุคคล]",
  address: "[ที่อยู่จดทะเบียน]",
  contactEmail: "[อีเมลติดต่อ]",
  phone: "[เบอร์โทรติดต่อ]",
  domain: "[โดเมนของเว็บไซต์]",
  updatedAt: "10 ธันวาคม 2026",
  governingLaw: "ราชอาณาจักรไทย",
} as const;

export const LEGAL_PLACEHOLDER_HINT =
  "ข้อความในวงเล็บเหลี่ยมคือข้อมูลที่ต้องเติมก่อนเปิดให้บริการจริง";

export function isLegalInfoComplete(): boolean {
  return Object.values(LEGAL_ENTITY).every(
    (value) => typeof value !== "string" || !value.includes("["),
  );
}
