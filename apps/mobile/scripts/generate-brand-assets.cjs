// Run from the repository root with node apps/mobile/scripts/generate-brand-assets.cjs.
const fs = require('node:fs/promises');
const path = require('node:path');
const sharp = require('sharp');

const assets = path.resolve(__dirname, '../assets/images');
const svg = path.join(assets, 'studio-mark.svg');
const ivory = '#F8F6F1';
const rosewood = '#8C5851';
const webApp = path.resolve(__dirname, '../../web/src/app');
const webPublic = path.resolve(__dirname, '../../web/public');

async function render(name, size, fraction, foreground, background) {
  const markSize = Math.round(size * fraction);
  const tinted = (await fs.readFile(svg, 'utf8')).replaceAll('#ffffff', foreground);
  const mark = await sharp(Buffer.from(tinted)).resize(markSize, markSize).png().toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background } })
    .composite([{ input: mark, gravity: 'centre' }])
    .png().toFile(path.join(assets, name));
}

async function main() {
  await render('icon.png', 1024, 0.78, ivory, rosewood);
  await render('android-icon-foreground.png', 1024, 0.64, ivory, { r: 0, g: 0, b: 0, alpha: 0 });
  await render('android-icon-monochrome.png', 1024, 0.64, '#FFFFFF', { r: 0, g: 0, b: 0, alpha: 0 });
  await render('splash-icon.png', 1024, 0.88, rosewood, { r: 0, g: 0, b: 0, alpha: 0 });
  await render('favicon.png', 64, 0.8, ivory, rosewood);
  await sharp({ create: { width: 1024, height: 1024, channels: 3, background: rosewood } })
    .png().toFile(path.join(assets, 'android-icon-background.png'));

  const source = (await fs.readFile(svg, 'utf8')).replaceAll('#ffffff', ivory);
  const inner = source.replace('<svg ', '<svg x="112" y="112" width="800" height="800" ');
  const webSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><rect width="1024" height="1024" fill="${rosewood}"/>${inner}</svg>`;
  await fs.writeFile(path.join(webApp, 'icon.svg'), webSvg);
  const icon = path.join(assets, 'icon.png');
  await sharp(icon).resize(180, 180).png().toFile(path.join(webApp, 'apple-icon.png'));
  for (const size of [192, 512]) {
    await sharp(icon).resize(size, size).png().toFile(path.join(webPublic, `studio-icon-${size}.png`));
  }
  const png = await sharp(icon).resize(256, 256).png().toBuffer();
  const header = Buffer.alloc(22);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(1, 4);
  header.writeUInt16LE(1, 10);
  header.writeUInt16LE(32, 12);
  header.writeUInt32LE(png.length, 14);
  header.writeUInt32LE(22, 18);
  await fs.writeFile(path.join(webApp, 'favicon.ico'), Buffer.concat([header, png]));
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
