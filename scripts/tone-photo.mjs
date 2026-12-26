// Brings a photograph into the site with the Up North look: quieter colour, slightly cool, and no violet anywhere.
// Usage: npm run photo -- <file> <name> [--focus "50% 60%"] [--alt "What it shows"]
import sharp from 'sharp'; import fs from 'node:fs';
const [src, name, ...rest] = process.argv.slice(2);
const flag = (k) => (rest.includes(k) ? rest[rest.indexOf(k) + 1] : undefined);
if (!src || !/^[a-z0-9-]+$/.test(name ?? '')) { console.log('Usage: npm run photo -- <file> <name-in-lower-case> --alt "What it shows"'); process.exit(1); }
const list = JSON.parse(fs.readFileSync('src/data/photos.json', 'utf8'));
const alt = flag('--alt') ?? list[name]?.alt; if (!alt) { console.log('Add --alt "What the photo shows", in one plain sentence.'); process.exit(1); }
const { data, info } = await sharp(src).rotate().toColourspace('srgb').resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
for (let i = 0; i < data.length; i += 3) {
  let r = data[i], g = data[i + 1], b = data[i + 2];
  const grey = 0.299 * r + 0.587 * g + 0.114 * b, max = Math.max(r, g, b), min = Math.min(r, g, b);
  let keep = 0.67;
  // blue past cyan-blue, violet and magenta fall back to neutral grey
  if (b === max && max > min && b > g) { const violet = (r - g) / (max - min); keep *= Math.max(0, Math.min(1, 0.55 - violet * 1.6)); }
  else if (r === max && b > g) keep *= Math.max(0, 1 - ((b - g) / (max - min || 1)) * 2);
  r = grey + (r - grey) * keep; g = grey + (g - grey) * keep; b = grey + (b - grey) * keep;
  data[i] = r * 0.985; data[i + 1] = g; data[i + 2] = Math.min(255, b * 1.008);
}
await sharp(data, { raw: info }).jpeg({ quality: 88, mozjpeg: true }).toFile(`src/assets/photos/${name}.jpg`);
list[name] = { ...list[name], alt, ...(flag('--focus') ? { focus: flag('--focus') } : {}) };
fs.writeFileSync('src/data/photos.json', `{\n${Object.entries(list).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n}\n`);
console.log(`Saved src/assets/photos/${name}.jpg, ${info.width} x ${info.height}.${Math.max(info.width, info.height) < 1600 ? ' Too small for a full-screen photo: use it in a card, or find the original.' : ''}`);
