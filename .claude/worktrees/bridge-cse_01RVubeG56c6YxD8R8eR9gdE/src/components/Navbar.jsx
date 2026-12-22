import React, { useState, useEffect } from 'react';
import {
  ShoppingBag,
  Sparkles,
  Package,
  Menu,
  X,
  Layers,
  BookOpen,
  UtensilsCrossed,
  Sun,
  Moon,
} from 'lucide-react';

export default function Navbar({ cartCount, boxCount, onOpenCart, theme = 'dark', onToggleTheme }) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollTo = (id) => {
    setMobileOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const isLight = theme === 'light';

  return (
    <header className={`tss-navbar ${scrolled || mobileOpen ? 'is-scrolled' : ''}`}>
      <div className="tss-nav-inner">
        <button
          className="tss-brand-btn"
          onClick={() => {
            setMobileOpen(false);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        >
          <span className="tss-brand-seal">
            <span className="tss-seal-dot" />
            NAKURU
          </span>
          <span className="tss-brand-wordmark">THE SWEET SPOT</span>
        </button>

        <nav className="tss-nav-links">
          <button onClick={() => scrollTo('anatomy')}>3D Layer Story</button>
          <button onClick={() => scrollTo('collections')}>Signature Menu</button>
          <button onClick={() => scrollTo('customizer')} className="tss-nav-highlight">
            <Sparkles size={14} /> 3D Cup Studio
          </button>
          <button onClick={() => scrollTo('carrier-box')}>
            <Package size={14} /> 4-Cup Carrier{' '}
            {boxCount > 0 && <span className="tss-mini-pill">{boxCount}/4</span>}
          </button>
          <button onClick={() => scrollTo('story')}>Our Craft</button>
        </nav>

        <div className="tss-nav-actions">
          <button
            className="tss-theme-toggle"
            onClick={onToggleTheme}
            aria-label={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
            title={isLight ? 'Switch to Midnight Espresso (Dark)' : 'Switch to Vanilla Cream (Light)'}
          >
            {isLight ? <Moon size={16} /> : <Sun size={16} />}
            <span className="tss-theme-label">{isLight ? 'Dark' : 'Light'}</span>
          </button>

          <button className="tss-cart-trigger" onClick={onOpenCart} aria-label="Open order bag">
            <ShoppingBag size={17} />
            <span className="tss-cart-label-desktop">Order Bag</span>
            <span className="tss-cart-badge">{cartCount}</span>
          </button>

          <button
            className="tss-mobile-toggle"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="tss-mobile-drawer" data-lenis-prevent>
          <button onClick={() => scrollTo('anatomy')}>
            <Layers size={17} />
            <span>6-Layer 3D Story</span>
          </button>
          <button onClick={() => scrollTo('collections')}>
            <UtensilsCrossed size={17} />
            <span>Signature Menu (Cakes, Berries, Fruits & Cocktails)</span>
          </button>
          <button onClick={() => scrollTo('customizer')} className="is-accent">
            <Sparkles size={17} />
            <span>Design Your Own 3D Cup</span>
          </button>
          <button onClick={() => scrollTo('carrier-box')}>
            <Package size={17} />
            <span>Pack a 4-Cup Carrier Box ({boxCount}/4)</span>
          </button>
          <button onClick={() => scrollTo('story')}>
            <BookOpen size={17} />
            <span>Handcrafted in Nakuru</span>
          </button>
          <button
            onClick={() => {
              onToggleTheme();
              setMobileOpen(false);
            }}
          >
            {isLight ? <Moon size={17} /> : <Sun size={17} />}
            <span>Switch to {isLight ? 'Midnight Espresso (Dark)' : 'Vanilla Cream (Light)'}</span>
          </button>
        </div>
      )}
    </header>
  );
}
