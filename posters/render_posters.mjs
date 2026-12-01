import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');
const publicDir = path.join(projectRoot, 'public');
const outDir = __dirname;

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

const MENU_LEFT = [
  {
    name: 'Classic Mixed Fruit Cup',
    desc: 'Ripe mango, pineapple, banana & raw honey drizzle',
    price: '150',
  },
  {
    name: 'Orchard Kiwi & Granola',
    desc: 'Strained Greek yogurt, kiwi, mango & toasted almonds',
    price: '200',
  },
  {
    name: 'Passionfruit Gold Parfait',
    desc: 'Rift Valley passion curd, vanilla cream & butter crumb',
    price: '250',
  },
  {
    name: 'Layered Fruit Cocktail',
    desc: 'Thick mango & berry puree ribbons, cream & cashews',
    price: '300',
  },
  {
    name: 'Royal Mango & Pistachio',
    desc: 'Cold-pressed mango velouté, fresh fruit & pistachios',
    price: '350',
    featured: true,
  },
];

const MENU_RIGHT = [
  {
    name: 'Vanilla Sponge Mini Cup',
    desc: 'Warm cubed sponge, butter crumb & velvet mousse',
    price: '150',
  },
  {
    name: 'Ruby Strawberry Cheesecake',
    desc: 'Wall-pressed strawberries, mascarpone & ruby glaze',
    price: '250',
    featured: true,
  },
  {
    name: 'Midnight Oreo & Fudge',
    desc: 'Cookies & cream mousse, 70% dark ganache & Oreo',
    price: '280',
  },
  {
    name: 'Espresso Tiramisu Cup',
    desc: 'Kenyan AA espresso sponge, mascarpone & cocoa',
    price: '320',
  },
  {
    name: 'Salted Caramel Nut Reserve',
    desc: 'Dark cocoa sponge, sea-salt caramel, almonds & pecans',
    price: '350',
    featured: true,
  },
];

function renderMenuItems(items) {
  return items
    .map(
      (item) => `
      <div class="menu-item">
        <div class="menu-row">
          <span class="menu-name">${item.name}${item.featured ? '<span class="star">★</span>' : ''}</span>
          <span class="menu-leader"></span>
          <span class="menu-price"><small>KES</small> ${item.price}</span>
        </div>
        <div class="menu-desc">${item.desc}</div>
      </div>`
    )
    .join('\n');
}

function buildHtml(theme) {
  const isDark = theme === 'dark';

  const palette = isDark
    ? {
        bgOuter: '#0e0806',
        bgGradient: 'radial-gradient(ellipse at 50% 0%, #2a1913 0%, #140c09 55%, #0d0705 100%)',
        cardBg: 'rgba(28, 17, 13, 0.72)',
        cardBorder: 'rgba(216, 180, 138, 0.28)',
        frameBorder: 'rgba(216, 180, 138, 0.42)',
        frameInner: 'rgba(216, 180, 138, 0.16)',
        textPrimary: '#FFF9F0',
        textSecondary: '#DECAB4',
        textMuted: '#B79F88',
        gold: '#DFB989',
        goldBright: '#F3D6AE',
        ruby: '#E03452',
        leaderColor: 'rgba(216, 180, 138, 0.28)',
        pillBg: 'linear-gradient(135deg, rgba(223,185,137,0.20), rgba(223,185,137,0.06))',
        pillBorder: 'rgba(223, 185, 137, 0.50)',
        footerBg: 'rgba(10, 5, 4, 0.78)',
        badgeShadow: '0 10px 28px rgba(0, 0, 0, 0.55)',
        photoShadow: '0 22px 48px rgba(0, 0, 0, 0.65)',
        insetCaptionBg: 'linear-gradient(to top, rgba(14,8,6,0.88) 0%, rgba(14,8,6,0.28) 65%, transparent 100%)',
        ribbonBg: 'linear-gradient(90deg, #C89E6B 0%, #F0D2A4 50%, #C89E6B 100%)',
        ribbonText: '#190F0B',
      }
    : {
        bgOuter: '#F8F2EA',
        bgGradient: 'radial-gradient(ellipse at 50% 0%, #FFFDF9 0%, #F7EFE4 62%, #EFE3D3 100%)',
        cardBg: 'rgba(255, 252, 247, 0.88)',
        cardBorder: 'rgba(148, 102, 56, 0.24)',
        frameBorder: 'rgba(148, 102, 56, 0.42)',
        frameInner: 'rgba(148, 102, 56, 0.18)',
        textPrimary: '#1E120C',
        textSecondary: '#4E372A',
        textMuted: '#7E614E',
        gold: '#9B6633',
        goldBright: '#7F4F22',
        ruby: '#C72441',
        leaderColor: 'rgba(148, 102, 56, 0.30)',
        pillBg: 'linear-gradient(135deg, rgba(155,102,51,0.12), rgba(155,102,51,0.04))',
        pillBorder: 'rgba(155, 102, 51, 0.45)',
        footerBg: '#1E120C',
        badgeShadow: '0 10px 26px rgba(38, 22, 12, 0.16)',
        photoShadow: '0 20px 42px rgba(45, 25, 12, 0.18)',
        insetCaptionBg: 'linear-gradient(to top, rgba(22,12,8,0.86) 0%, rgba(22,12,8,0.22) 65%, transparent 100%)',
        ribbonBg: 'linear-gradient(90deg, #24150F 0%, #3C2419 50%, #24150F 100%)',
        ribbonText: '#F6DFC0',
      };

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>The Sweet Spot Poster — ${theme}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,400;1,600&family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,600;0,9..144,700;1,9..144,400;1,9..144,500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: 1080px;
      height: 1440px;
      overflow: hidden;
      background: ${palette.bgOuter};
      font-family: 'Plus Jakarta Sans', sans-serif;
      -webkit-font-smoothing: antialiased;
    }

    .poster {
      position: relative;
      width: 1080px;
      height: 1440px;
      background: ${palette.bgGradient};
      color: ${palette.textPrimary};
      padding: 34px;
      display: flex;
      flex-direction: column;
    }

    /* Subtle ambient glow */
    .poster::before {
      content: '';
      position: absolute;
      inset: 0;
      background:
        radial-gradient(circle at 18% 22%, rgba(223, 185, 137, ${isDark ? '0.09' : '0.12'}) 0%, transparent 44%),
        radial-gradient(circle at 86% 74%, rgba(224, 52, 82, ${isDark ? '0.07' : '0.05'}) 0%, transparent 40%);
      pointer-events: none;
    }

    /* Architectural Double Gold Frame */
    .frame-outer {
      position: relative;
      z-index: 2;
      flex: 1;
      border: 1.5px solid ${palette.frameBorder};
      border-radius: 22px;
      padding: 10px;
      display: flex;
      flex-direction: column;
    }

    .frame-inner {
      flex: 1;
      border: 1px solid ${palette.frameInner};
      border-radius: 15px;
      padding: 26px 34px 24px;
      display: flex;
      flex-direction: column;
      justify-content: flex-start;
      position: relative;
      overflow: hidden;
    }

    /* Corner ornaments */
    .corner {
      position: absolute;
      width: 24px;
      height: 24px;
      border-color: ${palette.gold};
      border-style: solid;
      opacity: 0.7;
    }
    .corner.tl { top: 12px; left: 12px; border-width: 1.5px 0 0 1.5px; border-top-left-radius: 6px; }
    .corner.tr { top: 12px; right: 12px; border-width: 1.5px 1.5px 0 0; border-top-right-radius: 6px; }
    .corner.bl { bottom: 12px; left: 12px; border-width: 0 0 1.5px 1.5px; border-bottom-left-radius: 6px; }
    .corner.br { bottom: 12px; right: 12px; border-width: 0 1.5px 1.5px 0; border-bottom-right-radius: 6px; }

    /* HEADER */
    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
      padding-bottom: 18px;
      border-bottom: 1px solid ${palette.frameInner};
    }

    .brand-left {
      display: flex;
      align-items: center;
      gap: 18px;
    }

    .seal-ring {
      width: 82px;
      height: 82px;
      border-radius: 50%;
      padding: 4px;
      background: linear-gradient(135deg, ${palette.goldBright}, ${palette.gold});
      box-shadow: ${palette.badgeShadow};
      flex-shrink: 0;
    }

    .seal-ring img {
      width: 100%;
      height: 100%;
      border-radius: 50%;
      object-fit: cover;
      display: block;
    }

    .brand-title-wrap {
      display: flex;
      flex-direction: column;
      gap: 3px;
    }

    .kicker {
      font-size: 10.5px;
      font-weight: 700;
      letter-spacing: 0.28em;
      text-transform: uppercase;
      color: ${palette.gold};
    }

    .brand-name {
      font-family: 'Fraunces', serif;
      font-size: 46px;
      font-weight: 600;
      line-height: 0.98;
      letter-spacing: -0.015em;
      color: ${palette.textPrimary};
    }

    .brand-tagline {
      font-family: 'Cormorant Garamond', serif;
      font-style: italic;
      font-size: 21px;
      font-weight: 500;
      color: ${palette.textSecondary};
      letter-spacing: 0.02em;
    }

    .price-medallion {
      background: ${palette.pillBg};
      border: 1px solid ${palette.pillBorder};
      border-radius: 14px;
      padding: 12px 22px;
      text-align: right;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 2px;
    }

    .price-medallion-label {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.24em;
      text-transform: uppercase;
      color: ${palette.gold};
    }

    .price-medallion-range {
      font-family: 'Fraunces', serif;
      font-size: 31px;
      font-weight: 600;
      line-height: 1.05;
      color: ${palette.textPrimary};
      letter-spacing: -0.01em;
    }

    .price-medallion-sub {
      font-size: 11px;
      font-weight: 500;
      color: ${palette.textMuted};
      letter-spacing: 0.04em;
    }

    /* EDITORIAL PHOTO SHOWCASE */
    .visual-stage {
      display: grid;
      grid-template-columns: 1.68fr 1fr;
      gap: 15px;
      height: 448px;
      flex-shrink: 0;
      min-height: 0;
      margin-top: 18px;
      overflow: hidden;
    }

    .hero-photo-card {
      position: relative;
      border-radius: 18px;
      overflow: hidden;
      min-height: 0;
      height: 100%;
      border: 1px solid ${palette.cardBorder};
      box-shadow: ${palette.photoShadow};
    }

    .hero-photo-card img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center 54%;
      display: block;
    }

    .hero-overlay {
      position: absolute;
      inset: 0;
      background: linear-gradient(to top, rgba(14, 7, 5, 0.90) 0%, rgba(14, 7, 5, 0.25) 28%, rgba(14, 7, 5, 0.04) 60%, rgba(14, 7, 5, 0.14) 100%);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 15px 18px 14px;
    }

    .hero-top-pill {
      align-self: flex-start;
      background: rgba(16, 9, 7, 0.72);
      backdrop-filter: blur(8px);
      border: 1px solid rgba(223, 185, 137, 0.5);
      color: #F6DFC0;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.19em;
      text-transform: uppercase;
      padding: 6px 13px;
      border-radius: 999px;
      display: inline-flex;
      align-items: center;
      gap: 8px;
    }

    .dot-ruby {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #E03452;
      box-shadow: 0 0 8px #E03452;
    }

    .hero-caption h2 {
      font-family: 'Fraunces', serif;
      font-size: 25px;
      font-weight: 500;
      line-height: 1.12;
      color: #FFF9F0;
      text-shadow: 0 2px 14px rgba(0, 0, 0, 0.65);
    }

    .hero-caption h2 em {
      font-style: italic;
      color: #F3D6AE;
    }

    .hero-caption p {
      margin-top: 4px;
      font-size: 12px;
      color: rgba(255, 246, 234, 0.88);
      letter-spacing: 0.015em;
    }

    /* Right stacked trio */
    .side-mosaic {
      display: grid;
      grid-template-rows: 1fr 1fr;
      gap: 13px;
      min-height: 0;
      height: 100%;
      overflow: hidden;
    }

    .side-top-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 13px;
      min-height: 0;
      height: 100%;
      overflow: hidden;
    }

    .photo-tile {
      position: relative;
      border-radius: 15px;
      overflow: hidden;
      min-height: 0;
      height: 100%;
      border: 1px solid ${palette.cardBorder};
      box-shadow: ${palette.photoShadow};
    }

    .photo-tile img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    .tile-caption {
      position: absolute;
      inset: 0;
      background: ${palette.insetCaptionBg};
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      padding: 10px 13px;
    }

    .tile-label {
      font-family: 'Fraunces', serif;
      font-size: 14.5px;
      font-weight: 500;
      color: #FFF9F0;
      line-height: 1.15;
    }

    .tile-price {
      font-size: 10.5px;
      font-weight: 700;
      letter-spacing: 0.12em;
      color: #F3D6AE;
      margin-top: 2px;
      text-transform: uppercase;
    }

    /* LUXURY RIBBON DIVIDER */
    .signature-ribbon {
      margin: 18px 0 14px;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      gap: 16px;
    }

    .ribbon-line {
      flex: 1;
      height: 1px;
      background: linear-gradient(90deg, transparent, ${palette.frameBorder}, transparent);
    }

    .ribbon-text {
      font-family: 'Cormorant Garamond', serif;
      font-size: 16px;
      font-weight: 600;
      letter-spacing: 0.28em;
      text-transform: uppercase;
      color: ${palette.gold};
    }

    /* MENU BOARD */
    .menu-card {
      flex: 1;
      min-height: 0;
      background: ${palette.cardBg};
      border: 1px solid ${palette.cardBorder};
      border-radius: 18px;
      padding: 24px 28px 22px;
      display: grid;
      grid-template-columns: 1fr 1px 1.08fr;
      gap: 26px;
      align-items: stretch;
    }

    .menu-col {
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }

    .menu-divider {
      background: linear-gradient(to bottom, transparent, ${palette.frameBorder}, transparent);
    }

    .menu-col-header {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      margin-bottom: 16px;
      padding-bottom: 9px;
      border-bottom: 1px solid ${palette.frameInner};
    }

    .menu-col-title {
      font-family: 'Fraunces', serif;
      font-size: 22px;
      font-weight: 600;
      color: ${palette.textPrimary};
      letter-spacing: -0.01em;
    }

    .menu-col-tag {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.18em;
      text-transform: uppercase;
      color: ${palette.gold};
    }

    .menu-list {
      display: flex;
      flex-direction: column;
      gap: 15px;
      flex: 1;
      justify-content: flex-start;
    }

    .menu-item {
      display: flex;
      flex-direction: column;
      gap: 3px;
    }

    .menu-row {
      display: flex;
      align-items: baseline;
      gap: 8px;
    }

    .menu-name {
      font-family: 'Fraunces', serif;
      font-size: 17.5px;
      font-weight: 600;
      color: ${palette.textPrimary};
      white-space: nowrap;
    }

    .star {
      color: ${palette.ruby};
      font-size: 12px;
      margin-left: 5px;
      vertical-align: 1px;
    }

    .menu-leader {
      flex: 1;
      border-bottom: 1.5px dotted ${palette.leaderColor};
      transform: translateY(-4px);
    }

    .menu-price {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 17px;
      font-weight: 700;
      color: ${palette.goldBright};
      white-space: nowrap;
    }

    .menu-price small {
      font-size: 10.5px;
      font-weight: 600;
      letter-spacing: 0.08em;
      opacity: 0.82;
    }

    .menu-desc {
      font-size: 12px;
      color: ${palette.textMuted};
      line-height: 1.38;
    }

    /* SPECIAL BUNDLE STRIP INSIDE LEFT COLUMN */
    .bundle-callout {
      margin-top: 16px;
      padding: 13px 15px;
      border-radius: 13px;
      background: ${palette.pillBg};
      border: 1px solid ${palette.pillBorder};
      display: flex;
      align-items: center;
      gap: 13px;
    }

    .bundle-thumb {
      width: 66px;
      height: 52px;
      border-radius: 9px;
      object-fit: cover;
      border: 1px solid ${palette.cardBorder};
      flex-shrink: 0;
    }

    .bundle-copy strong {
      display: block;
      font-family: 'Fraunces', serif;
      font-size: 15px;
      color: ${palette.textPrimary};
    }

    .bundle-copy span {
      font-size: 11.5px;
      color: ${palette.textMuted};
    }

    /* FOOTER CTA BAR */
    .footer-bar {
      margin-top: 18px;
      flex-shrink: 0;
      background: ${palette.footerBg};
      border: 1px solid ${palette.frameBorder};
      border-radius: 16px;
      padding: 18px 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 18px;
      color: #FFF9F0;
    }

    .footer-left {
      display: flex;
      flex-direction: column;
      gap: 5px;
    }

    .footer-heading {
      font-family: 'Fraunces', serif;
      font-size: 20px;
      font-weight: 500;
      color: #FFF9F0;
    }

    .footer-heading em {
      font-style: italic;
      color: #F3D6AE;
    }

    .footer-zones {
      font-size: 12px;
      color: rgba(255, 244, 230, 0.78);
      letter-spacing: 0.02em;
    }

    .footer-meta {
      display: flex;
      align-items: center;
      gap: 14px;
      margin-top: 2px;
      font-size: 11.5px;
      font-weight: 600;
      color: #DFB989;
      letter-spacing: 0.05em;
    }

    .footer-cta {
      background: ${isDark ? palette.ribbonBg : 'linear-gradient(135deg, #D8B48A 0%, #F1D5A8 100%)'};
      color: #190F0B;
      border-radius: 12px;
      padding: 13px 22px;
      text-align: center;
      flex-shrink: 0;
      box-shadow: 0 10px 24px rgba(0, 0, 0, 0.28);
    }

    .footer-cta-top {
      font-size: 9.5px;
      font-weight: 700;
      letter-spacing: 0.22em;
      text-transform: uppercase;
      opacity: 0.8;
    }

    .footer-cta-main {
      font-family: 'Fraunces', serif;
      font-size: 19px;
      font-weight: 700;
      margin-top: 2px;
    }

    .footer-cta-sub {
      font-size: 11px;
      font-weight: 600;
      opacity: 0.85;
      margin-top: 1px;
    }
  </style>
</head>
<body>
  <div class="poster">
    <div class="frame-outer">
      <div class="frame-inner">
        <div class="corner tl"></div>
        <div class="corner tr"></div>
        <div class="corner bl"></div>
        <div class="corner br"></div>

        <!-- HEADER -->
        <header class="header">
          <div class="brand-left">
            <div class="seal-ring">
              <img src="${imgs.badge}" alt="The Sweet Spot Seal" />
            </div>
            <div class="brand-title-wrap">
              <span class="kicker">Artisanal Patisserie • Nakuru</span>
              <h1 class="brand-name">THE SWEET SPOT</h1>
              <span class="brand-tagline">Sealed Fresh &nbsp;·&nbsp; Peel to Indulge</span>
            </div>
          </div>

          <div class="price-medallion">
            <span class="price-medallion-label">Handcrafted Daily</span>
            <span class="price-medallion-range">KES 150 – 350</span>
            <span class="price-medallion-sub">Cake Cups · Parfaits · Fruit Cocktails</span>
          </div>
        </header>

        <!-- VISUAL MOSAIC -->
        <section class="visual-stage">
          <div class="hero-photo-card">
            <img src="${imgs.quartet}" alt="The Sweet Spot Signature Quartet" />
            <div class="hero-overlay">
              <span class="hero-top-pill">
                <span class="dot-ruby"></span>
                Tamper-Sealed Fresh Daily · Birch Spoon Included
              </span>
              <div class="hero-caption">
                <h2>Six Decadent Layers. <em>One Unforgettable Cup.</em></h2>
                <p>Warm sponge, whipped mascarpone, Rift Valley fruits, dark ganache &amp; roasted nuts.</p>
              </div>
            </div>
          </div>

          <div class="side-mosaic">
            <div class="side-top-row">
              <div class="photo-tile">
                <img src="${imgs.strawberry}" alt="Ruby Strawberry Cheesecake" style="object-position: center 45%;" />
                <div class="tile-caption">
                  <span class="tile-label">Ruby Strawberry</span>
                  <span class="tile-price">KES 250</span>
                </div>
              </div>
              <div class="photo-tile">
                <img src="${imgs.oreo}" alt="Midnight Oreo & Dark Fudge" style="object-position: center 45%;" />
                <div class="tile-caption">
                  <span class="tile-label">Midnight Oreo</span>
                  <span class="tile-price">KES 280</span>
                </div>
              </div>
            </div>
            <div class="photo-tile">
              <img src="${imgs.cocktail}" alt="House Layered Fruit Cocktail" style="object-position: center 48%;" />
              <div class="tile-caption">
                <span class="tile-label">House Fruit Cocktail</span>
                <span class="tile-price">Mango · Berry · Cashews · KES 300</span>
              </div>
            </div>
          </div>
        </section>

        <!-- RIBBON -->
        <div class="signature-ribbon">
          <div class="ribbon-line"></div>
          <span class="ribbon-text">Signature Menu Collection</span>
          <div class="ribbon-line"></div>
        </div>

        <!-- MENU BOARD -->
        <section class="menu-card">
          <div class="menu-col">
            <div class="menu-col-header">
              <h3 class="menu-col-title">Fruits &amp; Cocktails</h3>
              <span class="menu-col-tag">Rift Valley Harvest</span>
            </div>
            <div class="menu-list">
              ${renderMenuItems(MENU_LEFT)}
            </div>
            <div class="bundle-callout">
              <img class="bundle-thumb" src="${imgs.carrier}" alt="4-Cup Carrier Box" />
              <div class="bundle-copy">
                <strong>4-Cup Eco-Kraft Carrier Box</strong>
                <span>Mix any 4 creations for gifting &amp; squads — Save 10%</span>
              </div>
            </div>
          </div>

          <div class="menu-divider"></div>

          <div class="menu-col">
            <div class="menu-col-header">
              <h3 class="menu-col-title">Cake &amp; Berry Cups</h3>
              <span class="menu-col-tag">Baked Daily</span>
            </div>
            <div class="menu-list">
              ${renderMenuItems(MENU_RIGHT)}
            </div>
            <div class="bundle-callout">
              <img class="bundle-thumb" src="${imgs.scoop}" alt="Custom Layered Cup" />
              <div class="bundle-copy">
                <strong>Build Your Own Custom Cup</strong>
                <span>Choose sponge, cream, fruit &amp; nuts — From KES&nbsp;180</span>
              </div>
            </div>
          </div>
        </section>

        <!-- FOOTER -->
        <footer class="footer-bar">
          <div class="footer-left">
            <div class="footer-heading">Chilled Delivery Across <em>Nakuru City</em></div>
            <div class="footer-zones">CBD · Milimani · Section 58 · Naka · Kiamunyi · Kabarak · Egerton</div>
            <div class="footer-meta">
              <span>DAILY 8:00 AM – 8:30 PM</span>
              <span>•</span>
              <span>M-PESA EXPRESS ACCEPTED</span>
              <span>•</span>
              <span>@THESWEETSPOT.NAKURU</span>
            </div>
          </div>

          <div class="footer-cta">
            <div class="footer-cta-top">Pre-Order Fresh Today</div>
            <div class="footer-cta-main">Order via WhatsApp</div>
            <div class="footer-cta-sub">DM @thesweetspot.nakuru</div>
          </div>
        </footer>
      </div>
    </div>
  </div>
</body>
</html>`;
}

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const variants = [
  { theme: 'dark', htmlFile: 'poster-midnight-espresso.html', pngFile: 'The_Sweet_Spot_Poster_Midnight_Gold.png' },
  { theme: 'light', htmlFile: 'poster-ivory-patisserie.html', pngFile: 'The_Sweet_Spot_Poster_Ivory_Patisserie.png' },
];

for (const v of variants) {
  const htmlPath = path.join(outDir, v.htmlFile);
  const pngPath = path.join(outDir, v.pngFile);
  fs.writeFileSync(htmlPath, buildHtml(v.theme), 'utf8');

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
