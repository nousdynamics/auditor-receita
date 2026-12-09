/** Reduz os originais de /media-src para no máximo 2400 px (JPEG mozjpeg q84), preservando PNGs com transparência. */
import sharp from "sharp";
import { readdirSync, statSync, writeFileSync, readFileSync } from "node:fs";
sharp.cache(false);
import { join } from "node:path";

let before = 0, after = 0;
for (const d of readdirSync("media-src", { withFileTypes: true, recursive: true })) {
  if (!d.isFile() || !/\.(jpe?g|png)$/i.test(d.name)) continue;
  const f = join(d.parentPath, d.name);
  const size = statSync(f).size;
  before += size;
  const input = readFileSync(f);
  const meta = await sharp(input).metadata();
  const big = Math.max(meta.width ?? 0, meta.height ?? 0) > 2400;
  if (/\.jpe?g$/i.test(f) && (big || size > 600_000)) {
    const buf = await sharp(input, { failOn: "none" }).rotate().resize(2400, 2400, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 84, mozjpeg: true }).toBuffer();
    if (buf.length < size) writeFileSync(f, buf);
  } else if (/\.png$/i.test(f) && big) {
    const buf = await sharp(input).resize(2400, 2400, { fit: "inside" }).png({ compressionLevel: 9 }).toBuffer();
    if (buf.length < size) writeFileSync(f, buf);
  }
  after += statSync(f).size;
}
console.log(`media-src: ${(before / 1048576).toFixed(1)} MB -> ${(after / 1048576).toFixed(1)} MB`);
