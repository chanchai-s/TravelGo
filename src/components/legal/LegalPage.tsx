import Link from "next/link";
import {
  LEGAL_ENTITY,
  LEGAL_PLACEHOLDER_HINT,
  isLegalInfoComplete,
} from "@/data/legal";

export type LegalSection = {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
};

export function LegalPage({
  title,
  intro,
  sections,
}: {
  title: string;
  intro: string;
  sections: LegalSection[];
}) {
  const complete = isLegalInfoComplete();

  return (
    <main className="mx-auto w-full max-w-3xl px-margin py-6 md:py-10">
      <nav className="mb-4 flex items-center gap-1 font-body-sm text-body-sm text-on-surface-variant">
        <Link href="/homepage" className="hover:text-primary">
          หน้าหลัก
        </Link>
        <span className="material-symbols-outlined text-[16px]">
          chevron_right
        </span>
        <span className="text-on-surface">{title}</span>
      </nav>

      <h1 className="font-headline-lg text-headline-lg font-extrabold tracking-tight text-on-surface">
        {title}
      </h1>
      <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">
        ปรับปรุงล่าสุด: {LEGAL_ENTITY.updatedAt}
      </p>

      {complete ? null : (
        <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-3">
          <p className="font-body-sm text-body-sm text-amber-900">
            ฉบับร่าง: {LEGAL_PLACEHOLDER_HINT}
          </p>
        </div>
      )}

      <p className="mt-4 font-body-md text-body-md leading-relaxed text-on-surface-variant">
        {intro}
      </p>

      <div className="mt-6 space-y-6">
        {sections.map((section) => (
          <section key={section.heading} className="space-y-2">
            <h2 className="font-headline-sm text-headline-sm font-bold text-on-surface">
              {section.heading}
            </h2>
            {section.paragraphs?.map((paragraph) => (
              <p
                key={paragraph}
                className="font-body-md text-body-md leading-relaxed text-on-surface-variant"
              >
                {paragraph}
              </p>
            ))}
            {section.bullets !== undefined && section.bullets.length > 0 ? (
              <ul className="list-disc space-y-1 pl-5 font-body-md text-body-md leading-relaxed text-on-surface-variant">
                {section.bullets.map((bullet) => (
                  <li key={bullet}>{bullet}</li>
                ))}
              </ul>
            ) : null}
          </section>
        ))}
      </div>

      <section className="mt-8 rounded-2xl bg-surface-container-lowest p-4 shadow-sm">
        <h2 className="font-label-lg text-label-lg font-bold text-on-surface">
          ติดต่อเรา
        </h2>
        <p className="mt-1 font-body-sm text-body-sm leading-relaxed text-on-surface-variant">
          {LEGAL_ENTITY.companyName} · เลขทะเบียน{" "}
          {LEGAL_ENTITY.registrationNumber}
          <br />
          {LEGAL_ENTITY.address}
          <br />
          อีเมล: {LEGAL_ENTITY.contactEmail} · โทร: {LEGAL_ENTITY.phone}
        </p>
      </section>

      <div className="mt-6 flex flex-wrap gap-2">
        <Link
          href="/terms"
          className="rounded-xl bg-surface-container-low px-4 py-2 font-label-md text-label-md font-semibold text-on-surface"
        >
          ข้อกำหนดการใช้บริการ
        </Link>
        <Link
          href="/privacy"
          className="rounded-xl bg-surface-container-low px-4 py-2 font-label-md text-label-md font-semibold text-on-surface"
        >
          นโยบายความเป็นส่วนตัว
        </Link>
        <Link
          href="/cookie"
          className="rounded-xl bg-surface-container-low px-4 py-2 font-label-md text-label-md font-semibold text-on-surface"
        >
          นโยบายคุกกี้
        </Link>
      </div>
    </main>
  );
}
