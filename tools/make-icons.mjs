#!/usr/bin/env node
// make-icons.mjs — génère les 3 icônes PNG de l'app, zéro dépendance npm.
// Usage : node tools/make-icons.mjs   (exécutable depuis n'importe quel cwd)
// Sorties : icons/icon-192.png, icons/icon-512.png, icons/apple-touch-icon.png (180 px)
//
// Encodeur PNG minimal : signature, chunks IHDR / IDAT (zlib deflate) / IEND,
// scanlines filtre 0, RGBA 8 bits. Seuls node:zlib, node:fs, node:path, node:url.

import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

// ---------- CRC32 (table + fonction) ----------
const CRC_TABLE = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

// ---------- Chunks PNG ----------
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const typeBuf = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])));
  return Buffer.concat([len, typeBuf, data, crc]);
}

function encodePng(width, height, rgba) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // profondeur de bits
  ihdr[9] = 6; // type de couleur : RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filtre
  ihdr[12] = 0; // entrelacement
  // Scanlines : chaque ligne précédée de l'octet de filtre 0 (aucun filtre).
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    const row = y * (width * 4 + 1);
    raw[row] = 0;
    rgba.copy(raw, row + 1, y * width * 4, (y + 1) * width * 4);
  }
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------- Dessin de l'icône (remplissage pixel par pixel) ----------
// Carré bleu #0071e3 ; pivot blanc en haut au centre (50 %, 22 %) ;
// tige blanche vers le boulet ; boulet = disque blanc en bas à droite ;
// arc orange #ff9f0a (couleur Ep) autour du pivot.
const BG = [0x00, 0x71, 0xe3];
const WHITE = [0xff, 0xff, 0xff];
const ORANGE = [0xff, 0x9f, 0x0a];

function makeIcon(N) {
  const px = Buffer.alloc(N * N * 4);
  const pivot = { x: 0.5 * N, y: 0.22 * N, r: 0.055 * N };
  const bob = { x: 0.72 * N, y: 0.74 * N, r: 0.14 * N };
  const rodR = 0.035 * N;
  const arcR = 0.42 * N;
  const arcW = 0.045 * N;
  const a1 = (5 * Math.PI) / 180; // angles écran (y vers le bas), arc symétrique sous le pivot
  const a2 = (125 * Math.PI) / 180;
  const dx = bob.x - pivot.x;
  const dy = bob.y - pivot.y;
  const len2 = dx * dx + dy * dy;

  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const cx = x + 0.5;
      const cy = y + 0.5;
      let c = BG;
      // Tige : distance du point au segment pivot→boulet.
      const t = Math.max(0, Math.min(1, ((cx - pivot.x) * dx + (cy - pivot.y) * dy) / len2));
      const sx = pivot.x + t * dx - cx;
      const sy = pivot.y + t * dy - cy;
      if (sx * sx + sy * sy <= rodR * rodR) c = WHITE;
      // Boulet : disque blanc.
      const bx = cx - bob.x;
      const by = cy - bob.y;
      if (bx * bx + by * by <= bob.r * bob.r) c = WHITE;
      // Pivot : disque blanc.
      const pvx = cx - pivot.x;
      const pvy = cy - pivot.y;
      if (pvx * pvx + pvy * pvy <= pivot.r * pivot.r) c = WHITE;
      // Arc orange autour du pivot (dessiné en dernier, au-dessus de la tige).
      const d = Math.sqrt(pvx * pvx + pvy * pvy);
      const a = Math.atan2(pvy, pvx);
      if (d >= arcR - arcW / 2 && d <= arcR + arcW / 2 && a >= a1 && a <= a2) c = ORANGE;
      const i = (y * N + x) * 4;
      px[i] = c[0];
      px[i + 1] = c[1];
      px[i + 2] = c[2];
      px[i + 3] = 255;
    }
  }
  return px;
}

// ---------- Sorties ----------
const targets = [
  ['icons/icon-192.png', 192],
  ['icons/icon-512.png', 512],
  ['icons/apple-touch-icon.png', 180],
];

for (const [rel, N] of targets) {
  const out = join(ROOT, rel);
  mkdirSync(dirname(out), { recursive: true });
  const png = encodePng(N, N, makeIcon(N));
  writeFileSync(out, png);
  console.log(`${rel}  ${png.length} octets  (${N}x${N})`);
}
