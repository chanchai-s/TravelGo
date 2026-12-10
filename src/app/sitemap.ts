import type { MetadataRoute } from "next";

// ให้ sitemap อัปเดตทุกชั่วโมงเมื่อมีที่พักใหม่ (ไม่ต้อง redeploy)
export const revalidate = 3600;

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000";
const LOCALES = ["th", "en"] as const;

type Entry = {
  path: string;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  priority: number;
};

const STATIC_PAGES: Entry[] = [
  { path: "/homepage", changeFrequency: "daily", priority: 1 },
  { path: "/bookingdetails", changeFrequency: "daily", priority: 0.9 },
  { path: "/resort", changeFrequency: "weekly", priority: 0.8 },
  { path: "/activities", changeFrequency: "weekly", priority: 0.8 },
  { path: "/rentcars", changeFrequency: "weekly", priority: 0.8 },
  { path: "/promotions", changeFrequency: "daily", priority: 0.7 },
  { path: "/terms", changeFrequency: "yearly", priority: 0.3 },
  { path: "/privacy", changeFrequency: "yearly", priority: 0.3 },
  { path: "/cookie", changeFrequency: "yearly", priority: 0.3 },
];

type StaySummary = { id?: string };

type StaySearchResponse = { items?: StaySummary[] };

// ที่พักที่เผยแพร่จริง (ถ้า API ไม่ตอบ ใช้เฉพาะหน้าคงที่)
async function fetchStayIds(): Promise<string[]> {
  try {
    const res = await fetch(`${API_BASE}/stays/search?size=50&sort=rating`, {
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) {
      return [];
    }
    const json = (await res.json()) as StaySearchResponse;
    const items = json.items ?? [];
    return items
      .map((item) => item.id)
      .filter((id): id is string => typeof id === "string" && id !== "");
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const stayIds = await fetchStayIds();

  const entries: MetadataRoute.Sitemap = [];

  for (const locale of LOCALES) {
    for (const page of STATIC_PAGES) {
      entries.push({
        url: `${SITE_URL}/${locale}${page.path}`,
        lastModified: now,
        changeFrequency: page.changeFrequency,
        priority: page.priority,
      });
    }

    for (const id of stayIds) {
      entries.push({
        url: `${SITE_URL}/${locale}/showcase/${id}`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.7,
      });
      entries.push({
        url: `${SITE_URL}/${locale}/bookingdetails/${id}?source=wandergo`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }
  }

  return entries;
}
