import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import NewsClient from "@/components/NewsClient";
import { pageMetadata } from "@/lib/seo";
import { getArticles } from "@/lib/articles";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return pageMetadata(locale, "news", "/news");
}

export default async function NewsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "news" });
  // Zonder content/faq: die horen niet in de client-bundle.
  const articles = getArticles(locale).map(({ id, slug, title, excerpt, date, category, readTime }) => ({ id, slug, title, excerpt, date, category, readTime }));

  return (
    <>
      {/* ─── HERO ─── */}
      <section className="bg-black text-white pt-14 lg:pt-[68px]">
        <div className="max-w-[1280px] mx-auto px-6 py-10 lg:py-14">
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-[#e8430a] mb-8">
            {t("hero.label")}
          </p>
          <div className="flex gap-5 items-stretch">
            <div className="w-1 bg-[#e8430a] shrink-0 self-stretch rounded-sm" />
            <h1 className="text-[clamp(48px,7vw,96px)] font-black leading-[0.95] tracking-[-0.04em] text-white max-w-4xl">
              {t("hero.title")}
            </h1>
          </div>
          <p className="text-xl text-white/75 max-w-xl mt-8 leading-relaxed">
            {t("hero.subtitle")}
          </p>
        </div>
      </section>

      <NewsClient
        articles={articles}
        readMore={t("readMore")}
        publishedOn={t("publishedOn")}
        locale={locale}
        categories={{
          all: t("categories.all"),
          industry: t("categories.industry"),
          company: t("categories.company"),
          insights: t("categories.insights"),
        }}
      />
    </>
  );
}
