import nl from "../messages/nl.json";
import en from "../messages/en.json";

export interface Faq {
  q: string;
  a: string;
}

export interface Article {
  id: string;
  slug: string;
  title: string;
  metaDescription?: string;
  excerpt: string;
  date: string;
  updated?: string;
  category: string;
  readTime: string;
  content: string;
  faq?: Faq[];
}

const ALL: Record<string, Article[]> = {
  nl: nl.news.articles as Article[],
  en: en.news.articles as Article[],
};

/** Nieuwste eerst. */
export function getArticles(locale: string): Article[] {
  return [...(ALL[locale] ?? ALL.nl)].sort((a, b) => b.date.localeCompare(a.date));
}

export function articleById(locale: string, id: string): Article | undefined {
  return getArticles(locale).find((a) => a.id === id);
}

export function articleBySlug(locale: string, slug: string): Article | undefined {
  return getArticles(locale).find((a) => a.slug === slug);
}

export const newsPath = (locale: string, slug: string) =>
  locale === "nl" ? `/nl/nieuws/${slug}` : `/en/news/${slug}`;

/** Gerelateerd: eerst artikelen waar deze tekst naar linkt, dan dezelfde categorie, dan nieuwste. */
export function relatedArticles(locale: string, a: Article, n = 3): Article[] {
  const linked = [...a.content.matchAll(/\(\/news\/(\d+)\)/g)].map((m) => m[1]);
  const rest = getArticles(locale).filter((x) => x.id !== a.id);
  const score = (x: Article) =>
    (linked.includes(x.id) ? 2 : 0) + (x.category === a.category ? 1 : 0);
  return rest.sort((x, y) => score(y) - score(x)).slice(0, n);
}
