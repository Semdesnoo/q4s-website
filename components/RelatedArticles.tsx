import { getTranslations } from "next-intl/server";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { articleById } from "@/lib/articles";

/** Kennisblok onder een dienst-/vacaturepagina: koppelt de pagina aan de blogs (interne links). */
export default async function RelatedArticles({ locale, ids }: { locale: string; ids: string[] }) {
  const t = await getTranslations({ locale, namespace: "news" });
  const items = ids.map((id) => articleById(locale, id)).filter((a) => a !== undefined);
  if (!items.length) return null;
  return (
    <section className="bg-white border-t border-black/10">
      <div className="max-w-[1280px] mx-auto px-6 py-16 lg:py-20">
        <div className="flex flex-wrap items-end justify-between gap-6 mb-10">
          <h2 className="text-[clamp(28px,3.4vw,44px)] font-black leading-[1.05] tracking-[-0.03em] text-black">
            {t("relatedTitle")}
          </h2>
          <Link href="/news" className="group inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-black hover:text-[#e8430a] transition-colors">
            {t("allArticles")}
            <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-black/10 border border-black/10">
          {items.map((a) => (
            <Link
              key={a.id}
              href={{ pathname: "/news/[id]", params: { id: a.slug } }}
              className="group bg-white p-8 flex flex-col gap-4 hover:bg-black transition-colors duration-500"
            >
              <span className="text-xs font-semibold uppercase tracking-[0.15em] text-[#e8430a]">{a.readTime}</span>
              <h3 className="text-xl font-black leading-snug tracking-[-0.02em] text-black group-hover:text-white transition-colors">{a.title}</h3>
              <p className="text-base text-black/70 leading-relaxed group-hover:text-white/70 transition-colors">{a.excerpt}</p>
              <span className="mt-auto inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-black group-hover:text-[#e8430a] transition-colors">
                {t("readMore")}
                <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
