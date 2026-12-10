"use client";

import Link from "next/link";

type ServiceItem = {
  id: string;
  label: string;
  icon: string;
  href: string;
};

// เฉพาะบริการที่มีหน้าใช้งานจริงในแอป (ปุ่มที่กดแล้วไม่ไปไหนถูกเอาออก)
const services: ServiceItem[] = [
  { id: "hotel", label: "Hotel", icon: "hotel", href: "/bookingdetails" },
  { id: "flight", label: "Flight", icon: "flight", href: "/flight" },
  { id: "tour", label: "Tour", icon: "explore", href: "/activities" },
  { id: "car", label: "Car", icon: "directions_car", href: "/rentcars" },
  { id: "plan", label: "Plan", icon: "map", href: "/plan" },
  { id: "voucher", label: "Vouchers", icon: "loyalty", href: "/promotions" },
];

export function ServiceRail() {
  return (
    <div className="rounded-[28px] border border-slate-200 bg-white p-3 shadow-[0_8px_20px_rgba(15,23,42,0.05)]">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">
          Travel Services
        </p>
        <span className="text-[11px] font-medium text-slate-400">
          {services.length} services
        </span>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
        {services.map((service) => (
          <Link
            key={service.id}
            href={service.href}
            className="group min-w-[92px] rounded-2xl border border-slate-200 bg-slate-50 px-2.5 py-3 text-slate-700 transition-all duration-200 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
          >
            <div className="flex flex-col items-center gap-2">
              <span className="material-symbols-outlined text-[24px] text-blue-600">
                {service.icon}
              </span>
              <span className="text-[12px] font-semibold leading-none">
                {service.label}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
