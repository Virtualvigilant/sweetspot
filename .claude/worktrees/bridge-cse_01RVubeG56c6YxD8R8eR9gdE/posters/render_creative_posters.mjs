import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');
const publicDir = path.join(projectRoot, 'public');
const outDir = __dirname;

const require = createRequire(import.meta.url);
const QRCode = require(path.resolve(projectRoot, '..', 'storage', 'node_modules', 'qrcode'));

const SITE_URL = 'https://sweetspot-ke.vercel.app/';
const DISPLAY_URL = 'sweetspot-ke.vercel.app';
const WHATSAPP_DISPLAY = '0701 502 683';

const qrSvg = await QRCode.toString(SITE_URL, {
  type: 'svg',
  margin: 1,
  errorCorrectionLevel: 'M',
  color: {
    dark: '#190F0B',
    light: '#FFFDF9',
  },
});

function toDataUri(relPath, mime = 'image/jpeg') {
  const full = path.join(publicDir, relPath);
  const buf = fs.readFileSync(full);
  return `data:${mime};base64,${buf.toString('base64')}`;
}

const imgs = {
  badge: toDataUri('textures/front_badge.png', 'image/png'),
  quartet: toDataUri('images/brand/four-signature-lineup.jpg'),
  strawberry: toDataUri('images/brand/strawberry-cheesecake-solo.jpg'),
  oreo: toDataUri('images/brand/oreo-fudge-solo.jpg'),
  cocktail: toDataUri('images/editorial/fruit-cocktail-special.jpg'),
  caramel: toDataUri('images/editorial/nutty-caramel-cake-cup.jpg'),
  carrier: toDataUri('images/brand/four-pack-carrier.jpg'),
  scoop: toDataUri('images/brand/spoon-indulge-scoop.jpg'),
};

const TASTING_MENU = [
  { name: 'Classic Mixed Fruit Cup', note: 'Mango, pineapple, banana & raw honey', price: '150' },
  { name: 'Vanilla Sponge Mini', note: 'Warm sponge cubes, crumb & velvet cream', price: '150' },
  { name: 'Orchard Kiwi & Granola', note: 'Greek yogurt, kiwi & toasted almonds', price: '200' },
  { name: 'Passionfruit Gold Parfait', note: 'Rift Valley passion curd & vanilla mousse', price: '250' },
  { name: 'Espresso Tiramisu Cup', note: 'Kenyan AA espresso, mascarpone & cocoa', price: '320' },
  { name: 'Royal Mango & Pistachio', note: 'Mango velouté, fresh berries & pistachios', price: '350' },
];

function buildCreativeHtml(theme) {
  const isDark = theme === 'dark';

  const t = isDark
    ? {
        bg: 'radial-gradient(circle at 22% 18%, #2E1B14 0%, #150C09 48%, #0B0604 100%)',
        text: '#FFF8EF',
        textSoft: '#E2CEB9',
        textMuted: '#B69D85',
        gold: '#E3BE8E',
        goldBright: '#F6DCBA',
        goldDeep: '#B38652',
        ruby: '#E33654',
        watermark: 'rgba(227, 190, 142, 0.045)',
        cardSurface: 'linear-gradient(155deg, rgba(35, 22, 16, 0.94) 0%, rgba(20, 12, 9, 0.96) 100%)',
        cardBorder: 'rgba(227, 190, 142, 0.34)',
        polaroidBg: '#F9F3EA',
        polaroidText: '#1F130D',
        polaroidSub: '#7B5C47',
        shadowHeavy: '0 28px 60px rgba(0, 0, 0, 0.68)',
        shadowMid: '0 18px 40px rgba(0, 0, 0, 0.56)',
        tierBg: 'rgba(227, 190, 142, 0.10)',
        tierBorder: 'rgba(227, 190, 142, 0.34)',
        tierFeaturedBg: 'linear-gradient(135deg, #D9AF7B 0%, #F4D7B0 100%)',
        tierFeaturedText: '#1A0F0A',
        footerBg: 'rgba(13, 7, 5, 0.88)',
        footerBorder: 'rgba(227, 190, 142, 0.38)',
        stampStroke: 'rgba(227, 190, 142, 0.65)',
        dotted: 'rgba(227, 190, 142, 0.28)',
      }
    : {
        bg: 'radial-gradient(circle at 22% 14%, #FFFDF9 0%, #F6EDE1 55%, #EBDDCA 100%)',
        text: '#1D110C',
        textSoft: '#4E372A',
        textMuted: '#7E614E',
        gold: '#9B6532',
        goldBright: '#7C4B1F',
        goldDeep: '#B88450',
        ruby: '#C82240',
        watermark: 'rgba(155, 101, 50, 0.055)',
        cardSurface: 'linear-gradient(155deg, rgba(255, 252, 247, 0.96) 0%, rgba(249, 241, 230, 0.96) 100%)',
        cardBorder: 'rgba(155, 101, 50, 0.32)',
        polaroidBg: '#FFFFFF',
        polaroidText: '#1D110C',
        polaroidSub: '#7E614E',
        shadowHeavy: '0 26px 56px rgba(42, 23, 12, 0.22)',
        shadowMid: '0 16px 36px rgba(42, 23, 12, 0.16)',
        tierBg: 'rgba(155, 101, 50, 0.08)',
        tierBorder: 'rgba(155, 101, 50, 0.28)',
        tierFeaturedBg: 'linear-gradient(135deg, #24140E 0%, #3E2419 100%)',
        tierFeaturedText: '#F6DCBA',
        footerBg: '#1D110C',
        footerBorder: 'rgba(155, 101, 50, 0.45)',
        stampStroke: 'rgba(155, 101, 50, 0.58)',
        dotted: 'rgba(155, 101, 50, 0.28)',
      };

  const menuHtml = TASTING_MENU.map(
    (m) => `
    <div class="tasting-row">
      <div class="tasting-top">
        <span class="tasting-name">${m.name}</span>
        <span class="tasting-dots"></span>
        <span class="tasting-price"><small>KES</small> ${m.price}</span>
      </div>
      <div class="tasting-note">${m.note}</div>
    </div>`
  ).join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>The Sweet Spot Creative Poster — ${theme}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,400;1,600;1,700&family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,600;0,9..144,700;1,9..144,400;1,9..144,500;1,9..144,600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: 1080px;
      height: 1440px;
      overflow: hidden;
      font-family: 'Plus Jakarta Sans', sans-serif;
      -webkit-font-smoothing: antialiased;
    }

    .canvas {
      position: relative;
      width: 1080px;
      height: 1440px;
      background: ${t.bg};
      color: ${t.text};
      overflow: hidden;
    }

    /* Fine editorial paper grain */
    .grain {
      position: absolute;
      inset: 0;
      opacity: ${isDark ? '0.07' : '0.055'};
      background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 240 240' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
      pointer-events: none;
      z-index: 1;
    }

    /* Ambient warm spotlight glows */
    .glow-1 {
      position: absolute;
      width: 680px;
      height: 680px;
      top: -120px;
      left: -80px;
      background: radial-gradient(circle, rgba(227, 190, 142, ${isDark ? '0.16' : '0.24'}) 0%, transparent 66%);
      pointer-events: none;
      z-index: 1;
    }

    .glow-2 {
      position: absolute;
      width: 620px;
      height: 620px;
      bottom: 80px;
      right: -110px;
      background: radial-gradient(circle, rgba(227, 54, 84, ${isDark ? '0.11' : '0.07'}) 0%, transparent 65%);
      pointer-events: none;
      z-index: 1;
    }

    /* Subtle outer hairline margin */
    .art-border {
      position: absolute;
      inset: 24px;
      border: 1px solid ${t.cardBorder};
      border-radius: 22px;
      pointer-events: none;
      z-index: 2;
    }

    /* Giant sculptural background watermark */
    .bg-watermark {
      position: absolute;
      top: 165px;
      left: -20px;
      font-family: 'Cormorant Garamond', serif;
      font-style: italic;
      font-weight: 700;
      font-size: 270px;
      line-height: 0.85;
      color: ${t.watermark};
      letter-spacing: -0.04em;
      white-space: nowrap;
      user-select: none;
      pointer-events: none;
      z-index: 2;
    }

    /* ==================== TOP EDITORIAL MASTHEAD ==================== */
    .masthead {
      position: absolute;
      top: 44px;
      left: 54px;
      right: 54px;
      z-index: 20;
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
    }

    .title-block {
      position: relative;
    }

    .eyebrow {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      font-size: 10.5px;
      font-weight: 700;
      letter-spacing: 0.30em;
      text-transform: uppercase;
      color: ${t.gold};
      margin-bottom: 6px;
    }

    .eyebrow-dash {
      width: 28px;
      height: 1.5px;
      background: ${t.gold};
    }

    .display-title {
      font-family: 'Fraunces', serif;
      font-size: 74px;
      font-weight: 600;
      line-height: 0.92;
      letter-spacing: -0.025em;
      color: ${t.text};
    }

    .display-title .the-script {
      font-family: 'Cormorant Garamond', serif;
      font-style: italic;
      font-weight: 600;
      font-size: 46px;
      color: ${t.gold};
      vertical-align: 16px;
      margin-right: 8px;
      letter-spacing: 0.02em;
    }

    .subtitle-line {
      margin-top: 8px;
      font-family: 'Cormorant Garamond', serif;
      font-style: italic;
      font-size: 25px;
      font-weight: 500;
      color: ${t.textSoft};
      letter-spacing: 0.015em;
    }

    .masthead-right {
      position: relative;
      display: flex;
      align-items: center;
      gap: 14px;
      margin-top: 4px;
    }

    .price-banner {
      background: ${t.cardSurface};
      border: 1.5px solid ${t.cardBorder};
      border-radius: 16px;
      padding: 13px 22px 13px 24px;
      text-align: right;
      box-shadow: ${t.shadowMid};
      transform: rotate(-1.5deg);
    }

    .price-banner-kicker {
      font-size: 9.5px;
      font-weight: 700;
      letter-spacing: 0.24em;
      text-transform: uppercase;
      color: ${t.gold};
    }

    .price-banner-val {
      font-family: 'Fraunces', serif;
      font-size: 32px;
      font-weight: 700;
      line-height: 1.05;
      color: ${t.text};
      margin-top: 2px;
    }

    .price-banner-sub {
      font-size: 10.5px;
      font-weight: 600;
      color: ${t.textMuted};
      margin-top: 2px;
    }

    .official-seal {
      width: 104px;
      height: 104px;
      border-radius: 50%;
      padding: 4px;
      background: linear-gradient(135deg, ${t.goldBright}, ${t.goldDeep});
      box-shadow: ${t.shadowMid};
      transform: rotate(8deg);
      margin-left: -20px;
      z-index: 3;
    }

    .official-seal img {
      width: 100%;
      height: 100%;
      border-radius: 50%;
      object-fit: cover;
      display: block;
    }

    /* ==================== COLLAGE PIECE 1: ARCH STRAWBERRY HERO ==================== */
    .arch-card {
      position: absolute;
      top: 228px;
      left: 52px;
      width: 344px;
      height: 468px;
      border-radius: 175px 175px 22px 22px;
      overflow: hidden;
      border: 2px solid ${t.cardBorder};
      box-shadow: ${t.shadowHeavy};
      z-index: 10;
    }

    .arch-card img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center 44%;
      display: block;
    }

    .arch-scrim {
      position: absolute;
      inset: 0;
      background: linear-gradient(to top, rgba(16, 8, 6, 0.90) 0%, rgba(16, 8, 6, 0.24) 30%, transparent 55%);
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      padding: 20px 22px;
    }

    .arch-eyebrow {
      font-size: 9.5px;
      font-weight: 700;
      letter-spacing: 0.24em;
      text-transform: uppercase;
      color: #F6DCBA;
    }

    .arch-title {
      font-family: 'Fraunces', serif;
      font-size: 25px;
      font-weight: 500;
      line-height: 1.08;
      color: #FFF9F0;
      margin-top: 3px;
    }

    .arch-title em {
      font-style: italic;
      color: #F6DCBA;
    }

    /* Floating Wax/Gold Coin pinned to Arch */
    .price-coin {
      position: absolute;
      top: 248px;
      left: 332px;
      width: 104px;
      height: 104px;
      border-radius: 50%;
      background: linear-gradient(145deg, #F5D9B1 0%, #D3A46B 55%, #B58149 100%);
      color: #190F0B;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      box-shadow: 0 14px 30px rgba(0, 0, 0, 0.48), inset 0 0 0 4px rgba(25, 15, 11, 0.14);
      transform: rotate(10deg);
      z-index: 25;
      text-align: center;
    }

    .price-coin::before {
      content: '';
      position: absolute;
      inset: 6px;
      border-radius: 50%;
      border: 1px dashed rgba(25, 15, 11, 0.42);
    }

    .coin-kicker {
      font-size: 8.5px;
      font-weight: 800;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      opacity: 0.8;
    }

    .coin-val {
      font-family: 'Fraunces', serif;
      font-size: 27px;
      font-weight: 700;
      line-height: 1;
      margin-top: 2px;
    }

    .coin-unit {
      font-size: 9px;
      font-weight: 800;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      margin-top: 1px;
    }

    /* ==================== COLLAGE PIECE 2: TILTED POLAROID OREO ==================== */
    .polaroid-oreo {
      position: absolute;
      top: 184px;
      left: 426px;
      width: 288px;
      background: ${t.polaroidBg};
      padding: 11px 11px 16px;
      border-radius: 10px;
      box-shadow: ${t.shadowHeavy};
      transform: rotate(-3deg);
      z-index: 12;
    }

    .polaroid-photo {
      width: 100%;
      height: 254px;
      border-radius: 6px;
      overflow: hidden;
      position: relative;
    }

    .polaroid-photo img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center 46%;
      display: block;
    }

    .polaroid-foot {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      margin-top: 12px;
      padding: 0 4px;
    }

    .polaroid-name {
      font-family: 'Fraunces', serif;
      font-size: 18px;
      font-weight: 600;
      color: ${t.polaroidText};
      line-height: 1.1;
    }

    .polaroid-sub {
      font-size: 10.5px;
      color: ${t.polaroidSub};
      margin-top: 2px
    }

    .polaroid-price {
      font-family: 'Fraunces', serif;
      font-size: 20px;
      font-weight: 700;
      color: #9B5D27;
      white-space: nowrap;
    }

    /* ==================== COLLAGE PIECE 3: EDITORIAL CARAMEL NUT CARD ==================== */
    .caramel-card {
      position: absolute;
      top: 236px;
      left: 736px;                                         
      width: 292px;
      height: 368px;                                                                                                                                                                                                                         
      border-radius: 20px;
      overflow: hidden;
      border: 1.5px solid ${t.cardBorder};
      box-shadow: ${t.shadowHeavy};                      
      transform: rotate(2.8deg);
      z-index: 11;
    }

    .caramel-card img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center 45%;
      display: block;                                                                                                                                                                  
    }

    .caramel-overlay {
      position: absolute;
      inset: 0;
      background: linear-gradient(to top, rgba(16, 8, 5, 0.92) 0%, rgba(16, 8, 5, 0.22) 38%, transparent 62%);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 14px 16px 16px;
    }

    .reserve-tag {
      align-self: flex-end;
      background: rgba(18, 10, 7, 0.80);
      border: 1px solid rgba(246, 220, 186, 0.55);
      color: #F6DCBA;
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 0.2em;
      text-transform: uppercase;
      padding: 5px 11px;
      border-radius: 999px;
    }

    .caramel-caption-row {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 8px;
    }

    .caramel-name {
      font-family: 'Fraunces', serif;
      font-size: 19px;
      font-weight: 500;
      color: #FFF9F0;
      line-height: 1.12;
    }

    .caramel-desc {
      font-size: 10.5px;
      color: rgba(255, 244, 230, 0.8);
      margin-top: 2px;
    }

    .caramel-price-pill {
      background: linear-gradient(135deg, #F4D7B0, #D5A46A);
      color: #190F0B;
      font-weight: 800;
      font-size: 13px;
      padding: 6px 11px;
      border-radius: 10px;
      white-space: nowrap;
      flex-shrink: 0;
    }

    /* ==================== COLLAGE PIECE 4: CIRCULAR FRUIT COCKTAIL CAMEO ==================== */
    .cocktail-cameo-wrap {
      position: absolute;
      top: 526px;
      left: 316px;
      z-index: 22;
    }

    .cocktail-cameo {
      width: 212px;
      height: 212px;
      border-radius: 50%;
      padding: 6px;
      background: linear-gradient(135deg, ${t.goldBright}, ${t.goldDeep});
      box-shadow: ${t.shadowHeavy};
    }

    .cocktail-cameo-inner {
      width: 100%;
      height: 100%;
      border-radius: 50%;
      overflow: hidden;
      border: 3px solid ${isDark ? '#140C09' : '#FFFBF5'};
    }

    .cocktail-cameo-inner img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center 44%;
      display: block;
    }

    .cocktail-ribbon {
      position: absolute;
      bottom: -14px;
      left: 50%;
      transform: translateX(-50%) rotate(-2.5deg);
      background: #1A0F0B;
      border: 1.5px solid #E3BE8E;
      color: #FFF8EF;
      padding: 7px 16px;
      border-radius: 999px;
      white-space: nowrap;
      box-shadow: 0 12px 26px rgba(0, 0, 0, 0.45);
      display: flex;
      align-items: center;
      gap: 9px;
    }

    .cocktail-ribbon strong {
      font-family: 'Fraunces', serif;
      font-size: 14px;
      font-weight: 600;
    }

    .cocktail-ribbon span {
      background: #E3BE8E;
      color: #1A0F0B;
      font-size: 11px;
      font-weight: 800;
      padding: 2px 8px;
      border-radius: 999px;
    }

    /* ==================== COLLAGE PIECE 5: STAR 4-PACK PACKAGE SHOWCASE ==================== */
    .fourpack-card {
      position: absolute;
      top: 632px;
      left: 540px;
      width: 486px;
      background: ${t.cardSurface};
      border: 1.5px solid ${t.cardBorder};
      border-radius: 24px;
      padding: 16px 18px 20px;
      box-shadow: ${t.shadowHeavy};
      transform: rotate(1.5deg);
      z-index: 16;
    }

    /* Authentic Kraft Tamper Tape Accent holding the 4-Pack card */
    .kraft-tape {
      position: absolute;
      top: -17px;
      left: 50%;
      transform: translateX(-50%) rotate(-1.8deg);
      background: linear-gradient(90deg, #C7A073 0%, #DFBC92 50%, #C2996C 100%);
      color: #24150D;
      font-size: 9.5px;
      font-weight: 800;
      letter-spacing: 0.24em;
      text-transform: uppercase;
      padding: 7px 22px;
      border-radius: 4px;
      box-shadow: 0 6px 16px rgba(0, 0, 0, 0.32);
      white-space: nowrap;
      z-index: 5;
    }

    .fourpack-photo {
      width: 100%;
      height: 314px;
      border-radius: 16px;
      overflow: hidden;
      position: relative;
      border: 1px solid ${t.cardBorder};
    }

    .fourpack-photo img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center 48%;
      display: block;
    }

    .fourpack-save-badge {
      position: absolute;
      top: 12px;
      right: 12px;
      background: linear-gradient(135deg, #DF2948 0%, #B41935 100%);
      color: #FFF9F2;
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      padding: 6px 13px;
      border-radius: 999px;
      box-shadow: 0 8px 20px rgba(0, 0, 0, 0.42);
    }

    .fourpack-body {
      padding: 14px 4px 2px;
    }

    .fourpack-header {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 10px;
    }

    .fourpack-kicker {
      font-size: 9.5px;
      font-weight: 700;
      letter-spacing: 0.22em;
      text-transform: uppercase;
      color: ${t.gold};
    }

    .fourpack-title {
      font-family: 'Fraunces', serif;
      font-size: 28px;
      font-weight: 600;
      line-height: 1.08;
      color: ${t.text};
      margin-top: 3px;
    }

    .fourpack-title em {
      font-style: italic;
      color: ${t.gold};
    }

    .fourpack-desc {
      font-size: 12px;
      color: ${t.textMuted};
      margin-top: 5px;
      line-height: 1.4;
    }

    .fourpack-tiers {
      display: grid;
      grid-template-columns: 1fr 1.12fr 1fr;
      gap: 9px;
      margin-top: 14px;
    }

    .tier-box {
      background: ${t.tierBg};
      border: 1px solid ${t.tierBorder};
      border-radius: 13px;
      padding: 10px 8px;
      text-align: center;
    }

    .tier-box.featured {
      background: ${t.tierFeaturedBg};
      border-color: transparent;
      color: ${t.tierFeaturedText};
      box-shadow: 0 10px 22px rgba(0, 0, 0, 0.25);
    }

    .tier-label {
      font-size: 9.5px;
      font-weight: 700;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      opacity: 0.85;
    }

    .tier-price {
      font-family: 'Fraunces', serif;
      font-size: 21px;
      font-weight: 700;
      line-height: 1.15;
      margin-top: 3px;
    }

    .tier-price small {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 10px;
      font-weight: 700;
    }

    .tier-note {
      font-size: 9.5px;
      opacity: 0.78;
      margin-top: 2px;
    }

    /* ==================== COLLAGE PIECE 6: ARTISAN TASTING CARD ==================== */
    .tasting-card {
      position: absolute;
      top: 760px;
      left: 52px;
      width: 454px;
      background: ${t.cardSurface};
      border: 1.5px solid ${t.cardBorder};
      border-radius: 22px;
      padding: 22px 24px 18px;
      box-shadow: ${t.shadowHeavy};
      transform: rotate(-1.3deg);
      z-index: 15;
    }

    .tasting-header {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      padding-bottom: 10px;
      margin-bottom: 12px;
      border-bottom: 1px solid ${t.cardBorder};
    }

    .tasting-title {
      font-family: 'Fraunces', serif;
      font-size: 24px;
      font-weight: 600;
      color: ${t.text};
    }

    .tasting-title em {
      font-style: italic;
      color: ${t.gold};
    }

    .tasting-kicker {
      font-size: 9.5px;
      font-weight: 700;
      letter-spacing: 0.20em;
      text-transform: uppercase;
      color: ${t.gold};
    }

    .tasting-list {
      display: flex;
      flex-direction: column;
      gap: 11px;
    }

    .tasting-row {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .tasting-top {
      display: flex;
      align-items: baseline;
      gap: 8px;
    }

    .tasting-name {
      font-family: 'Fraunces', serif;
      font-size: 17px;
      font-weight: 600;
      color: ${t.text};
      white-space: nowrap;
    }

    .tasting-dots {
      flex: 1;
      border-bottom: 1.5px dotted ${t.dotted};
      transform: translateY(-4px);
    }

    .tasting-price {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 16.5px;
      font-weight: 800;
      color: ${t.goldBright};
      white-space: nowrap;
    }

    .tasting-price small {
      font-size: 10px;
      font-weight: 700;
      opacity: 0.8;
    }

    .tasting-note {
      font-size: 11.5px;
      color: ${t.textMuted};
    }

    .custom-cup-strip {
      margin-top: 14px;
      padding: 10px 13px;
      border-radius: 12px;
      background: ${t.tierBg};
      border: 1px solid ${t.tierBorder};
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .custom-cup-strip img {
      width: 50px;
      height: 44px;
      border-radius: 8px;
      object-fit: cover;
      flex-shrink: 0;
    }

    .custom-cup-strip strong {
      display: block;
      font-family: 'Fraunces', serif;
      font-size: 14.5px;
      color: ${t.text};
    }

    .custom-cup-strip span {
      font-size: 11px;
      color: ${t.textMuted};
    }

    /* ==================== DECORATIVE ROTATING STAMP & HAND-DRAWN FLOURISHES ==================== */
    .circular-stamp {
      position: absolute;
      top: 668px;
      left: 190px;
      width: 108px;
      height: 108px;
      z-index: 24;
      pointer-events: none;
    }

    .flourish-svg {
      position: absolute;
      inset: 0;
      width: 1080px;
      height: 1440px;
      pointer-events: none;
      z-index: 18;
    }

    /* ==================== BOTTOM SIGNATURE RIBBON ==================== */
    .footer-strip {
      position: absolute;
      bottom: 36px;
      left: 52px;
      right: 52px;
      height: 118px;
      background: ${t.footerBg};
      border: 1.5px solid ${t.footerBorder};
      border-radius: 18px;
      padding: 13px 18px 13px 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      color: #FFF9F0;
      box-shadow: ${t.shadowMid};
      z-index: 25;
    }

    .footer-copy {
      flex: 1;
      min-width: 0;
    }

    .footer-copy h3 {
      font-family: 'Fraunces', serif;
      font-size: 20px;
      font-weight: 500;
      color: #FFF9F0;
    }

    .footer-copy h3 em {
      font-style: italic;
      color: #F6DCBA;
    }

    .footer-zones {
      font-size: 11.5px;
      color: rgba(255, 245, 232, 0.78);
      margin-top: 3px;
    }

    .footer-meta {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.06em;
      color: #E3BE8E;
      margin-top: 5px;
    }

    .footer-actions {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-shrink: 0;
    }

    .footer-cta {
      background: linear-gradient(135deg, #D9AE78 0%, #F5DBB5 100%);
      color: #190F0B;
      border-radius: 13px;
      padding: 11px 20px;
      text-align: center;
      flex-shrink: 0;
      box-shadow: 0 10px 24px rgba(0, 0, 0, 0.35);
    }

    .footer-cta-kicker {
      font-size: 8.8px;
      font-weight: 800;
      letter-spacing: 0.20em;
      text-transform: uppercase;
      opacity: 0.82;
    }

    .footer-cta-main {
      font-family: 'Fraunces', serif;
      font-size: 23px;
      font-weight: 700;
      line-height: 1.08;
      letter-spacing: 0.01em;
      margin-top: 2px;
    }

    .footer-cta-sub {
      font-size: 10.5px;
      font-weight: 700;
      opacity: 0.86;
      margin-top: 2px;
    }

    .qr-card {
      background: #FFFDF9;
      border: 2px solid #E3BE8E;
      border-radius: 12px;
      padding: 5px 5px 4px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      box-shadow: 0 10px 24px rgba(0, 0, 0, 0.38);
      flex-shrink: 0;
    }

    .qr-svg-wrap {
      width: 72px;
      height: 72px;
      display: block;
    }

    .qr-svg-wrap svg {
      width: 100%;
      height: 100%;
      display: block;
    }

    .qr-caption {
      font-size: 7.5px;
      font-weight: 800;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      color: #190F0B;
      margin-top: 3px;
      line-height: 1;
    }
  </style>
</head>
<body>
  <div class="canvas">
    <div class="grain"></div>
    <div class="glow-1"></div>
    <div class="glow-2"></div>
    <div class="art-border"></div>
    <div class="bg-watermark">Sweet Spot</div>

    <!-- MASTHEAD -->
    <header class="masthead">
      <div class="title-block">
        <div class="eyebrow">
          <span class="eyebrow-dash"></span>
          <span>Artisanal Patisserie · Handcrafted in Nakuru</span>
        </div>
        <h1 class="display-title"><span class="the-script">the</span>SWEET SPOT</h1>
        <div class="subtitle-line">Sealed Fresh &nbsp;·&nbsp; Peel to Indulge &nbsp;·&nbsp; Six Decadent Layers</div>
      </div>

      <div class="masthead-right">
        <div class="price-banner">
          <div class="price-banner-kicker">Cups Starting From</div>
          <div class="price-banner-val">KES 150 – 350</div>
          <div class="price-banner-sub">4-Pack Boxes From KES 550</div>
        </div>
        <div class="official-seal">
          <img src="${imgs.badge}" alt="The Sweet Spot Official Seal" />
        </div>
      </div>
    </header>

    <!-- PIECE 1: SCULPTURAL ARCH HERO -->
    <div class="arch-card">
      <img src="${imgs.strawberry}" alt="Ruby Strawberry Cheesecake Cup" />
      <div class="arch-scrim">
        <span class="arch-eyebrow">House Icon · Fresh Berries</span>
        <div class="arch-title">Ruby Strawberry<br/><em>Cheesecake</em></div>
      </div>
    </div>

    <!-- FLOATING GOLD WAX COIN -->
    <div class="price-coin">
      <span class="coin-kicker">Bestseller</span>
      <span class="coin-val">250</span>
      <span class="coin-unit">KES</span>
    </div>

    <!-- PIECE 2: TILTED POLAROID OREO -->
    <div class="polaroid-oreo">
      <div class="polaroid-photo">
        <img src="${imgs.oreo}" alt="Midnight Oreo & Dark Fudge" />
      </div>
      <div class="polaroid-foot">
        <div>
          <div class="polaroid-name">Midnight Oreo</div>
          <div class="polaroid-sub">70% Dark Ganache &amp; Crunch</div>
        </div>
        <div class="polaroid-price">KES 280</div>
      </div>
    </div>

    <!-- PIECE 3: TILTED SALTED CARAMEL NUT RESERVE -->
    <div class="caramel-card">
      <img src="${imgs.caramel}" alt="Salted Caramel & Nut Reserve" />
      <div class="caramel-overlay">
        <span class="reserve-tag">★ Luxury Reserve</span>
        <div class="caramel-caption-row">
          <div>
            <div class="caramel-name">Salted Caramel<br/>&amp; Nut Cake</div>
            <div class="caramel-desc">Almonds · Pecans · Dark Sponge</div>
          </div>
          <div class="caramel-price-pill">KES 350</div>
        </div>
      </div>
    </div>

    <!-- PIECE 4: CIRCULAR JEWEL CAMEO (FRUIT COCKTAIL) -->
    <div class="cocktail-cameo-wrap">
      <div class="cocktail-cameo">
        <div class="cocktail-cameo-inner">
          <img src="${imgs.cocktail}" alt="House Layered Fruit Cocktail" />
        </div>
      </div>
      <div class="cocktail-ribbon">
        <strong>Layered Fruit Cocktail</strong>
        <span>KES 300</span>
      </div>
    </div>

    <!-- PIECE 5: STAR 4-PACK PACKAGE SHOWCASE -->
    <section class="fourpack-card">
      <div class="kraft-tape">SEALED FRESH • SHARE THE INDULGENCE</div>
      <div class="fourpack-photo">
        <img src="${imgs.carrier}" alt="The Sweet Spot 4-Pack Carrier Box" />
        <span class="fourpack-save-badge">Save 10% Bundle</span>
      </div>
      <div class="fourpack-body">
        <div class="fourpack-kicker">Gifting · Picnics · Campus Squads · Birthdays</div>
        <h2 class="fourpack-title">The <em>4-Pack</em> Carrier Box</h2>
        <p class="fourpack-desc">
          Mix any 4 creations in our signature eco-kraft handle box — each cup tamper-sealed &amp; tied with jute twine and a smooth birch spoon.
        </p>
        <div class="fourpack-tiers">
          <div class="tier-box">
            <div class="tier-label">Classic 4</div>
            <div class="tier-price"><small>KES</small> 550</div>
            <div class="tier-note">Fruit &amp; Mini Mix</div>
          </div>
          <div class="tier-box featured">
            <div class="tier-label">Signature 4</div>
            <div class="tier-price"><small>KES</small> 950</div>
            <div class="tier-note">Cheesecake &amp; Oreo</div>
          </div>
          <div class="tier-box">
            <div class="tier-label">Reserve 4</div>
            <div class="tier-price"><small>KES</small> 1,250</div>
            <div class="tier-note">Tiramisu &amp; Caramel</div>
          </div>
        </div>
      </div>
    </section>

    <!-- PIECE 6: FLOATING ARTISAN TASTING MENU CARD -->
    <section class="tasting-card">
      <div class="tasting-header">
        <h2 class="tasting-title">More <em>Daily Delights</em></h2>
        <span class="tasting-kicker">KES 150 – 350</span>
      </div>
      <div class="tasting-list">
        ${menuHtml}
      </div>
      <div class="custom-cup-strip">
        <img src="${imgs.scoop}" alt="Custom Layered Cup" />
        <div>
          <strong>Build Your Own Custom Cup</strong>
          <span>Choose sponge, cream, fruits &amp; toppings — From KES&nbsp;180</span>
        </div>
      </div>
    </section>

    <!-- ROTATING EDITORIAL SEAL STAMP -->
    <svg class="circular-stamp" viewBox="0 0 140 140">
      <defs>
        <path id="stampCircle" d="M 70, 70 m -50, 0 a 50,50 0 1,1 100,0 a 50,50 0 1,1 -100,0" />
      </defs>
      <circle cx="70" cy="70" r="64" fill="${isDark ? 'rgba(20,12,9,0.88)' : 'rgba(255,250,244,0.94)'}" stroke="${t.stampStroke}" stroke-width="1.2" />
      <circle cx="70" cy="70" r="36" fill="none" stroke="${t.stampStroke}" stroke-width="0.9" stroke-dasharray="3 3" />
      <text fill="${t.gold}" font-size="8.4" font-weight="700" letter-spacing="1.75">
        <textPath href="#stampCircle">SEALED FRESH • PEEL TO INDULGE • NAKURU •</textPath>
      </text>
      <text x="70" y="66" text-anchor="middle" fill="${t.text}" font-family="Fraunces, serif" font-size="14" font-weight="700">100%</text>
      <text x="70" y="81" text-anchor="middle" fill="${t.gold}" font-size="8.5" font-weight="700" letter-spacing="1.6">FRESH</text>
    </svg>

    <!-- DELICATE HAND-DRAWN GOLD EDITORIAL FLOURISHES -->
    <svg class="flourish-svg" viewBox="0 0 1080 1440" fill="none">
      <!-- Subtle sparkle star top-left of Oreo -->
      <path d="M408 200 L412 210 L422 214 L412 218 L408 228 L404 218 L394 214 L404 210 Z" fill="${t.gold}" opacity="0.85" />
      <!-- Subtle curved gold accent line near 4-pack -->
      <path d="M552 574 C598 564, 638 576, 672 604" stroke="${t.gold}" stroke-width="1.4" stroke-dasharray="4 4" opacity="0.72" />
      <path d="M665 605 L674 606 L672 596" stroke="${t.gold}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.8" />
      <!-- Small sparkle bottom right of tasting card -->
      <path d="M518 1222 L521 1229 L528 1232 L521 1235 L518 1242 L515 1235 L508 1232 L515 1229 Z" fill="${t.gold}" opacity="0.78" />
    </svg>

    <!-- BOTTOM SIGNATURE BAR -->
    <footer class="footer-strip">
      <div class="footer-copy">
        <h3>Chilled Rider Delivery Across <em>Nakuru City</em></h3>
        <div class="footer-zones">CBD · Milimani · Section 58 · Naka · Kiamunyi · Kabarak · Egerton</div>
        <div class="footer-meta">DAILY 8:00 AM – 8:30 PM &nbsp;•&nbsp; M-PESA EXPRESS &nbsp;•&nbsp; ${DISPLAY_URL}</div>
      </div>

      <div class="footer-actions">
        <div class="footer-cta">
          <div class="footer-cta-kicker">WhatsApp &amp; M-Pesa Orders</div>
          <div class="footer-cta-main">${WHATSAPP_DISPLAY}</div>
          <div class="footer-cta-sub">${DISPLAY_URL}</div>
        </div>

        <div class="qr-card">
          <div class="qr-svg-wrap">${qrSvg}</div>
          <span class="qr-caption">Scan Menu</span>
        </div>
      </div>
    </footer>
  </div>
</body>
</html>`;
}

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const variants = [
  {
    theme: 'dark',
    htmlFile: 'creative-atelier-dark.html',
    pngFile: 'The_Sweet_Spot_Creative_Atelier_Dark.png',
  },
  {
    theme: 'light',
    htmlFile: 'creative-atelier-ivory.html',
    pngFile: 'The_Sweet_Spot_Creative_Atelier_Ivory.png',
  },
];

for (const v of variants) {
  const htmlPath = path.join(outDir, v.htmlFile);
  const pngPath = path.join(outDir, v.pngFile);
  fs.writeFileSync(htmlPath, buildCreativeHtml(v.theme), 'utf8');

  const fileUrl = 'file:///' + htmlPath.replace(/\\/g, '/').replace(/ /g, '%20');
  execFileSync(
    chromePath,
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--force-device-scale-factor=2',
      '--window-size=1080,1440',
      '--virtual-time-budget=6000',
      `--screenshot=${pngPath}`,
      fileUrl,
    ],
    { stdio: 'inherit' }
  );
  console.log('Rendered:', pngPath);
}
