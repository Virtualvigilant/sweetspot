import React, { useEffect, useState } from 'react';
import Lenis from 'lenis';
import Navbar from './components/Navbar';
import HeroAndScrollTheater from './components/HeroAndScrollTheater';
import CategoryShowcases from './components/CategoryShowcases';
import CupCustomizerStudio from './components/CupCustomizerStudio';
import FourPackBoxBuilder from './components/FourPackBoxBuilder';
import StoryAndGallery from './components/StoryAndGallery';
import CartDrawer from './components/CartDrawer';
import { prefetchLiveCup } from './components/LazyLiveCup';
import { PRODUCTS as FALLBACK_PRODUCTS } from './data/sweetSpotData';
import { fetchStorefrontData } from './lib/supabase';

const DEFAULT_WHATSAPP = import.meta.env.VITE_WHATSAPP_NUMBER || '254701502683';

export default function App() {
  const [theme, setTheme] = useState('dark');
  const [products, setProducts] = useState(FALLBACK_PRODUCTS);
  const [deliveryZones, setDeliveryZones] = useState(null);
  const [whatsappNumber, setWhatsappNumber] = useState(DEFAULT_WHATSAPP);
  const [cart, setCart] = useState([]);
  const [boxSlots, setBoxSlots] = useState([
    {
      id: 'ruby-strawberry-cheesecake',
      name: 'Ruby Strawberry Cheesecake Cup',
      price: 250,
      image: '/images/brand/strawberry-cheesecake-solo.jpg',
    },
    {
      id: 'midnight-oreo-fudge',
      name: 'Midnight Oreo & Dark Fudge Cup',
      price: 280,
      image: '/images/brand/oreo-fudge-solo.jpg',
    },
  ]);
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState(null);

  // Sync live menu catalog, delivery zones & storefront settings from Supabase
  useEffect(() => {
    let mounted = true;
    fetchStorefrontData()
      .then(({ products: liveProducts, zones, settings }) => {
        if (!mounted) return;
        if (liveProducts?.length) {
          setProducts(liveProducts);
          const byId = new Map(liveProducts.map((p) => [p.id, p]));
          setBoxSlots((prev) =>
            prev.map((slot) => {
              const live = byId.get(slot.id);
              return live ? { ...slot, name: live.name, price: live.price, image: live.image } : slot;
            })
          );
        }
        if (zones?.length) setDeliveryZones(zones);
        if (settings?.whatsapp_number) {
          setWhatsappNumber(String(settings.whatsapp_number));
        }
      })
      .catch(() => {
        // Keep static fallback data smoothly if offline
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Always default to Dark Mode on load; update HTML attribute & status bar when toggled
  useEffect(() => {
    localStorage.removeItem('tss-theme');
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'light' ? '#fdf8f2' : '#120b09');
    }
  }, [theme]);

  // After the page has finished loading, fetch the 3D engine and cup model in the background
  // so the live 3D views are ready by the time the visitor scrolls to them.
  useEffect(() => {
    if (navigator.connection?.saveData) return undefined;
    let timer;
    const start = () => {
      timer = setTimeout(prefetchLiveCup, 1500);
    };
    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start, { once: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener('load', start);
    };
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  // Initialize buttery smooth Lenis momentum scrolling (native touch inertia on mobile)
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      syncTouch: false,
    });

    let rafId;
    function raf(time) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const addToCart = (item) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === item.id);
      if (existing) {
        return prev.map((i) => (i.id === item.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { ...item, qty: 1 }];
    });
    showToast(`Sealed & added: ${item.name}`);
  };

  const updateCartQty = (id, delta) => {
    setCart((prev) =>
      prev
        .map((item) => (item.id === id ? { ...item, qty: item.qty + delta } : item))
        .filter((item) => item.qty > 0)
    );
  };

  const removeCartItem = (id) => {
    setCart((prev) => prev.filter((i) => i.id !== id));
  };

  const addCupToBox = (product) => {
    if (boxSlots.length >= 4) {
      showToast('Your 4-Cup Carrier Box is full! Scroll to review & add it.');
      const el = document.getElementById('carrier-box');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    setBoxSlots((prev) => [...prev, product]);
    showToast(`Added to 4-Pack Box (${boxSlots.length + 1}/4)`);
  };

  const fillBox = (cups) => {
    setBoxSlots(cups.slice(0, 4));
    showToast('4-Pack Box packed! Review it below.');
  };

  const removeBoxSlot = (slotIdx) => {
    setBoxSlots((prev) => prev.filter((_, idx) => idx !== slotIdx));
  };

  const commitBoxToCart = (boxOrderItem) => {
    addToCart(boxOrderItem);
    setBoxSlots([]);
    setCartOpen(true);
  };

  const totalCartCount = cart.reduce((acc, item) => acc + item.qty, 0);
  const totalCartPrice = cart.reduce((acc, item) => acc + item.price * item.qty, 0);

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="tss-app">
      <Navbar
        cartCount={totalCartCount}
        boxCount={boxSlots.length}
        onOpenCart={() => setCartOpen(true)}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <main>
        <HeroAndScrollTheater
          theme={theme}
          onExploreMenu={() => scrollToSection('collections')}
          onJumpCustomizer={() => scrollToSection('customizer')}
        />

        <CategoryShowcases
          products={products}
          onAddToCart={addToCart}
          onAddToBox={addCupToBox}
        />

        <CupCustomizerStudio onAddCustomCup={addToCart} />

        <FourPackBoxBuilder
          products={products}
          boxSlots={boxSlots}
          onAddSlot={addCupToBox}
          onRemoveSlot={removeBoxSlot}
          onFillBox={fillBox}
          onCommitBoxToCart={commitBoxToCart}
        />

        <StoryAndGallery onJumpCustomizer={() => scrollToSection('customizer')} />
      </main>

      <CartDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        zones={deliveryZones}
        whatsappNumber={whatsappNumber}
        onUpdateQty={updateCartQty}
        onRemoveItem={removeCartItem}
        onClearCart={() => setCart([])}
      />

      {/* Thumb-Friendly Mobile Floating Bag Bar */}
      {totalCartCount > 0 && !cartOpen && (
        <div className="tss-mobile-bottom-bag">
          <button className="tss-mobile-bag-cta" onClick={() => setCartOpen(true)}>
            <span className="tss-mob-bag-count">{totalCartCount}</span>
            <span className="tss-mob-bag-text">View Sealed Fresh Bag</span>
            <strong className="tss-mob-bag-total">KES {totalCartPrice} →</strong>
          </button>
        </div>
      )}

      {toast && (
        <div className="tss-toast" role="status">
          <span className="tss-toast-dot" />
          <span>{toast}</span>
          <button onClick={() => setCartOpen(true)}>View Bag →</button>
        </div>
      )}
    </div>
  );
}
