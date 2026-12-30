import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(here, '../public');
const iconsDir = path.join(publicDir, 'icons');
await mkdir(iconsDir, { recursive: true });

const DEFS = `
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#7C5CFF"/>
      <stop offset="0.55" stop-color="#5B3FD6"/>
      <stop offset="1" stop-color="#2B1B5E"/>
    </linearGradient>
  </defs>`;

const MONOGRAM = `
  <g fill="none" stroke="#FFF6EA" stroke-width="30" stroke-linecap="round" stroke-linejoin="round">
    <path d="M82 300V190l62 60 62-60v110"/>
    <path d="M262 300V190h30a55 55 0 0 1 0 110h-30z"/>
    <path d="M386 300V190h28a36 36 0 0 1 0 72h-28"/>
    <path d="M406 262l34 38"/>
  </g>
  <path fill="#FF8A66" d="M428 96l7 20 20 7-20 7-7 20-7-20-20-7 20-7z"/>`;

function roundedSvg(size) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
    ${DEFS}
    <rect width="512" height="512" rx="124" fill="url(#g)"/>
    <circle cx="128" cy="84" r="180" fill="#ffffff" opacity="0.08"/>
    ${MONOGRAM}
  </svg>`;
}

function fullSvg(size, scale) {
  const offset = 256 * (1 - scale);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
    ${DEFS}
    <rect width="512" height="512" fill="url(#g)"/>
    <circle cx="128" cy="84" r="180" fill="#ffffff" opacity="0.08"/>
    <g transform="translate(${offset} ${offset}) scale(${scale})">${MONOGRAM}</g>
  </svg>`;
}

async function render(svg, outPath, size) {
  await sharp(Buffer.from(svg)).resize(size, size).png().toFile(outPath);
  console.log('wrote', path.relative(publicDir, outPath));
}

await render(roundedSvg(192), path.join(iconsDir, 'icon-192.png'), 192);
await render(roundedSvg(512), path.join(iconsDir, 'icon-512.png'), 512);
await render(fullSvg(512, 0.7), path.join(iconsDir, 'icon-maskable-512.png'), 512);
await render(fullSvg(180, 0.84), path.join(iconsDir, 'apple-touch-icon.png'), 180);
await writeFile(path.join(publicDir, 'favicon.svg'), roundedSvg(64));
console.log('wrote favicon.svg');
