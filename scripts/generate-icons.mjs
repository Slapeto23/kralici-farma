import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "icons");
mkdirSync(root, { recursive: true });

function crc32(buf) {
  let c = ~0;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  return ~c >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

function png(size, maskable) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const cx = size / 2;
  const cy = size / 2;
  const pad = maskable ? size * 0.18 : size * 0.06;
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const i = y * (size * 4 + 1) + 1 + x * 4;
      const nx = (x - cx) / (size / 2);
      const ny = (y - cy) / (size / 2);
      let r = 244, g = 230, b = 212, a = 255;
      const inRound = Math.abs(nx) < 0.92 && Math.abs(ny) < 0.92;
      if (!maskable && !inRound) a = 0;
      const px = (x - pad) / (size - pad * 2);
      const py = (y - pad) / (size - pad * 2);
      const earL = ((px - 0.36) ** 2) / 0.012 + ((py - 0.30) ** 2) / 0.07 < 1;
      const earR = ((px - 0.64) ** 2) / 0.012 + ((py - 0.30) ** 2) / 0.07 < 1;
      const head = ((px - 0.5) ** 2) / 0.055 + ((py - 0.48) ** 2) / 0.05 < 1;
      const body = ((px - 0.5) ** 2) / 0.08 + ((py - 0.68) ** 2) / 0.045 < 1;
      const eyeL = ((px - 0.43) ** 2) / 0.0016 + ((py - 0.46) ** 2) / 0.0016 < 1;
      const eyeR = ((px - 0.57) ** 2) / 0.0016 + ((py - 0.46) ** 2) / 0.0016 < 1;
      const nose = ((px - 0.5) ** 2) / 0.0012 + ((py - 0.53) ** 2) / 0.0007 < 1;
      if (earL || earR) { r = 201; g = 176; b = 154; }
      if (head || body) { r = 247; g = 239; b = 228; }
      if (eyeL || eyeR) { r = 90; g = 58; b = 40; }
      if (nose) { r = 224; g = 137; b = 144; }
      raw[i] = r; raw[i + 1] = g; raw[i + 2] = b; raw[i + 3] = a;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6;
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([sig, chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}

writeFileSync(join(root, "icon-192.png"), png(192, false));
writeFileSync(join(root, "icon-512.png"), png(512, false));
writeFileSync(join(root, "icon-192-maskable.png"), png(192, true));
writeFileSync(join(root, "icon-512-maskable.png"), png(512, true));
console.log("Ikony zapsány do public/icons");
