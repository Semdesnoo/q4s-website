import { notFound } from "next/navigation";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ArrowLeft, ArrowRight, Clock } from "lucide-react";
import { absoluteUrl } from "@/lib/site";
import { jsonLd, ORG_ID } from "@/lib/schema";
import { metaDescription, openGraphFor } from "@/lib/seo";
import { articleById, articleBySlug, getArticles, newsPath, relatedArticles } from "@/lib/articles";

// /ndt redirect naar /services: direct daarheen linken (geen redirect-hop).
const LINK_KEYS = ["/services", "/vacancies", "/upload-cv", "/contact", "/way-we-work", "/about", "/news"] as const;

export function generateStaticParams({ params }: { params: { locale: string } }) {
  return getArticles(params.locale).map((a) => ({ id: a.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<Metadata> {
  const { locale, id } = await params;
  const t = await getTranslations({ locale, namespace: "news" });
  const article = articleBySlug(locale, id);
  if (!article) return { title: t("notFound") };
  const nlA = articleById("nl", article.id);
  const enA = articleById("en", article.id);
  const desc = metaDescription(article.metaDescription ?? article.excerpt);
  const self = newsPath(locale, article.slug);
  return {
    title: article.title, // layout-template voegt " | Q4S" toe
    description: desc,
    alternates: {
      canonical: self,
      languages: {
        ...(nlA && { "x-default": newsPath("nl", nlA.slug), nl: newsPath("nl", nlA.slug) }),
        ...(enA && { en: newsPath("en", enA.slug) }),
      },
    },
    openGraph: {
      ...openGraphFor(locale, self, `${article.title} | Q4S`, desc),
      type: "article",
      publishedTime: article.date,
      modifiedTime: article.updated ?? article.date,
      authors: ["Q4S Project Partners"],
      tags: [article.category],
    },
  };
}

export default async function NewsDetailPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "news" });
  const article = articleBySlug(locale, id);
  if (!article) notFound();

  const categoryLabels: Record<string, string> = {
    industry: t("categories.industry"),
    company: t("categories.company"),
    insights: t("categories.insights"),
  };

  function formatDate(dateStr: string) {
    return new Date(dateStr).toLocaleDateString(locale === "nl" ? "nl-NL" : "en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }

  // **vet** en [anker](/pad) binnen een regel. Paden = routesleutels uit i18n/routing.ts.
  function inline(text: string): ReactNode[] {
    return text.split(/(\*\*.*?\*\*|\[[^\]]+\]\([^)]+\))/g).map((part, k) => {
      if (part.startsWith("**") && part.endsWith("**"))
        return <strong key={k} className="text-black font-semibold">{part.slice(2, -2)}</strong>;
      const m = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (!m) return part;
      const [, label, raw] = m;
      const path = raw === "/ndt" ? "/services" : raw;
      const cls = "text-black font-semibold underline decoration-[#e8430a] decoration-2 underline-offset-4 hover:text-[#e8430a] transition-colors";
      const news = path.match(/^\/news\/(\d+)$/);
      if (news) {
        const target = articleById(locale, news[1]);
        if (!target) return label;
        return <Link key={k} className={cls} href={{ pathname: "/news/[id]", params: { id: target.slug } }}>{label}</Link>;
      }
      if ((LINK_KEYS as readonly string[]).includes(path))
        return <Link key={k} className={cls} href={path as (typeof LINK_KEYS)[number]}>{label}</Link>;
      return label; // onbekend pad: geen dode link
    });
  }

  function renderContent(content: string) {
    return content.split("\n\n").map((block, i) => {
      if (block.startsWith("**") && block.includes("**\n")) {
        const parts = block.split("\n");
        const heading = parts[0].replace(/\*\*/g, "");
        const restText = parts.slice(1).join("\n");
        return (
          <div key={i} className="mb-8">
            <h2 className="text-2xl font-black text-black mb-4 tracking-[-0.02em]">{heading}</h2>
            {restText && <p className="text-lg text-black/75 leading-relaxed">{inline(restText)}</p>}
          </div>
        );
      }
      if (block.startsWith("- ")) {
        const items = block.split("\n").filter((l) => l.startsWith("- "));
        return (
          <ul key={i} className="mb-6 space-y-2 pl-4">
            {items.map((item, j) => (
              <li key={j} className="text-lg text-black/75 leading-relaxed list-disc">{inline(item.slice(2))}</li>
            ))}
          </ul>
        );
      }
      return (
        <p key={i} className="text-lg text-black/75 leading-relaxed mb-6">{inline(block)}</p>
      );
    });
  }

  const otherArticles = relatedArticles(locale, article);
  const url = absoluteUrl(newsPath(locale, article.slug));
  const plain = (s: string) => s.replace(/\*\*/g, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");

  const articleSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        "@id": `${url}#article`,
        headline: article.title,
        description: article.metaDescription ?? article.excerpt,
        datePublished: article.date,
        dateModified: article.updated ?? article.date,
        author: { "@id": ORG_ID },
        publisher: { "@id": ORG_ID },
        url,
        inLanguage: locale === "nl" ? "nl-NL" : "en-GB",
        articleSection: categoryLabels[article.category] ?? article.category,
        wordCount: plain(article.content).split(/\s+/).length,
        mainEntityOfPage: { "@type": "WebPage", "@id": url },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Q4S", item: absoluteUrl(`/${locale}`) },
          { "@type": "ListItem", position: 2, name: t("hero.title"), item: absoluteUrl(locale === "nl" ? "/nl/nieuws" : "/en/news") },
          { "@type": "ListItem", position: 3, name: article.title, item: url },
        ],
      },
      ...(article.faq?.length
        ? [{
            "@type": "FAQPage",
            mainEntity: article.faq.map((f) => ({
              "@type": "Question",
              name: f.q,
              acceptedAnswer: { "@type": "Answer", text: f.a },
            })),
          }]
        : []),
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd(articleSchema)}
      />
      {/* ─── HERO ─── */}
      <section className="bg-black text-white pt-14 lg:pt-[68px]">
        <div className="max-w-[1280px] mx-auto px-6 py-16 lg:py-24">
          {/* Breadcrumb */}
          <Link
            href="/news"
            className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-white/40 hover:text-white transition-colors mb-10"
          >
            <ArrowLeft size={14} />
            {t("allArticles")}
          </Link>

          {/* Category + meta */}
          <div className="flex flex-wrap items-center gap-4 mb-8">
            <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#e8430a] border border-[#e8430a]/30 px-2 py-1">
              {categoryLabels[article.category] ?? article.category}
            </span>
            <span className="flex items-center gap-1.5 text-sm text-white/75">
              <Clock size={14} />
              {article.readTime}
            </span>
            <span className="text-sm text-white/75">
              {t("publishedOn")} <time dateTime={article.date}>{formatDate(article.date)}</time>
            </span>
          </div>

          <h1 className="text-[clamp(28px,4.5vw,64px)] font-black leading-[1.0] tracking-[-0.03em] text-white max-w-4xl">
            {article.title}
          </h1>
        </div>
      </section>

      {/* ─── ARTICLE CONTENT ─── */}
      <section className="bg-white">
        <div className="max-w-[1280px] mx-auto px-6 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-16">
            {/* Article body */}
            <article className="lg:col-span-8">
              {/* Lead paragraph */}
              <p className="text-xl text-black/80 leading-relaxed font-medium mb-10 pb-10 border-b border-black/10">
                {article.excerpt}
              </p>

              {/* Content */}
              <div>{renderContent(article.content)}</div>

              {article.faq?.length ? (
                <section className="mt-14 pt-10 border-t border-black/10">
                  <h2 className="text-2xl font-black text-black mb-6 tracking-[-0.02em]">{t("faqTitle")}</h2>
                  <div className="border-t border-black/10">
                    {article.faq.map((f, i) => (
                      <details key={i} className="group border-b border-black/10 py-5" open={i === 0}>
                        <summary className="cursor-pointer list-none flex justify-between gap-6 text-lg font-bold text-black">
                          {f.q}
                          <span className="text-[#e8430a] transition-transform group-open:rotate-45">+</span>
                        </summary>
                        <p className="mt-3 text-lg text-black/75 leading-relaxed">{f.a}</p>
                      </details>
                    ))}
                  </div>
                </section>
              ) : null}
            </article>

            {/* Sidebar */}
            <aside className="lg:col-span-4">
              <div className="sticky top-24">
                {/* CTA card */}
                <div className="bg-black text-white p-8 mb-8">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40 mb-4">
                    Q4S
                  </p>
                  <h3 className="text-xl font-black leading-tight tracking-[-0.02em] mb-4">
                    {t("ctaTitle")}
                  </h3>
                  <p className="text-base text-white/75 leading-relaxed mb-6">
                    {t("ctaBody")}
                  </p>
                  <Link
                    href="/contact"
                    className="group flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.1em] text-[#e8430a] hover:text-white transition-colors"
                  >
                    {t("ctaLink")}
                    <ArrowRight size={12} className="group-hover:translate-x-1 transition-transform" />
                  </Link>
                </div>

                {/* More articles */}
                {otherArticles.length > 0 && (
                  <div>
                    <p className="text-sm font-black uppercase tracking-[0.2em] text-black mb-5">
                      {t("moreArticles")}
                    </p>
                    <div className="space-y-0 border-t border-black/10">
                      {otherArticles.map((a) => (
                        <Link
                          key={a.id}
                          href={{
                            pathname: "/news/[id]",
                            params: { id: a.slug },
                          }}
                          className="group block py-5 border-b border-black/10 transition-colors duration-200"
                        >
                          <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[#e8430a] mb-2">
                            {categoryLabels[a.category] ?? a.category}
                          </p>
                          <h4 className="text-base font-black text-black group-hover:text-black/60 transition-colors leading-snug">
                            {a.title}
                          </h4>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
