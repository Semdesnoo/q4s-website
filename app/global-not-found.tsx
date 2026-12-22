import type { Metadata } from "next";

/**
 * 404 in de huisstijl van de statische site (public/, zelfde site.css).
 * Next serveert dit met status 404 voor elke URL die niet bestaat,
 * bijvoorbeeld een vacature die is vervuld.
 */
export const metadata: Metadata = {
  title: "Pagina niet gevonden | Q4S",
  description: "Deze pagina bestaat niet meer. Bekijk onze vacatures en diensten.",
  robots: { index: false, follow: true },
};

const LINKS = [
  ["/vacatures/", "Alle vacatures"],
  ["/diensten/", "Technisch personeel inhuren"],
  ["/cv-uploaden/", "Upload je cv"],
  ["/contact/", "Contact"],
];

export default function GlobalNotFound() {
  return (
    <html lang="nl">
      <head>
        <link rel="stylesheet" href="/assets/site.css" />
      </head>
      <body className="sub go">
        <header className="lg-h">
          <div className="w">
            <a href="/">
              <img src="/assets/q4s-logo.webp" alt="Q4S, naar de homepage" style={{ height: 56, width: "auto", display: "block", marginBottom: 48 }} />
            </a>
            <span className="mono">404</span>
            <h1>Deze pagina is er niet meer</h1>
            <p>
              Misschien is de vacature vervuld of is de pagina verhuisd. Hier kun je verder.
              <br />
              <span lang="en">This page no longer exists. </span>
              <a href="/en/" lang="en" style={{ textDecoration: "underline" }}>Go to the English site</a>.
            </p>
          </div>
        </header>
        <main className="w" style={{ paddingTop: 48, paddingBottom: 96 }}>
          <ul className="rl">
            {LINKS.map(([href, label]) => (
              <li key={href}>
                <a href={href}>
                  <span>{label}</span>
                  <small />
                  <i>&rarr;</i>
                </a>
              </li>
            ))}
          </ul>
        </main>
      </body>
    </html>
  );
}
