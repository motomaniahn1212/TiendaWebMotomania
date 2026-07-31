import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = path.join(root, "assets", "design", "og-background.webp");
const destination = path.join(root, "public", "og.png");

const overlay = Buffer.from(`
  <svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="shade" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#050505" stop-opacity="0.98"/>
        <stop offset="0.50" stop-color="#050505" stop-opacity="0.78"/>
        <stop offset="0.73" stop-color="#050505" stop-opacity="0.08"/>
        <stop offset="1" stop-color="#050505" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <rect width="1200" height="630" fill="url(#shade)"/>
    <path d="M0 0H18V630H0Z" fill="#ef1725"/>
    <path d="M18 0H31L104 630H91Z" fill="#ef1725" opacity="0.30"/>

    <g transform="translate(68 58)">
      <path d="M0 2L33 20L0 51V2Z" fill="#ef1725"/>
      <path d="M22 50L50 8H70L35 63L22 50Z" fill="#ffffff"/>
      <text x="82" y="47" fill="#ffffff" font-family="Arial, Helvetica, sans-serif"
        font-size="43" font-weight="900" letter-spacing="-2">MOTOMANÍA</text>
      <text x="84" y="66" fill="#ef1725" font-family="Arial, Helvetica, sans-serif"
        font-size="13" font-weight="800" letter-spacing="4">HONDURAS</text>
    </g>

    <text x="70" y="193" fill="#ff3b47" font-family="Arial, Helvetica, sans-serif"
      font-size="15" font-weight="800" letter-spacing="4">CATÁLOGO PARA MOTOCICLISTAS</text>
    <text x="66" y="290" fill="#ffffff" font-family="Arial Narrow, Arial, Helvetica, sans-serif"
      font-size="91" font-weight="900" letter-spacing="-5">TODO PARA</text>
    <text x="66" y="377" fill="#ef1725" font-family="Arial Narrow, Arial, Helvetica, sans-serif"
      font-size="91" font-weight="900" font-style="italic" letter-spacing="-5">TU MOTO.</text>

    <rect x="70" y="422" width="68" height="5" rx="2" fill="#ef1725"/>
    <text x="70" y="472" fill="#e2e2de" font-family="Arial, Helvetica, sans-serif"
      font-size="22" font-weight="600">Equipo, protección y accesorios</text>
    <text x="70" y="504" fill="#e2e2de" font-family="Arial, Helvetica, sans-serif"
      font-size="22" font-weight="600">con asesoría real en Honduras.</text>

    <text x="70" y="575" fill="#ffffff" font-family="Arial, Helvetica, sans-serif"
      font-size="14" font-weight="800" letter-spacing="2.2">CASCOS  ·  PROTECCIÓN  ·  REPUESTOS  ·  ACCESORIOS</text>
  </svg>
`);

await sharp(source)
  .resize(1200, 630, { fit: "cover", position: "centre" })
  .composite([{ input: overlay, top: 0, left: 0 }])
  .png({ compressionLevel: 9, quality: 95 })
  .toFile(destination);

console.log(`Open Graph generado: ${destination}`);
