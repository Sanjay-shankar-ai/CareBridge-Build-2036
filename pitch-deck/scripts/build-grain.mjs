import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outCss = path.resolve(__dirname, '..', 'src', 'index.css');

const w = 64;
const h = 64;
const rows = [];
let seed = 4242;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

for (let y = 0; y < h; y += 1) {
  const row = Buffer.alloc(1 + w * 2);
  row[0] = 0;
  for (let x = 0; x < w; x += 1) {
    row[1 + x * 2] = rnd() < 0.5 ? 43 : 230;
    row[2 + x * 2] = Math.floor(rnd() * 64);
  }
  rows.push(row);
}

const raw = Buffer.concat(rows);
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n += 1) {
  let c = n;
  for (let k = 0; k < 8; k += 1) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = crcTable[(c ^ buf[i]) & 255] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const tb = Buffer.from(type);
  const cb = Buffer.alloc(4);
  cb.writeUInt32BE(crc32(Buffer.concat([tb, data])), 0);
  return Buffer.concat([len, tb, data, cb]);
};

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(w, 0);
ihdr.writeUInt32BE(h, 4);
ihdr[8] = 8;
ihdr[9] = 4; // grayscale + alpha

const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', ihdr),
  chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
]);

const b64 = png.toString('base64');

const css = `@import "tailwindcss";

@layer base {
  * {
    box-sizing: border-box;
  }

  html,
  body {
    margin: 0;
    padding: 0;
    background-color: #F6F1E4;
    color: #2B2A26;
    font-family: "DM Sans", "Noto Sans Tamil", "Noto Sans Devanagari", "Noto Sans Telugu", system-ui, sans-serif;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    text-rendering: optimizeLegibility;
  }
}

.font-serif-display {
  font-family: "Fraunces", Georgia, "Times New Roman", serif;
  letter-spacing: -0.02em;
  line-height: 1.05;
  padding-bottom: 0.08em;
  text-wrap: balance;
}

.font-tamil {
  font-family: "Noto Sans Tamil", "DM Sans", sans-serif;
}

.font-hindi {
  font-family: "Noto Sans Devanagari", "DM Sans", sans-serif;
}

.font-telugu {
  font-family: "Noto Sans Telugu", "DM Sans", sans-serif;
}

/* Fine editorial paper grain overlay (tiny tiled background texture, zero <img> tags) */
.deck-grain {
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0.22;
  background-image: url("data:image/png;base64,${b64}");
  background-repeat: repeat;
  background-size: 128px 128px;
  z-index: 40;
}

@page {
  size: 1920px 1080px;
  margin: 0;
}

@media print {
  html,
  body {
    width: 1920px;
    margin: 0;
    padding: 0;
    background: #F6F1E4 !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }

  .print-slide-page {
    width: 1920px;
    height: 1080px;
    overflow: hidden;
    page-break-after: always;
    break-after: page;
    page-break-inside: avoid;
    break-inside: avoid;
  }

  .print-slide-page:last-child {
    page-break-after: auto;
    break-after: auto;
  }
}
`;

fs.writeFileSync(outCss, css, 'utf8');
console.log(`[build-grain] Wrote src/index.css (tile: ${png.length} bytes)`);
