/**
 * Pipeline de mídia: converte as imagens de /media-src em AVIF + WebP responsivos,
 * gera imagens Open Graph (1200×630), pôster e versões web do vídeo (MP4 H.264 + WebM VP9)
 * e grava content/media-manifest.json para o build.
 *
 * Incremental: só reprocessa o que ainda não existe em /public/media.
 */
import sharp from "sharp";
import { readFileSync, writeFileSync, existsSync, mkdirSync, statSync, readdirSync } from "node:fs";
import { dirname, join, extname } from "node:path";
import { execFileSync } from "node:child_process";

sharp.concurrency(4);
sharp.cache(false);

const SRC = "media-src";
const OUT = "public/media";
const MANIFEST = "content/media-manifest.json";
const WIDTHS = [480, 800, 1200, 1600, 2000];

type Entry = {
  type: "image" | "video";
  w: number;
  h: number;
  widths: number[];
  base: string; // /media/2019/10/arquivo
  alpha: boolean;
  color: string;
  og?: string;
  poster?: string;
  sources?: { src: string; type: string }[];
};

const used: string[] = JSON.parse(readFileSync("content/media-used.json", "utf8"));
const manifest: Record<string, Entry> = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, "utf8")) : {};

const slugify = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-zA-Z0-9/._-]+/g, "-").replace(/-+/g, "-").toLowerCase();

const toHex = (c: { r: number; g: number; b: number }) =>
  "#" + [c.r, c.g, c.b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");

async function processImage(key: string): Promise<Entry> {
  const input = join(SRC, key);
  const baseRel = slugify(key.replace(extname(key), ""));
  const outBase = join(OUT, baseRel);
  mkdirSync(dirname(outBase), { recursive: true });

  const img = sharp(input, { failOn: "none" }).rotate();
  const meta = await img.metadata();
  const oriented = (meta.orientation ?? 1) >= 5;
  const W = (oriented ? meta.height : meta.width) ?? 0;
  const H = (oriented ? meta.width : meta.height) ?? 0;
  const alpha = !!meta.hasAlpha && (await sharp(input).stats()).isOpaque === false;
  const stats = await sharp(input).resize(32, 32, { fit: "inside" }).stats();
  const color = toHex(stats.dominant);

  const isLogo = /logo|icon|google\.png|uber\.png|tembici|sebrae/i.test(key);
  let widths = (isLogo ? [160, 320, 480] : WIDTHS).filter((w) => w < W);
  widths.push(Math.min(W, isLogo ? 480 : 2400));
  widths = [...new Set(widths)].sort((a, b) => a - b);

  for (const w of widths) {
    const avif = `${outBase}-${w}.avif`;
    const webp = `${outBase}-${w}.webp`;
    const pipeline = () => sharp(input, { failOn: "none" }).rotate().resize({ width: w, withoutEnlargement: true });
    if (!existsSync(webp)) await pipeline().webp({ quality: alpha ? 90 : 72, effort: 5, alphaQuality: 90 }).toFile(webp);
    if (!existsSync(avif)) await pipeline().avif({ quality: alpha ? 70 : 50, effort: 4 }).toFile(avif);
  }

  let og: string | undefined;
  if (!isLogo && W >= 600) {
    const ogFile = join(OUT, "og", baseRel.replace(/\//g, "-") + ".jpg");
    mkdirSync(dirname(ogFile), { recursive: true });
    if (!existsSync(ogFile))
      await sharp(input, { failOn: "none" }).rotate().resize(1200, 630, { fit: "cover", position: "attention" })
        .flatten({ background: "#1b244f" }).jpeg({ quality: 78, mozjpeg: true }).toFile(ogFile);
    og = "/" + ogFile.replace(/\\/g, "/").replace(/^public\//, "");
  }

  return { type: "image", w: W, h: H, widths, base: "/" + outBase.replace(/\\/g, "/").replace(/^public\//, ""), alpha, color, og };
}

function processVideo(key: string): Entry {
  const input = join(SRC, key);
  const baseRel = slugify(key.replace(extname(key), ""));
  const outBase = join(OUT, baseRel);
  mkdirSync(dirname(outBase), { recursive: true });
  const probe = execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", input]).toString().trim();
  const [w0, h0] = probe.split(",").map(Number);
  const scale = "scale='min(1280,iw)':-2";
  const mp4 = `${outBase}.mp4`;
  const webm = `${outBase}.webm`;
  const poster = `${outBase}-poster.jpg`;
  if (!existsSync(mp4))
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", input, "-vf", scale, "-c:v", "libx264", "-preset", "slow", "-crf", "27", "-profile:v", "high", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-c:a", "aac", "-b:a", "96k", mp4]);
  if (!existsSync(webm))
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", input, "-vf", scale, "-c:v", "libvpx-vp9", "-crf", "36", "-b:v", "0", "-row-mt", "1", "-c:a", "libopus", "-b:a", "80k", webm]);
  if (!existsSync(poster))
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", "1.2", "-i", input, "-frames:v", "1", "-vf", scale, "-q:v", "4", poster]);
  const posterKey = key.replace(extname(key), "-poster.jpg");
  return {
    type: "video", w: w0, h: h0, widths: [], alpha: false, color: "#1b244f",
    base: "/" + outBase.replace(/\\/g, "/").replace(/^public\//, ""),
    poster: posterKey,
    sources: [
      { src: "/" + webm.replace(/\\/g, "/").replace(/^public\//, ""), type: "video/webm" },
      { src: "/" + mp4.replace(/\\/g, "/").replace(/^public\//, ""), type: "video/mp4" },
    ],
  };
}

let inBytes = 0;
const t0 = Date.now();
const queue = [...used];
async function worker() {
  for (let key = queue.shift(); key; key = queue.shift()) {
    const file = join(SRC, key);
    if (!existsSync(file)) { console.warn("! ausente", key); continue; }
    inBytes += statSync(file).size;
    try {
      if (/\.(mp4|mov|webm)$/i.test(key)) {
        manifest[key] = processVideo(key);
        // pôster do vídeo vira uma imagem comum do manifesto
        const posterSrc = join(OUT, slugify(key.replace(extname(key), "")) + "-poster.jpg");
        const posterKey = manifest[key].poster!;
        mkdirSync(dirname(join(SRC, posterKey)), { recursive: true });
        if (!existsSync(join(SRC, posterKey))) writeFileSync(join(SRC, posterKey), readFileSync(posterSrc));
        manifest[posterKey] = await processImage(posterKey);
      } else {
        manifest[key] = await processImage(key);
      }
      process.stdout.write(".");
    } catch (e) {
      console.error("\n✗", key, (e as Error).message);
    }
  }
}
await Promise.all([worker(), worker(), worker()]);

// favicon e ícones a partir do ícone original do site (512×512)
const favSrc = readFileSync(join(SRC, "2018/06/cropped-icone-site-auditoriosrecife.jpg"));
await sharp(favSrc).resize(180, 180).png().toFile("public/apple-touch-icon.png");
await sharp(favSrc).resize(192, 192).png().toFile("public/icon-192.png");
await sharp(favSrc).resize(512, 512).png().toFile("public/icon-512.png");
const png32 = await sharp(favSrc).resize(32, 32).png().toBuffer();
// ICO contendo um PNG 32×32
const ico = Buffer.alloc(22);
ico.writeUInt16LE(0, 0); ico.writeUInt16LE(1, 2); ico.writeUInt16LE(1, 4);
ico.writeUInt8(32, 6); ico.writeUInt8(32, 7); ico.writeUInt8(0, 8); ico.writeUInt8(0, 9);
ico.writeUInt16LE(1, 10); ico.writeUInt16LE(32, 12); ico.writeUInt32LE(png32.length, 14); ico.writeUInt32LE(22, 18);
writeFileSync("public/favicon.ico", Buffer.concat([ico, png32]));

writeFileSync(MANIFEST, JSON.stringify(manifest, null, 1) + "\n");
let outBytes = 0;
for (const d of readdirSync(OUT, { withFileTypes: true, recursive: true })) {
  if (d.isFile()) outBytes += statSync(join(d.parentPath, d.name)).size;
}
const mb = (b: number) => (b / 1048576).toFixed(1) + " MB";
console.log(`
✓ ${Object.keys(manifest).length} mídias em ${((Date.now() - t0) / 1000).toFixed(1)}s — origem processada ${mb(inBytes)}, saída total ${mb(outBytes)}`);
