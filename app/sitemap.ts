import type { MetadataRoute } from "next";
import { vacancies } from "@/lib/vacancies";
import { fetchFeedVacancies } from "@/lib/vacancy-feed";
import { SITE_URL } from "@/lib/site";
import { getArticles, articleById, newsPath } from "@/lib/articles";

const base = SITE_URL;

type SitemapEntry = {
  nl: string;
  en: string;
  priority?: number;
  changeFrequency?: MetadataRoute.Sitemap[0]["changeFrequency"];
  /**
   * Datum waarop de INHOUD van deze pagina voor het laatst inhoudelijk wijzigde
   * (ISO, YYYY-MM-DD). Werk dit handmatig bij als je de pagina aanpast.
   *
   * Bewust géén `new Date()`: dat meldde bij elke deploy dat alle 16 pagina's
   * zojuist gewijzigd waren, ook bij een CSS-tweak. Google negeert `lastmod`
   * domeinbreed zodra het structureel onbetrouwbaar blijkt — en dan verlies je
   * het signaal ook voor de pagina's die écht veranderd zijn.
   */
  lastModified: string;
};

const staticRoutes: SitemapEntry[] = [
  { nl: "/nl",             en: "/en",             priority: 1.0,  changeFrequency: "daily",   lastModified: "2026-07-27" },
  { nl: "/nl/diensten",    en: "/en/services",    priority: 1.0,  changeFrequency: "weekly",  lastModified: "2026-07-27" },
  { nl: "/nl/vacatures",   en: "/en/vacancies",   priority: 0.95, changeFrequency: "daily",   lastModified: "2026-07-27" },
  { nl: "/nl/over-ons",    en: "/en/about",       priority: 0.8,  changeFrequency: "monthly", lastModified: "2026-06-29" },
  { nl: "/nl/nieuws",      en: "/en/news",        priority: 0.8,  changeFrequency: "weekly",  lastModified: "2026-03-15" },
  { nl: "/nl/contact",     en: "/en/contact",     priority: 0.8,  changeFrequency: "monthly", lastModified: "2026-07-27" },
  { nl: "/nl/onze-aanpak", en: "/en/way-we-work", priority: 0.7,  changeFrequency: "monthly", lastModified: "2026-05-26" },
  { nl: "/nl/cv-uploaden", en: "/en/upload-cv",   priority: 0.6,  changeFrequency: "monthly", lastModified: "2026-07-27" },
];


export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const feedVacancies = await fetchFeedVacancies();
  const entries: MetadataRoute.Sitemap = [];

  for (const route of staticRoutes) {
    const alternates = {
      languages: {
        "x-default": `${base}${route.nl}`,
        nl: `${base}${route.nl}`,
        en: `${base}${route.en}`,
      },
    };
    entries.push(
      {
        url: `${base}${route.nl}`,
        lastModified: new Date(route.lastModified),
        priority: route.priority,
        changeFrequency: route.changeFrequency,
        alternates,
      },
      {
        url: `${base}${route.en}`,
        lastModified: new Date(route.lastModified),
        priority: route.priority,
        changeFrequency: route.changeFrequency,
        alternates,
      }
    );
  }

  for (const v of vacancies) {
    const alternates = {
      languages: {
        "x-default": `${base}/nl/vacatures/${v.id}`,
        nl: `${base}/nl/vacatures/${v.id}`,
        en: `${base}/en/vacancies/${v.id}`,
      },
    };
    entries.push(
      {
        url: `${base}/nl/vacatures/${v.id}`,
        lastModified: new Date(v.posted),
        priority: 0.8,
        changeFrequency: "weekly",
        alternates,
      },
      {
        url: `${base}/en/vacancies/${v.id}`,
        lastModified: new Date(v.posted),
        priority: 0.8,
        changeFrequency: "weekly",
        alternates,
      }
    );
  }

  // Feed vacancies from the Q4S dashboard
  for (const fv of feedVacancies) {
    const alternates = {
      languages: {
        "x-default": `${base}/nl/vacatures/${fv.id}`,
        nl: `${base}/nl/vacatures/${fv.id}`,
        en: `${base}/en/vacancies/${fv.id}`,
      },
    };
    entries.push(
      {
        url: `${base}/nl/vacatures/${fv.id}`,
        lastModified: fv.posted ? new Date(fv.posted) : new Date(),
        priority: 0.8,
        changeFrequency: "weekly",
        alternates,
      },
      {
        url: `${base}/en/vacancies/${fv.id}`,
        lastModified: fv.posted ? new Date(fv.posted) : new Date(),
        priority: 0.8,
        changeFrequency: "weekly",
        alternates,
      }
    );
  }

  for (const a of getArticles("nl")) {
    const en = articleById("en", a.id);
    const alternates = {
      languages: {
        "x-default": `${base}${newsPath("nl", a.slug)}`,
        nl: `${base}${newsPath("nl", a.slug)}`,
        ...(en && { en: `${base}${newsPath("en", en.slug)}` }),
      },
    };
    const lastModified = new Date(a.updated ?? a.date);
    entries.push({ url: `${base}${newsPath("nl", a.slug)}`, lastModified, priority: 0.7, changeFrequency: "monthly", alternates });
    if (en) entries.push({ url: `${base}${newsPath("en", en.slug)}`, lastModified, priority: 0.6, changeFrequency: "monthly", alternates });
  }

  return entries;
}
