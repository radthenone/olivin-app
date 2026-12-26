// Buduje znaki marki Olivin (wariant B z artefaktu designu) z palety @olivin/tokens.
//
// Wynik:
//   frontend/web/public/brand/   — SVG znaku, wordmarku i złotej linii (na ciemne i jasne tło)
//   frontend/web/app/icon.svg    — favikona (Next.js, konwencja plików `app/icon.svg`)
//   frontend/mobile/assets/brand/ — PNG ikony aplikacji, adaptive icon, splash i favikony
//                                  oraz WebP wordmarku i złotej linii na ekran startowy
//
// Uruchomienie z katalogu `frontend/web`: `node scripts/build-logo.mjs`.
// Pliki wynikowe są w repo; skrypt odpalasz tylko po zmianie znaku albo palety.

import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LIVIN_PATHS } from "./wordmark-paths.mjs";

const require = createRequire(import.meta.url);
const { colors } = require("@olivin/tokens");

const here = dirname(fileURLToPath(import.meta.url));
const webDir = join(here, "..");
const webBrand = join(webDir, "public", "brand");
const mobileBrand = join(webDir, "..", "mobile", "assets", "brand");

const n = colors.neutral;
const o = colors.olivine;
const b = colors.brand;

/** Kruszec (białe złoto) w dwóch wersjach: na ciemne i na jasne tło. */
const metal = {
  dark: [n[0], n[100], n[300], n[0], n[200]],
  light: [n[300], n[400], n[600], n[300], n[500]],
};

/** Ścianki szlifu kamienia: [punkty, jasna (true) albo ciemna ścianka]. */
const facets = [
  ["164.8 130.1 174.7 148.7 156.1 138.8", true, 0.08],
  ["164.8 130.1 182.3 137.4 174.7 148.7", false, 0.1],
  ["156.1 138.8 150.0 158.9 143.9 138.8", true, 0.2],
  ["156.1 138.8 163.4 156.3 150.0 158.9", false, 0.18],
  ["143.9 138.8 125.3 148.7 135.2 130.1", true, 0.08],
  ["143.9 138.8 136.6 156.3 125.3 148.7", false, 0.1],
  ["135.2 130.1 115.1 124.0 135.2 117.9", true, 0.2],
  ["135.2 130.1 117.7 137.4 115.1 124.0", false, 0.18],
  ["135.2 117.9 125.3 99.3 143.9 109.2", true, 0.08],
  ["135.2 117.9 117.7 110.6 125.3 99.3", false, 0.1],
  ["143.9 109.2 150.0 89.1 156.1 109.2", true, 0.2],
  ["143.9 109.2 136.6 91.7 150.0 89.1", false, 0.18],
  ["156.1 109.2 174.7 99.3 164.8 117.9", true, 0.08],
  ["156.1 109.2 163.4 91.7 174.7 99.3", false, 0.1],
  ["164.8 117.9 184.9 124.0 164.8 130.1", true, 0.2],
  ["164.8 117.9 182.3 110.6 184.9 124.0", false, 0.18],
];

/** Sześć łapek oprawy co 60°, zaczynając od 30°. */
const prongs = [30, 90, 150, 210, 270, 330].map((deg) => {
  const rad = ((deg - 90) * Math.PI) / 180;
  return [150 + 39 * Math.cos(rad), 124 + 39 * Math.sin(rad), deg];
});

/**
 * Rysuje pierścionek wariantu B (okrągły kamień, sześć łapek) jako grupę SVG.
 *
 * Args:
 *   tone: "dark" (znak na ciemnym tle) albo "light" (na jasnym).
 *   id: Prefiks identyfikatorów gradientów, unikalny w dokumencie.
 *
 * Returns:
 *   Napis z `<defs>` i grupą znaku w układzie współrzędnych artefaktu.
 */
export function ring(tone, id) {
  const m = metal[tone];
  const stops = [0, 0.35, 0.6, 0.82, 1]
    .map((at, i) => `<stop offset="${at}" stop-color="${m[i]}"/>`)
    .join("");
  const gem = [
    [0, o[100]],
    [0.3, o[300]],
    [0.68, o[500]],
    [1, o[800]],
  ]
    .map(([at, c]) => `<stop offset="${at}" stop-color="${c}"/>`)
    .join("");
  const metalFill = `url(#${id}m)`;
  const facetPaths = facets
    .map(
      ([pts, lit, op]) =>
        `<polygon points="${pts}" fill="${lit ? n[0] : o[950]}" opacity="${op}"/>`,
    )
    .join("");
  const prongPaths = prongs
    .map(
      ([x, y, deg]) =>
        `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="4.6" ry="6.4" transform="rotate(${deg} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${metalFill}"/>`,
    )
    .join("");

  return (
    `<defs><linearGradient id="${id}m" x1="0" y1="0" x2="1" y2="1">${stops}</linearGradient>` +
    `<radialGradient id="${id}g" cx="38%" cy="32%" r="78%">${gem}</radialGradient></defs>` +
    `<g transform="rotate(-6 150 262)">` +
    `<ellipse cx="150" cy="264" rx="90" ry="102" fill="none" stroke="${metalFill}" stroke-width="11"/>` +
    `<ellipse cx="150" cy="264" rx="85" ry="97" fill="none" stroke="${n[0]}" stroke-width="0.9" opacity="0.4"/>` +
    `<path d="M96 182 C108 168 120 162 131 158" fill="none" stroke="${metalFill}" stroke-width="6" stroke-linecap="round"/>` +
    `<path d="M204 182 C192 168 180 162 169 158" fill="none" stroke="${metalFill}" stroke-width="6" stroke-linecap="round"/>` +
    `<path d="M128 162 L172 162 L164 150 L136 150 Z" fill="${metalFill}"/>` +
    `<circle cx="150" cy="124" r="38.5" fill="${metalFill}"/>` +
    `<circle cx="150" cy="124" r="36" fill="url(#${id}g)"/>` +
    facetPaths +
    `<polygon points="164.8 130.1 156.1 138.8 143.9 138.8 135.2 130.1 135.2 117.9 143.9 109.2 156.1 109.2 164.8 117.9" fill="${o[200]}" stroke="${n[0]}" stroke-width="0.8" opacity="0.75"/>` +
    `<ellipse cx="141" cy="114" rx="9" ry="3.6" transform="rotate(-25 141 114)" fill="${n[0]}" opacity="0.6"/>` +
    prongPaths +
    `<path d="M176 92 Q176 100 184 100 Q176 100 176 108 Q176 100 168 100 Q176 100 176 92 Z" fill="${n[0]}"/>` +
    `</g>`
  );
}

/** Kwadratowy kadr znaku: środek pierścionka z zapasem na łapki i obrót. */
const MARK_BOX = "-15 60 330 330";

/**
 * Sam znak (pierścionek) w kwadracie.
 *
 * Args:
 *   tone: "dark" albo "light".
 *   background: Kolor tła albo null dla przezroczystego.
 *   pad: Margines wokół znaku w jednostkach kadru (strefa bezpieczna ikon).
 *
 * Returns:
 *   Dokument SVG.
 */
export function markSvg(tone, background = null, pad = 0) {
  const size = 330 + pad * 2;
  const box = `${-15 - pad} ${60 - pad} ${size} ${size}`;
  const bg = background
    ? `<rect x="${-15 - pad}" y="${60 - pad}" width="${size}" height="${size}" fill="${background}"/>`
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${pad ? box : MARK_BOX}" role="img" aria-label="Olivin">${bg}${ring(tone, "o")}</svg>\n`;
}

/**
 * Znak przycięty do kształtu litery „O” — do składania z napisem „livin”.
 *
 * Args:
 *   tone: "dark" albo "light".
 *
 * Returns:
 *   Dokument SVG o proporcjach 204 × 302 (kadr z artefaktu).
 */
export function glyphSvg(tone) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="48 78 204 302" aria-hidden="true">${ring(tone, "g")}</svg>\n`;
}

/**
 * Wordmark: znak jako „O” i „livin” krojem Playfair Display italic.
 *
 * Litery są krzywymi (`wordmark-paths.mjs`), bo SVG w `<img>` nie ładuje
 * fontów strony, a rasteryzacja do WebP nie zna kroju marki.
 *
 * Args:
 *   tone: "dark" (jasne litery na ciemne tło) albo "light".
 *
 * Returns:
 *   Dokument SVG.
 */
export function wordmarkSvg(tone) {
  const ink = tone === "dark" ? n[50] : n[900];
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 324" role="img" aria-label="Olivin">` +
    `<g transform="translate(-40 -66)">${ring(tone, "w")}</g>` +
    `<g fill="${ink}">${LIVIN_PATHS.map((d) => `<path d="${d}"/>`).join("")}</g>` +
    `</svg>\n`
  );
}

/** Złota linia z kamieniem pod wordmarkiem — jedyny akcent złota (style.md). */
export function goldLineSvg() {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 24" aria-hidden="true">` +
    `<defs><linearGradient id="l" x1="0" y1="0" x2="240" y2="0" gradientUnits="userSpaceOnUse">` +
    `<stop offset="0" stop-color="${b[300]}" stop-opacity="0"/><stop offset="0.25" stop-color="${b[300]}"/>` +
    `<stop offset="0.5" stop-color="${b[200]}"/><stop offset="0.75" stop-color="${b[300]}"/>` +
    `<stop offset="1" stop-color="${b[300]}" stop-opacity="0"/></linearGradient>` +
    `<radialGradient id="g" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="${o[100]}"/>` +
    `<stop offset="0.45" stop-color="${o[400]}"/><stop offset="1" stop-color="${o[700]}"/></radialGradient></defs>` +
    `<path d="M4 12 Q120 10.4 236 12 Q120 13.6 4 12 Z" fill="url(#l)"/>` +
    `<ellipse cx="120" cy="12" rx="8.6" ry="6.6" fill="${b[300]}"/>` +
    `<ellipse cx="120" cy="12" rx="7" ry="5.2" fill="url(#g)"/>` +
    `<ellipse cx="118" cy="10.2" rx="2.6" ry="1.1" transform="rotate(-15 118 10.2)" fill="${n[0]}" opacity="0.7"/>` +
    `</svg>\n`
  );
}

/** Monochromatyczna sylwetka znaku dla Androida 13+ (ikona tematyczna). */
export function monochromeSvg() {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-110 -44 520 520">` +
    `<g transform="rotate(-6 150 262)" fill="${n[0]}" stroke="${n[0]}">` +
    `<ellipse cx="150" cy="264" rx="90" ry="102" fill="none" stroke-width="14"/>` +
    `<path d="M96 182 C108 168 120 162 131 158 M204 182 C192 168 180 162 169 158" fill="none" stroke-width="7" stroke-linecap="round"/>` +
    `<path d="M128 162 L172 162 L164 150 L136 150 Z"/><circle cx="150" cy="124" r="40"/>` +
    `</g></svg>\n`
  );
}

async function main() {
  mkdirSync(webBrand, { recursive: true });
  mkdirSync(mobileBrand, { recursive: true });

  const files = {
    [join(webBrand, "mark-on-dark.svg")]: markSvg("dark"),
    [join(webBrand, "mark-on-light.svg")]: markSvg("light"),
    [join(webBrand, "glyph-on-dark.svg")]: glyphSvg("dark"),
    [join(webBrand, "glyph-on-light.svg")]: glyphSvg("light"),
    [join(webBrand, "wordmark-on-dark.svg")]: wordmarkSvg("dark"),
    [join(webBrand, "wordmark-on-light.svg")]: wordmarkSvg("light"),
    [join(webBrand, "gold-line.svg")]: goldLineSvg(),
    [join(webDir, "app", "icon.svg")]: markSvg("dark", n[950], 40),
  };
  for (const [path, svg] of Object.entries(files)) writeFileSync(path, svg);

  // shortcut: sharp przychodzi przez `next` (opcjonalna zależność), a nie wprost z package.json; dopisać, gdy skrypt trafi do CI.
  const { default: sharp } = await import("sharp");
  const png = (svg, size, out) =>
    sharp(Buffer.from(svg), { density: 600 })
      .resize(size, size)
      .png()
      .toFile(join(mobileBrand, out));

  const webp = (svg, width, out) =>
    sharp(Buffer.from(svg), { density: 600 })
      .resize({ width })
      .webp({ quality: 90, alphaQuality: 100 })
      .toFile(join(mobileBrand, out));

  // Adaptive icon: Android przycina do koła o średnicy ~66 % — znak w strefie bezpiecznej.
  const adaptivePad = 150;
  await Promise.all([
    png(markSvg("dark", n[950], 60), 1024, "icon.png"),
    png(
      markSvg("dark", null, adaptivePad),
      1024,
      "android-icon-foreground.png",
    ),
    png(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><rect width="8" height="8" fill="${n[950]}"/></svg>`,
      1024,
      "android-icon-background.png",
    ),
    png(monochromeSvg(), 1024, "android-icon-monochrome.png"),
    png(markSvg("dark"), 1024, "splash-icon.png"),
    png(markSvg("dark", n[950], 20), 48, "favicon.png"),
    // Rozmiary 3× ekranu startowego: wordmark 58 pt wysokości, linia 200 × 20 pt.
    webp(wordmarkSvg("dark"), 408, "wordmark-on-dark.webp"),
    webp(goldLineSvg(), 600, "gold-line.webp"),
  ]);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await main();
}
