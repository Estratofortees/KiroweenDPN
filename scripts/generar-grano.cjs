// Genera public/figma/texturas/grano.png: ruido en tonos marrones con alfa bajo, de 128×128, que encaja en mosaico.
// Es la única textura de papel: no se usa feTurbulence. Semilla fija, así que el resultado es reproducible.
const zlib = require("zlib");
const fs = require("fs");
const N = 128;
let s = 1929;
const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const raw = Buffer.alloc((N * 4 + 1) * N);
for (let y = 0; y < N; y++) {
  raw[y * (N * 4 + 1)] = 0;
  for (let x = 0; x < N; x++) {
    const o = y * (N * 4 + 1) + 1 + x * 4;
    const claro = rnd() > 0.5;
    const v = claro ? 255 : 60;
    raw[o] = v; raw[o + 1] = claro ? 245 : 40; raw[o + 2] = claro ? 220 : 20;
    raw[o + 3] = Math.floor(4 + rnd() * 12);
  }
}
const crc = (b) => { let c, t = []; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  let r = 0xffffffff; for (const x of b) r = t[(r ^ x) & 255] ^ (r >>> 8); return (r ^ 0xffffffff) >>> 0; };
const chunk = (tipo, datos) => { const l = Buffer.alloc(4); l.writeUInt32BE(datos.length); const td = Buffer.concat([Buffer.from(tipo), datos]);
  const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(N, 0); ihdr.writeUInt32BE(N, 4); ihdr[8] = 8; ihdr[9] = 6;
fs.writeFileSync("public/figma/texturas/grano.png", Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]));
