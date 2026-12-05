import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve(import.meta.dirname, "../..");
const SOURCE = path.join(ROOT, "public/RIWAAZLogo.png");
const OUT = path.join(ROOT, "public/images/brand");
const PAD = 24;

// The supplied artwork is a single black lockup on white. These boxes are the
// measured ink bounds from the source, with a small visual padding.
const boxes = {
  lockup: { left: 190 - PAD, top: 127 - PAD, width: 1160 + PAD * 2, height: 743 + PAD * 2 },
  wordmark: { left: 190 - PAD, top: 643 - PAD, width: 1160 + PAD * 2, height: 227 + PAD * 2 },
  emblem: { left: 503 - PAD, top: 127 - PAD, width: 526 + PAD * 2, height: 478 + PAD * 2 },
};

fs.mkdirSync(OUT, { recursive: true });

async function makeTransparent(box, color) {
  const { data, info } = await sharp(SOURCE)
    .extract(box)
    .grayscale()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const rgba = Buffer.alloc(info.width * info.height * 4);
  for (let i = 0; i < data.length; i++) {
    const value = data[i];
    const rawAlpha = 255 - value;
    const alpha = rawAlpha < 8 ? 0 : rawAlpha > 247 ? 255 : rawAlpha;
    const offset = i * 4;
    rgba[offset] = color;
    rgba[offset + 1] = color;
    rgba[offset + 2] = color;
    rgba[offset + 3] = alpha;
  }

  return sharp(rgba, {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .png({ compressionLevel: 9 })
    .toBuffer();
}

async function writeSet() {
  const dims = {};

  for (const [name, box] of Object.entries(boxes)) {
    const black = await makeTransparent(box, 0);
    const white = await makeTransparent(box, 255);
    const blackName = `riwaaz-${name}-black.png`;
    const whiteName = `riwaaz-${name}-white.png`;

    await sharp(black).toFile(path.join(OUT, blackName));
    await sharp(white).toFile(path.join(OUT, whiteName));

    const meta = await sharp(black).metadata();
    dims[name] = { width: meta.width, height: meta.height };
  }

  // Favicon: black emblem on a warm cream tile.
  const emblem = await makeTransparent(boxes.emblem, 0);
  const emblemMeta = await sharp(emblem).metadata();
  const targetWidth = 400;
  const targetHeight = Math.round((emblemMeta.height / emblemMeta.width) * targetWidth);
  const resizedEmblem = await sharp(emblem).resize({ width: targetWidth }).toBuffer();
  const favicon = await sharp({
    create: {
      width: 512,
      height: 512,
      channels: 4,
      background: "#FBF7F0",
    },
  })
    .composite([
      {
        input: resizedEmblem,
        left: Math.round((512 - targetWidth) / 2),
        top: Math.round((512 - targetHeight) / 2),
      },
    ])
    .png({ compressionLevel: 9 })
    .toBuffer();

  await sharp(favicon).toFile(path.join(OUT, "favicon.png"));
  await sharp(favicon).toFile(path.join(ROOT, "src/app/icon.png"));

  fs.writeFileSync(
    path.join(ROOT, "scripts/logo/logo-manifest.json"),
    JSON.stringify(
      {
        source: "public/RIWAAZLogo.png",
        note: "Exact supplied artwork, white background removed with a luminance alpha matte.",
        variants: dims,
      },
      null,
      2,
    ) + "\n",
  );

  console.log(JSON.stringify(dims, null, 2));
}

writeSet().catch((error) => {
  console.error(error);
  process.exit(1);
});
