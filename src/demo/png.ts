import { deflateSync } from "node:zlib";

/** Vygeneruje jednoduchý PNG (měkký přechod s „flekem“) – ukázková fotka bez cizích dat. */
export function demoPhoto(seed: number, w = 480, h = 360): Buffer {
  const rand = (n: number) => {
    const x = Math.sin(seed * 9301 + n * 49297) * 233280;
    return x - Math.floor(x);
  };
  const base = [170 + rand(1) * 50, 150 + rand(2) * 50, 120 + rand(3) * 50];
  const cx = w * (0.3 + rand(4) * 0.4), cy = h * (0.3 + rand(5) * 0.4), r = 40 + rand(6) * 50;
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 3 + 1)] = 0;
    for (let x = 0; x < w; x++) {
      const shade = 0.85 + 0.15 * (y / h);
      const d = Math.hypot(x - cx, y - cy);
      const stain = d < r ? 0.65 + 0.35 * (d / r) : 1;
      const o = y * (w * 3 + 1) + 1 + x * 3;
      raw[o] = Math.min(255, base[0]! * shade * stain);
      raw[o + 1] = Math.min(255, base[1]! * shade * stain);
      raw[o + 2] = Math.min(255, base[2]! * shade * stain * 0.95);
    }
  }
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(td) >>> 0);
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}

let table: number[] | null = null;
function crc32(buf: Buffer) {
  table ??= Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  let c = 0xffffffff;
  for (const b of buf) c = table[(c ^ b) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
