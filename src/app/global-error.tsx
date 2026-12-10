"use client";

export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const digest =
    error !== null &&
    typeof error === "object" &&
    "digest" in error &&
    typeof (error as { digest?: unknown }).digest === "string"
      ? (error as { digest: string }).digest
      : "";

  return (
    <html lang="th">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily:
            "system-ui, -apple-system, 'Segoe UI', Roboto, 'Noto Sans Thai', sans-serif",
          background: "#f8fafc",
          color: "#0f172a",
        }}
      >
        <div style={{ maxWidth: 420, padding: 24, textAlign: "center" }}>
          <h1 style={{ fontSize: 22, fontWeight: 800, margin: "0 0 8px" }}>
            ระบบขัดข้องชั่วคราว
          </h1>
          <p style={{ fontSize: 15, lineHeight: 1.6, color: "#475569", margin: "0 0 20px" }}>
            ขออภัย เราไม่สามารถโหลดหน้าเว็บได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง
          </p>
          {digest !== "" ? (
            <p style={{ fontSize: 12, color: "#64748b", margin: "0 0 16px" }}>
              รหัสอ้างอิง: {digest}
            </p>
          ) : null}
          <button
            type="button"
            onClick={() => retry()}
            style={{
              border: 0,
              borderRadius: 12,
              padding: "12px 20px",
              fontSize: 15,
              fontWeight: 700,
              color: "#fff",
              background: "#0f766e",
              cursor: "pointer",
            }}
          >
            ลองใหม่
          </button>
        </div>
      </body>
    </html>
  );
}
