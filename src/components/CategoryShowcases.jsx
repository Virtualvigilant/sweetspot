import React, { useState } from 'react';
import { Plus, PackagePlus, Sparkles, Flame, Layers } from 'lucide-react';
import { MENU_CATEGORIES, PRODUCTS } from '../data/sweetSpotData';
import { IMG_SIZES, responsiveImg } from '../utils/responsiveImage';

const FOUR_WORLDS = [
  {
    id: 'cakes',
    kicker: 'WORLD 01 • PATISSERIE IN A CUP',
    title: 'Artisan Cake & Biscuit Cups',
    blurb: 'Kenyan AA Espresso Tiramisu, Midnight Oreo Fudge, and Salted Caramel Nut Sponge.',
    image: '/images/brand/oreo-fudge-solo.jpg',
    accent: '#C98A55',
  },
  {
    id: 'berries',
    kicker: 'WORLD 02 • RUBY HARVEST',
    title: 'Fresh Berry Cheesecakes',
    blurb: 'Naivasha & Nakuru ruby strawberries, forest blackberries, and cloud-whipped mascarpone.',
    image: '/images/brand/strawberry-cheesecake-solo.jpg',
    accent: '#E02E4A',
  },
  {
    id: 'mixed-fruits',
    kicker: 'WORLD 03 • SUN-RIPENED ORCHARD',
    title: 'Tropical Mixed Fruit Bowls',
    blurb: 'Diced Alphonso mango, emerald kiwi, golden passionfruit curd, pineapple & almond granola.',
    image: '/images/editorial/mixed-fruits-cup.jpg',
    accent: '#76B843',
  },
  {
    id: 'cocktails',
    kicker: 'WORLD 04 • EAST AFRICAN ICON',
    title: 'Layered Fruit Cocktails',
    blurb: 'Velvety mango & berry puree ribbons packed with orchard fruits, cream, cashews & pistachios.',
    image: '/images/editorial/fruit-cocktail-special.jpg',
    accent: '#FF7844',
  },
];

export default function CategoryShowcases({ products = PRODUCTS, onAddToCart, onAddToBox }) {
  const [selectedCat, setSelectedCat] = useState('all');

  const visibleProducts =
    selectedCat === 'all'
      ? products
      : products.filter((item) => item.category === selectedCat);

  const selectWorld = (catId) => {
    setSelectedCat(catId);
    const gridEl = document.getElementById('menu-grid-anchor');
    if (gridEl) gridEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section id="collections" className="tss-collections-section">
      {/* Kinetic Marquee Divider */}
      <div className="tss-marquee-strip" aria-hidden="true">
        <div className="tss-marquee-track">
          {Array.from({ length: 2 }).map((_, idx) => (
            <div className="tss-marquee-group" key={idx}>
              <span>SEALED FRESH • PEEL TO INDULGE</span>
              <span className="tss-marquee-gem">✦</span>
              <span>CAKE CUPS</span>
              <span className="tss-marquee-gem">✦</span>
              <span>RUBY BERRIES</span>
              <span className="tss-marquee-gem">✦</span>
              <span>MIXED TROPICAL FRUITS</span>
              <span className="tss-marquee-gem">✦</span>
              <span>LAYERED FRUIT COCKTAILS</span>
              <span className="tss-marquee-gem">✦</span>
              <span>HANDCRAFTED IN NAKURU</span>
              <span className="tss-marquee-gem">✦</span>
            </div>
          ))}
        </div>
      </div>

      <div className="tss-container">
        {/* Section Header */}
        <div className="tss-section-header">
          <span className="tss-kicker">FOUR CURATED WORLDS OF INDULGENCE</span>
          <h2 className="tss-section-title">
            From Velvet Cake Parfaits to <em>Sun-Ripened Fruit Cocktails</em>
          </h2>
          <p className="tss-section-sub">
            Whether you crave rich espresso-soaked sponge, tangy strawberry cheesecake, crisp
            morning orchard fruit, or our signature layered Kenyan fruit cocktail—every cup is
            assembled fresh to order.
          </p>
        </div>

        {/* 4 Curated Worlds Spotlight Cards */}
        <div className="tss-worlds-grid">
          {FOUR_WORLDS.map((w) => (
            <article
              key={w.id}
              className={`tss-world-card ${selectedCat === w.id ? 'is-selected' : ''}`}
              onClick={() => selectWorld(w.id)}
            >
              <div className="tss-world-img-wrap">
                <img {...responsiveImg(w.image, IMG_SIZES.world)} alt={w.title} loading="lazy" />
                <div className="tss-world-gradient" />
              </div>
              <div className="tss-world-body">
                <span className="tss-world-kicker" style={{ color: w.accent }}>
                  {w.kicker}
                </span>
                <h3>{w.title}</h3>
                <p>{w.blurb}</p>
                <span className="tss-world-explore">Explore Category →</span>
              </div>
            </article>
          ))}
        </div>

        {/* Interactive Filter Tabs */}
        <div id="menu-grid-anchor" className="tss-filter-bar">
          <div className="tss-filter-tabs" role="tablist">
            {MENU_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                role="tab"
                aria-selected={selectedCat === cat.id}
                className={`tss-filter-tab ${selectedCat === cat.id ? 'is-active' : ''}`}
                onClick={() => setSelectedCat(cat.id)}
              >
                {cat.id === 'all' ? `${cat.label} (${products.length})` : cat.label}
              </button>
            ))}
          </div>
          <p className="tss-filter-tagline">
            {MENU_CATEGORIES.find((c) => c.id === selectedCat)?.tagline}
          </p>
        </div>

        {/* Signature Cups Grid */}
        <div className="tss-products-grid">
          {visibleProducts.map((product) => (
            <article key={product.id} className="tss-product-card">
              <div className="tss-product-media">
                <img
                  {...responsiveImg(product.image, IMG_SIZES.product)}
                  alt={product.name}
                  className="tss-img-primary"
                  loading="lazy"
                />
                {product.hoverImage && (
                  <img
                    {...responsiveImg(product.hoverImage, IMG_SIZES.product)}
                    alt={`${product.name} closeup`}
                    className="tss-img-hover"
                    loading="lazy"
                  />
                )}
                <div className="tss-product-badges">
                  <span
                    className="tss-badge-featured"
                    style={{ background: product.accent }}
                  >
                    <Sparkles size={11} /> {product.badge}
                  </span>
                  <span className="tss-badge-prep">{product.prepTag}</span>
                </div>
              </div>

              <div className="tss-product-content">
                <div className="tss-product-top-row">
                  <h3>{product.name}</h3>
                  <span className="tss-product-price">KES {product.price}</span>
                </div>

                <p className="tss-product-desc">{product.description}</p>

                {/* 4-Layer Anatomy Breakdown */}
                <div className="tss-layer-breakdown">
                  <div className="tss-layer-breakdown-title">
                    <Layers size={13} />
                    <span>INSIDE THE CUP (BOTTOM → TOP)</span>
                    <span className="tss-cal-pill">
                      <Flame size={11} /> {product.calories}
                    </span>
                  </div>
                  <ol className="tss-layer-pills">
                    {product.layers.map((layerName, idx) => (
                      <li key={layerName}>
                        <span className="tss-layer-idx">{idx + 1}</span>
                        {layerName}
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="tss-product-actions">
                  <button
                    className="tss-add-bag-btn"
                    onClick={() => onAddToCart(product)}
                  >
                    <Plus size={16} />
                    <span>Add to Bag</span>
                  </button>
                  <button
                    className="tss-add-box-btn"
                    onClick={() => onAddToBox(product)}
                    title="Add this cup into your 4-Cup Kraft Carrier Box"
                  >
                    <PackagePlus size={16} />
                    <span>+ 4-Pack</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
