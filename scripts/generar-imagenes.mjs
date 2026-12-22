/**
 * Genera las imágenes estáticas del sitio a partir del logo oficial (vectorial):
 *   public/assets/portada-og.png       (1200×630, Open Graph)
 *   public/assets/logo.png             (512×512, logo completo para JSON-LD)
 *   public/assets/apple-touch-icon.png (180×180)
 *   public/assets/icon-192.png, icon-512.png (manifest)
 *   public/favicon.ico                 (32×32)
 *   public/favicon.svg
 *
 * Uso: npm run assets
 * Los trazados del logo están en src/config/brand.mjs.
 */
import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { MARK, WORDMARK } from '../src/config/brand.mjs';

const OUT = new URL('../public/assets/', import.meta.url);
await mkdir(OUT, { recursive: true });

const BG = '#0d0c0d';
const FG = '#f4f4f5';
const MUTED = '#9a9a9a';
const SUBTLE = '#6e6e72';
const LINE = '#2c2b2d';
const SANS = "Poppins, 'Segoe UI', 'Helvetica Neue', Arial, sans-serif";
const MONO = "'Cascadia Code', Consolas, 'Courier New', monospace";

// Los viewBox de los trazados empiezan en (10, 10).
const ORIGIN = 10;

/** Coloca un trazado (MARK o WORDMARK) en (x, y) con la altura indicada. */
const place = (shape, x, y, height, fill = FG) => {
  const k = height / shape.height;
  return `<g transform="translate(${x - ORIGIN * k} ${y - ORIGIN * k}) scale(${k})"><path fill="${fill}" fill-rule="evenodd" d="${shape.d}"/></g>`;
};
const widthAt = (shape, height) => (shape.width * height) / shape.height;

/** Símbolo centrado sobre fondo oscuro. markRatio = altura del símbolo respecto al lado. */
const icon = (size, { markRatio = 0.62, radius = 0 } = {}) => {
  const h = size * markRatio;
  const w = widthAt(MARK, h);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><rect width="${size}" height="${size}" rx="${radius}" fill="${BG}"/>${place(MARK, (size - w) / 2, (size - h) / 2, h)}</svg>`;
};

/** Logo completo (símbolo sobre logotipo) en un cuadrado. */
const fullLogo = (size) => {
  const markH = size * 0.42;
  const wordW = size * 0.62;
  const wordH = (WORDMARK.height * wordW) / WORDMARK.width;
  const gap = size * 0.07;
  const top = (size - (markH + gap + wordH)) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <rect width="${size}" height="${size}" fill="${BG}"/>
    ${place(MARK, (size - widthAt(MARK, markH)) / 2, top, markH)}
    ${place(WORDMARK, (size - wordW) / 2, top + markH + gap, wordH)}
  </svg>`;
};

// ---------- Open Graph 1200×630 ----------
const gridLines = [];
for (let x = 0; x <= 1200; x += 60) gridLines.push(`<path d="M${x} 0V630" />`);
for (let y = 0; y <= 630; y += 60) gridLines.push(`<path d="M0 ${y}H1200" />`);

const OG_MARK_H = 72;
const OG_WORD_H = 36;
const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <radialGradient id="fade" cx="30%" cy="35%" r="75%">
      <stop offset="0%" stop-color="#fff" stop-opacity="1"/>
      <stop offset="100%" stop-color="#fff" stop-opacity="0"/>
    </radialGradient>
    <mask id="m"><rect width="1200" height="630" fill="url(#fade)"/></mask>
  </defs>
  <rect width="1200" height="630" fill="${BG}"/>
  <g stroke="#ffffff" stroke-opacity="0.06" stroke-width="1" mask="url(#m)">${gridLines.join('')}</g>

  ${place(MARK, 80, 60, OG_MARK_H)}
  ${place(WORDMARK, 80 + widthAt(MARK, OG_MARK_H) + 22, 60 + (OG_MARK_H - OG_WORD_H) / 2, OG_WORD_H)}

  <text font-family="${SANS}" font-weight="800" font-size="84" letter-spacing="-3">
    <tspan x="80" y="300" fill="${FG}">Tu sueño,</tspan>
    <tspan x="80" y="395" fill="${SUBTLE}">llevado a la realidad.</tspan>
  </text>

  <path d="M80 492H1120" stroke="${LINE}" stroke-width="2"/>
  <text x="80" y="548" font-family="${MONO}" font-size="26" fill="${MUTED}">$ devser run --proceso</text>
  <text x="1120" y="548" text-anchor="end" font-family="${MONO}" font-size="26" fill="${FG}">devser.com.co</text>
</svg>`;

const out = (name) => fileURLToPath(new URL(name, OUT));
const png = (svg) => sharp(Buffer.from(svg)).png({ compressionLevel: 9 });

await png(og).toFile(out('portada-og.png'));

// ---------- Iconos ----------
await png(fullLogo(512)).toFile(out('logo.png'));
await png(icon(180)).toFile(out('apple-touch-icon.png'));
await png(icon(192)).toFile(out('icon-192.png'));
await png(icon(512)).toFile(out('icon-512.png'));

// ---------- favicon.svg y favicon.ico ----------
const FAVICON = icon(32, { markRatio: 0.78, radius: 6 });
await writeFile(new URL('../public/favicon.svg', import.meta.url), FAVICON);

const png32 = await png(icon(32, { markRatio: 0.78, radius: 6 })).toBuffer();
const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0); // reservado
header.writeUInt16LE(1, 2); // tipo: icono
header.writeUInt16LE(1, 4); // nº de imágenes
const entry = Buffer.alloc(16);
entry.writeUInt8(32, 0); // ancho
entry.writeUInt8(32, 1); // alto
entry.writeUInt8(0, 2); // paleta
entry.writeUInt8(0, 3); // reservado
entry.writeUInt16LE(1, 4); // planos
entry.writeUInt16LE(32, 6); // bits por píxel
entry.writeUInt32LE(png32.length, 8);
entry.writeUInt32LE(6 + 16, 12); // offset
await writeFile(new URL('../public/favicon.ico', import.meta.url), Buffer.concat([header, entry, png32]));

console.log('✓ Imágenes generadas en public/assets, public/favicon.ico y public/favicon.svg');
