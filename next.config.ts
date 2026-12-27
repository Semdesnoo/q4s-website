import type { NextConfig } from "next";

// De site zelf is statisch (public/, gebouwd door q4s-preview/build.py met
// Q4S_OUT=../q4s-website/public). Next levert alleen nog de formulier-API's.
const OLD: [string, string][] = [
  ["over-ons", "over-ons"], ["about", "over-ons"],
  ["diensten", "diensten"], ["services", "diensten"],
  ["onze-aanpak", "onze-aanpak"], ["way-we-work", "onze-aanpak"],
  ["vacatures", "vacatures"], ["vacancies", "vacatures"],
  ["cv-uploaden", "cv-uploaden"], ["upload-cv", "cv-uploaden"],
  ["nieuws", "nieuws"], ["news", "nieuws"],
  ["ndt", "diensten"], ["contact", "contact"],
];

// Adressen van de site van voor 2026 (bron: Wayback Machine). "" = homepage.
const LEGACY: [string, string][] = [
  ["ndt-1", "diensten"], ["kicontact", "contact"], ["aanmelden", "cv-uploaden"], ["downloads", "over-ons"],
  ["welkom", ""], ["vervolg", ""], ["fotosq4s", ""], ["q4s20april2011", ""],
];

// Artikelen [id, NL-slug, oude EN-slug]: oude adressen -> /nieuws/<slug>/.
const ARTICLES: [string, string, string][] = [
  ["11", "technisch-uitzendbureau-rotterdam", "technical-staffing-agency-rotterdam"],
  ["10", "personeel-inhuren-turnaround", "turnaround-staffing"],
  ["9", "vacature-lasser-offshore-pijpfitter-monteur", "offshore-petrochemical-welding-pipefitting-jobs"],
  ["8", "uitzenden-detacheren-zzp-techniek", "temporary-staffing-secondment-freelance"],
  ["7", "technisch-uitzendbureau", "technical-staffing-agency-netherlands"],
  ["1", "ndt-inspecteur", "ndt-inspector-jobs"],
  ["2", "personeel-offshore-olie-gas-wind", "offshore-staffing-oil-gas-wind"],
  ["3", "source-inspection", "source-inspection"],
  ["4", "technisch-recruiter-q4s", "technical-recruiter-q4s"],
  ["5", "trends-technische-werving-2027", "technical-recruitment-trends-2027"],
  ["6", "lasinspecteur", "welding-inspector"],
];

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
  },
  experimental: {
    optimizePackageImports: ["framer-motion", "lucide-react"],
    // Nodig omdat de root layout in een dynamisch segment zit ([locale]).
    // Zie app/global-not-found.tsx.
    globalNotFound: true,
  },
  // Verbergt de `X-Powered-By: Next.js`-header — onnodige informatie over de stack.
  poweredByHeader: false,
  // Relatieve links in de statische HTML werken alleen met /pad/ (map-URL's).
  trailingSlash: true,
  async redirects() {
    // Oude NL/EN-adressen (Next-site tot dec 2026) -> nieuwe pagina's.
    const art = (src: string, dst: string) => [src, src + "/"].map((source) => ({ source, destination: dst, permanent: true }));
    return [
      ...ARTICLES.flatMap(([id, nl, en]) => [
        ...art(`/nieuws/${id}`, `/nieuws/${nl}/`), ...art(`/nl/nieuws/${id}`, `/nieuws/${nl}/`),
        ...art(`/nl/nieuws/${nl}`, `/nieuws/${nl}/`), ...art(`/en/news/${en}`, `/en/nieuws/${nl}/`),
        ...art(`/en/news/${id}`, `/en/nieuws/${nl}/`), ...art(`/en/nieuws/${id}`, `/en/nieuws/${nl}/`),
        ...art(`/de/nieuws/${id}`, `/de/nieuws/${nl}/`),
      ]),
      // Vacatures hielden hun slug.
      ...art("/nl/vacatures/:slug", "/vacatures/:slug/"), ...art("/en/vacancies/:slug", "/en/vacatures/:slug/"),
      ...OLD.flatMap(([from, to]) => [
        { source: `/nl/${from}`, destination: `/${to}/`, permanent: true },
        { source: `/nl/${from}/:rest*`, destination: `/${to}/`, permanent: true },
      ]),
      // Oude Engelse slugs -> nieuwe Engelse pagina's (/en/ bestaat nu echt).
      ...OLD.filter(([from, to]) => from !== to).flatMap(([from, to]) => [
        { source: `/en/${from}`, destination: `/en/${to}/`, permanent: true },
        { source: `/en/${from}/:rest*`, destination: `/en/${to}/`, permanent: true },
      ]),
      { source: "/nl/:rest*", destination: "/", permanent: true },
      // Nog oudere adressen zonder taal (/services, /about.html, ...): Google kent ze nog.
      ...ARTICLES.flatMap(([id, nl, en]) => [...art(`/news/${id}`, `/nieuws/${nl}/`), ...art(`/news/${en}`, `/nieuws/${nl}/`)]),
      ...art("/vacancies/:slug", "/vacatures/:slug/"),
      // Dienstpagina's per vakgebied vervallen (dec 2026): Q4S presenteert zich algemeen.
      ...["", "/en", "/de"].flatMap((l) => ["lassers-inhuren", "qa-qc-inspecteur-inhuren"].flatMap((s) => art(`${l}/diensten/${s}`, `${l}/diensten/`))),
      ...art("/de/ndt", "/de/diensten/"),
      { source: "/contact.html", destination: "/contact/", permanent: true },
      ...[...OLD.filter(([from, to]) => from !== to), ...LEGACY].flatMap(([from, to]) => [
        ...art(`/${from}`, to ? `/${to}/` : "/"), { source: `/${from}.html`, destination: to ? `/${to}/` : "/", permanent: true },
      ]),
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/", destination: "/index.html" },
        { source: "/:path((?!api/|_next/|_vercel/)[^.]+)/", destination: "/:path/index.html" },
      ],
    };
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          // Bewust géén Strict-Transport-Security: Vercel zet die al
          // (max-age=63072000). Een eigen header zou die overschrijven.
        ],
      },
      {
        // ponytail: bestandsnamen hebben geen hash, dus 1 dag vers + 30 dagen
        // stale-while-revalidate (wijziging zichtbaar na 1 dag of eerder in de achtergrond).
        source: "/:dir(assets|pimg|media|logos|team)/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=2592000" }],
      },
    ];
  },
};

export default nextConfig;
