"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "@/app/stores/auth.stores";

/** ต้องเป็น ADMIN เท่านั้น (ใช้กับ ops console ของ ride) */
export function AdminGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const user = useAuthStore((state) => state.user);
  const ready = useAuthStore((state) => state.ready);

  useEffect(() => {
    if (!ready) {
      void useAuthStore.getState().init();
    }
  }, [ready]);

  useEffect(() => {
    if (!ready) {
      return;
    }
    // ต้องเติม locale ให้ path ไม่งั้น proxy จะ redirect แล้ว client navigation ล้มเงียบ ๆ
    const locale = pathname?.split("/")[1] || "th";
    if (user === null) {
      const next = pathname || `/${locale}/admin/rides`;
      router.replace(`/${locale}/login?next=${encodeURIComponent(next)}`);
      return;
    }
    if (user.role !== "ADMIN") {
      router.replace(`/${locale}/ride`);
    }
  }, [ready, user, router, pathname]);

  if (!ready || user === null || user.role !== "ADMIN") {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <span className="material-symbols-outlined animate-spin text-[28px] text-primary">progress_activity</span>
      </div>
    );
  }

  return <>{children}</>;
}

export default AdminGate;
