// Régénère app/favicon.ico et app/apple-icon.png à partir de app/icon.svg.
// Usage : node scripts/build-icons.mjs
import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const svg = await readFile("app/icon.svg");
// Le .ico exige une image avec canal alpha, même si elle est opaque.
const png = (size) => sharp(svg, { density: 300 }).resize(size, size).ensureAlpha().png().toBuffer();

await writeFile("app/apple-icon.png", await png(180));

// Un .ico peut contenir directement un PNG : en-tête (6 octets), entrée (16 octets), image.
const image = await png(32);
const header = Buffer.alloc(22);
header.writeUInt16LE(1, 2); // type icône
header.writeUInt16LE(1, 4); // une image
header.writeUInt8(32, 6); // largeur
header.writeUInt8(32, 7); // hauteur
header.writeUInt16LE(1, 10); // plans
header.writeUInt16LE(32, 12); // bits par pixel
header.writeUInt32LE(image.length, 14);
header.writeUInt32LE(22, 18); // position de l'image
await writeFile("app/favicon.ico", Buffer.concat([header, image]));
console.log("favicon.ico et apple-icon.png régénérés");
