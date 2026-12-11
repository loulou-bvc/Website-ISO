// Génère des visuels provisoires sombres en attendant les vraies photos du loueur.
import sharp from "sharp";
import { mkdirSync } from "node:fs";

const fleet = [
  ["viano-vip-lounge", "Mercedes-Benz", "Viano VIP Lounge"],
  ["maybach-classe-s", "Mercedes-Maybach", "Classe S"],
  ["rolls-royce-cullinan", "Rolls-Royce", "Cullinan"],
  ["classe-v-exclusive", "Mercedes-Benz", "Classe V Exclusive"],
  ["bentley-continental-gt", "Bentley", "Continental GT"],
  ["amg-g63", "Mercedes-AMG", "G 63"],
  ["lamborghini-urus", "Lamborghini", "Urus"],
];
const views = ["Profil", "Trois-quarts", "Intérieur", "Détail"];
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

const svg = (w, h, brand, name, view, hue) => `
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
  <defs>
    <radialGradient id="g" cx="${50 + hue}%" cy="58%" r="70%">
      <stop offset="0%" stop-color="#2a2620"/><stop offset="45%" stop-color="#141416"/><stop offset="100%" stop-color="#08080a"/>
    </radialGradient>
    <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#c9a96e" stop-opacity="0"/><stop offset="100%" stop-color="#c9a96e" stop-opacity="0.08"/>
    </linearGradient>
  </defs>
  <rect width="100%" height="100%" fill="url(#g)"/>
  <rect y="${h * 0.62}" width="100%" height="${h * 0.38}" fill="url(#floor)"/>
  <ellipse cx="${w / 2}" cy="${h * 0.66}" rx="${w * 0.34}" ry="${h * 0.035}" fill="#000" opacity="0.55"/>
  <line x1="${w * 0.2}" y1="${h * 0.62}" x2="${w * 0.8}" y2="${h * 0.62}" stroke="#c9a96e" stroke-opacity="0.25"/>
  <text x="${w / 2}" y="${h * 0.4}" text-anchor="middle" font-family="Georgia, serif" font-size="${h * 0.035}" letter-spacing="${h * 0.012}" fill="#a1a1aa">${esc(brand.toUpperCase())}</text>
  <text x="${w / 2}" y="${h * 0.52}" text-anchor="middle" font-family="Georgia, serif" font-size="${h * 0.1}" fill="#f5f2ea">${esc(name)}</text>
  <text x="${w / 2}" y="${h * 0.9}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="${h * 0.022}" letter-spacing="${h * 0.006}" fill="#c9a96e" opacity="0.7">${esc(view.toUpperCase())}  ·  VISUEL PROVISOIRE</text>
</svg>`;

for (const [slug, brand, name] of fleet) {
  mkdirSync(`public/vehicles/${slug}`, { recursive: true });
  for (let i = 0; i < 4; i++) {
    await sharp(Buffer.from(svg(1600, 1000, brand, name, views[i], (i - 1.5) * 8))).webp({ quality: 82 }).toFile(`public/vehicles/${slug}/${i + 1}.webp`);
  }
}
// Affiche d'accueil sans texte : le titre de la page s'affiche par-dessus.
const heroSvg = svg(1920, 1080, "", "", "", 6).replace(/<text[\s\S]*?<\/text>/g, "");
await sharp(Buffer.from(heroSvg)).webp({ quality: 82 }).toFile("public/hero/poster.webp");
console.log("visuels provisoires générés");
