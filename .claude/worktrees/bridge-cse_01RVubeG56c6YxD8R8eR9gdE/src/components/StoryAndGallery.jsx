import React, { useState } from 'react';
import { MapPin, HeartHandshake, Leaf, ShieldCheck, X, Instagram, PhoneCall } from 'lucide-react';
import { IMG_SIZES, responsiveImg } from '../utils/responsiveImage';

const GALLERY_SHOTS = [
  {
    src: '/images/brand/four-signature-lineup.jpg',
    caption: 'The Original Quartet — Ruby Strawberry, Oreo Fudge, Passionfruit Gold & Espresso Tiramisu',
  },
  {
    src: '/images/brand/spoon-indulge-scoop.jpg',
    caption: 'Peel to Indulge — Deep Birch Spoonful Through Cake, Cream, Berries & Cookie Crunch',
  },
  {
    src: '/images/brand/passion-tiramisu-duo.jpg',
    caption: 'Sunlit Duo — Rift Valley Passionfruit Curd & Kenyan AA Espresso Tiramisu',
  },
  {
    src: '/images/brand/trio-lineup-mpesa.jpg',
    caption: 'Campus & Picnic Favorites — Instant M-Pesa Express Ordering Across Nakuru',
  },
  {
    src: '/images/brand/four-pack-carrier.jpg',
    caption: 'Gifting Ready — Signature 4-Cup Eco-Kraft Handle Carrier',
  },
  {
    src: '/images/editorial/fruit-cocktail-special.jpg',
    caption: 'House Fruit Cocktails — Thick Mango & Berry Puree Ribbons Topped with Cashews & Mint',
  },
];

export default function StoryAndGallery({ onJumpCustomizer }) {
  const [lightboxShot, setLightboxShot] = useState(null);

  return (
    <>
      <section id="story" className="tss-story-section">
        <div className="tss-container">
          <div className="tss-story-grid">
            <div className="tss-story-copy">
              <span className="tss-kicker">BORN & HANDCRAFTED IN NAKURU</span>
              <h2 className="tss-section-title">
                Every Cup Tells a Story of <em>Craft, Texture & Freshness</em>
              </h2>
              <p>
                <strong>The Sweet Spot</strong> started with one obsession: why choose between a
                bakery cake slice, a fresh fruit bowl, and a creamy cheesecake when a single crystal
                cup can take you through six unforgettable textures in one spoonful?
              </p>
              <p>
                From sun-ripened strawberries and tangy Rift Valley passionfruit to dark cocoa
                cookies, roasted coastal cashews, and freshly whipped mascarpone, every cup is
                sealed with our kraft tamper ribbon and tied by hand with natural jute twine and a
                smooth birchwood spoon.
              </p>

              <div className="tss-pillars-mini">
                <div className="tss-pillar-item">
                  <ShieldCheck size={20} />
                  <div>
                    <strong>Tamper-Sealed Freshness</strong>
                    <span>Zero air exposure until you peel the kraft strip</span>
                  </div>
                </div>
                <div className="tss-pillar-item">
                  <Leaf size={20} />
                  <div>
                    <strong>Rift Valley Farm Produce</strong>
                    <span>Daily morning berries, mangoes, passionfruit & dairy</span>
                  </div>
                </div>
                <div className="tss-pillar-item">
                  <HeartHandshake size={20} />
                  <div>
                    <strong>Nakuru & Campus Delivery</strong>
                    <span>CBD, Milimani, Section 58, Naka, Egerton & Kabarak</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="tss-story-photo-stack">
              <div className="tss-scoop-hero-card" onClick={() => setLightboxShot(GALLERY_SHOTS[1])}>
                <img
                  {...responsiveImg('/images/brand/spoon-indulge-scoop.jpg', IMG_SIZES.half)}
                  alt="Scooping into The Sweet Spot strawberry cheesecake cup"
                  loading="lazy"
                />
                <span className="tss-photo-caption-pill">
                  Tap to Zoom • Real Handcrafted Texture
                </span>
              </div>
            </div>
          </div>

          {/* Lookbook Gallery */}
          <div className="tss-lookbook-wrap">
            <div className="tss-lookbook-header">
              <h3>The Sweet Spot Lookbook</h3>
              <span>Tap any photograph to inspect up close</span>
            </div>
            <div className="tss-lookbook-grid">
              {GALLERY_SHOTS.map((shot) => (
                <button
                  key={shot.src}
                  className="tss-lookbook-tile"
                  onClick={() => setLightboxShot(shot)}
                >
                  <img
                    {...responsiveImg(shot.src, IMG_SIZES.lookbook)}
                    alt={shot.caption}
                    loading="lazy"
                  />
                  <div className="tss-lookbook-overlay">
                    <span>{shot.caption}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Lightbox Modal */}
      {lightboxShot && (
        <div className="tss-lightbox" onClick={() => setLightboxShot(null)}>
          <div className="tss-lightbox-inner" onClick={(e) => e.stopPropagation()}>
            <button
              className="tss-lightbox-close"
              onClick={() => setLightboxShot(null)}
              aria-label="Close photo preview"
            >
              <X size={20} />
            </button>
            <img
              {...responsiveImg(lightboxShot.src, IMG_SIZES.lightbox)}
              alt={lightboxShot.caption}
            />
            <p>{lightboxShot.caption}</p>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="tss-footer">
        <div className="tss-container tss-footer-grid">
          <div className="tss-footer-brand">
            <span className="tss-brand-seal">HANDCRAFTED IN NAKURU</span>
            <h3>THE SWEET SPOT</h3>
            <p>
              Sealed Fresh • Peel to Indulge. Artisanal layered cake cups, berry cheesecakes, mixed
              tropical fruits, and signature layered fruit cocktails.
            </p>
          </div>

          <div className="tss-footer-col">
            <h4>Signature Worlds</h4>
            <a href="#collections">Cake & Biscuit Cups</a>
            <a href="#collections">Ruby Berry Parfaits</a>
            <a href="#collections">Mixed Tropical Fruits</a>
            <a href="#collections">Layered Fruit Cocktails</a>
          </div>

          <div className="tss-footer-col">
            <h4>Experiences</h4>
            <a href="#anatomy">3D Layer Anatomy</a>
            <button onClick={onJumpCustomizer} className="tss-footer-link-btn">
              3D Custom Cup Studio
            </button>
            <a href="#carrier-box">4-Cup Kraft Carrier Box</a>
          </div>

          <div className="tss-footer-col">
            <h4>Nakuru Dispatch</h4>
            <span className="tss-footer-meta">
              <MapPin size={14} /> Nakuru City, Kenya (Daily 8:00 AM – 8:30 PM)
            </span>
            <span className="tss-footer-meta">
              <PhoneCall size={14} /> M-Pesa Express & WhatsApp Pre-Orders
            </span>
            <span className="tss-footer-meta">
              <Instagram size={14} /> @thesweetspot.nakuru
            </span>
          </div>
        </div>

        <div className="tss-container tss-footer-bottom">
          <span>© {new Date().getFullYear()} The Sweet Spot Nakuru. All rights reserved.</span>
          <span>Crafted with 3D Motion & Fresh Rift Valley Ingredients.</span>
        </div>
      </footer>
    </>
  );
}
