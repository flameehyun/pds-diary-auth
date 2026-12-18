// 폰 홈 화면 아이콘(PWA) 만들기: public/favicon.svg 로고를 밝은 바탕 가운데에 놓고 PNG로 저장합니다.
// 실행: node scripts/make-icons.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';

const logo = readFileSync(new URL('../public/favicon.svg', import.meta.url), 'utf8')
  .replace(/<svg[^>]*>/, '')
  .replace('</svg>', '');
// 가장자리 20%는 비워 둡니다(안드로이드가 동그랗게 잘라도 로고가 남도록).
const square = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <rect width="100" height="100" fill="#eef3fa"/>
  <g transform="translate(20 20) scale(1.5)">${logo}</g>
</svg>`;
for (const size of [192, 512]) {
  const png = new Resvg(square, { fitTo: { mode: 'width', value: size } }).render().asPng();
  writeFileSync(new URL(`../public/icon-${size}.png`, import.meta.url), png);
}
writeFileSync(
  new URL('../public/apple-touch-icon.png', import.meta.url),
  new Resvg(square, { fitTo: { mode: 'width', value: 180 } }).render().asPng(),
);
console.log('icons ok');
