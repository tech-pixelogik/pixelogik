import Button from "@/components/ui/Button";
import ProjectInquiry from "@/components/shared/ProjectInquiry";
import JsonLd from "@/components/shared/JsonLd";
import { LegalHero, Reveal } from "@/components/legal/LegalParts";
import { breadcrumbJsonLd } from "@/lib/seo/structuredData";
import { getGlobalCallToAction } from "@/lib/cms/callToAction";
import { DEFAULT_GLOBAL_CTA } from "@/types/callToAction";

import { p, ul, type LegalBlock, type LegalSection } from "@/types/legal";

export { p, ul };
export type { LegalBlock, LegalSection };

interface LegalLayoutProps {
  titlePrefix: string;
  title: string;
  subtitle: string;
  updated: string;
  path: string;
  breadcrumbName: string;
  tocLabel: string;
  sections: LegalSection[];
}

/** Shared layout for Privacy and Terms: site hero, contents card, numbered sections, closing CTA. */
export default async function LegalLayout({
  titlePrefix,
  title,
  subtitle,
  updated,
  path,
  breadcrumbName,
  tocLabel,
  sections,
}: LegalLayoutProps) {
  let cta = DEFAULT_GLOBAL_CTA;
  try {
    cta = { ...DEFAULT_GLOBAL_CTA, ...(await getGlobalCallToAction()) };
  } catch {
    /* fall back to defaults */
  }

  const email = (cta.footerEmail || DEFAULT_GLOBAL_CTA.footerEmail || "").trim();
  const phone = (cta.footerPhone || DEFAULT_GLOBAL_CTA.footerPhone || "").trim();
  const addressLines = (cta.footerAddress || DEFAULT_GLOBAL_CTA.footerAddress || "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  return (
    <main className="bg-white">
      <JsonLd data={breadcrumbJsonLd([{ name: breadcrumbName, path }])} />

      <LegalHero titlePrefix={titlePrefix} title={title} subtitle={subtitle} updated={updated} />

      <section className="w-full px-5 sm:px-8 md:px-[50px] pb-16 sm:pb-20 md:pb-24">
        <hr className="border-t border-[#E5E7EB] mb-12 sm:mb-16" />

        <div className="flex flex-col xl:flex-row gap-10 xl:gap-16">
          {/* Table of contents */}
          <nav aria-label={tocLabel} className="xl:w-[300px] shrink-0">
            <div className="xl:sticky xl:top-28 rounded-[11px] bg-[#f9f9f9] border border-black/[0.06] p-5 sm:p-6">
              <p className="text-[12px] font-mono tracking-widest uppercase text-[#1E5A78] mb-4">On this page</p>
              <ul className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-x-8 gap-y-2.5 font-dm-sans text-[14.5px] text-[#080808] tracking-[-0.01em]">
                {sections.map((s) => (
                  <li key={s.id}>
                    <a href={`#${s.id}`} className="hover:text-[#1E5A78] transition-colors">
                      {s.title}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </nav>

          {/* Content */}
          <article className="flex-1 min-w-0 max-w-[860px]">
            {sections.map((s, idx) => (
              <Reveal key={s.id} className="scroll-mt-28">
                <section id={s.id} className="scroll-mt-28 py-8 sm:py-10 border-t border-[#E5E7EB] first:border-t-0 first:pt-0">
                  <p className="text-[12px] font-mono tracking-widest uppercase text-[#2E7498] mb-2">
                    // {String(idx + 1).padStart(2, "0")}
                  </p>
                  <h2 className="font-schibsted-grotesk font-medium text-[#080808] text-[22px] sm:text-[26px] md:text-[30px] leading-[1.2] tracking-[-0.03em] mb-4 sm:mb-5">
                    {s.title.replace(/^\d+\.\s*/, "")}
                  </h2>
                  <div className="space-y-4 font-dm-sans text-[15px] sm:text-[16.5px] md:text-[17px] leading-[1.65] text-[#333333] tracking-[-0.01em]">
                    {s.blocks.map((b, i) =>
                      b.type === "p" ? (
                        <p key={i}>{b.text}</p>
                      ) : (
                        <ul key={i} className="space-y-2.5">
                          {b.items.map((item, j) => (
                            <li key={j} className="flex gap-3">
                              <span className="mt-[0.62em] w-1.5 h-1.5 shrink-0 bg-[#2E7498]" aria-hidden="true" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      )
                    )}

                    {s.id === "contact" && (
                      <div className="rounded-[11px] bg-[#f9f9f9] border border-black/[0.06] p-5 sm:p-7 text-[#080808]">
                        <p className="font-schibsted-grotesk font-medium text-[18px] sm:text-[20px] tracking-[-0.02em] text-[#1E5A78] mb-2">
                          Pixelogik Media &amp; Advertising
                        </p>
                        {addressLines.map((line, i) => (
                          <p key={i}>{line}</p>
                        ))}
                        <div className="mt-3 space-y-1">
                          {email && (
                            <p>
                              <a href={`mailto:${email}`} className="hover:text-[#1E5A78] transition-colors break-all">
                                {email}
                              </a>
                            </p>
                          )}
                          {phone && (
                            <p>
                              <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="hover:text-[#1E5A78] transition-colors">
                                {phone}
                              </a>
                            </p>
                          )}
                        </div>
                        <div className="mt-5">
                          <Button href="/contact" variant="outline-brand" size="md" label="Contact Us" />
                        </div>
                      </div>
                    )}
                  </div>
                </section>
              </Reveal>
            ))}
          </article>
        </div>
      </section>

      {/* Same closing call-to-action as the About page */}
      <div className="-mt-[1px] relative z-10">
        <ProjectInquiry data={cta} />
      </div>
    </main>
  );
}
