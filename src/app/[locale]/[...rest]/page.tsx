import { notFound } from "next/navigation";

// ดักทุก path ที่ไม่ตรงกับหน้าใดเลย เพื่อให้แสดงหน้า 404 ในเลย์เอาต์ของแอป (มีเมนูครบ)
export default function CatchAllNotFound() {
  notFound();
}
