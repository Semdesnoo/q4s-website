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
  ["ndt", "ndt"], ["contact", "contact"],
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
    return [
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
