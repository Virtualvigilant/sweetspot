import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { Package, Plus, X, Gift, Sparkles, Check } from 'lucide-react';
import { PRODUCTS } from '../data/sweetSpotData';
import { IMG_SIZES, responsiveImg } from '../utils/responsiveImage';

export default function FourPackBoxBuilder({
  products = PRODUCTS,
  boxSlots,
  onAddSlot,
  onRemoveSlot,
  onCommitBoxToCart,
}) {
  const [giftNote, setGiftNote] = useState('');
  const [committed, setCommitted] = useState(false);

  const filledCount = boxSlots.length;
  const rawSubtotal = boxSlots.reduce((acc, item) => acc + item.price, 0);
  const discountedTotal = Math.round(rawSubtotal * 0.9); // 10% 4-Pack Bundle Savings!

  const handleAddCompleteBox = () => {
    if (filledCount < 4) return;
    confetti({
      particleCount: 80,
      spread: 75,
      origin: { y: 0.7 },
      colors: ['#D8B48A', '#E02E4A', '#F5A623', '#FFF8F0'],
    });
    onCommitBoxToCart({
      id: `box-4pack-${Date.now()}`,
      name: 'Signature 4-Cup Kraft Carrier Box (10% Bundle Save)',
      price: discountedTotal,
      image: '/images/brand/four-pack-carrier.jpg',
      isBox: true,
      layers: boxSlots.map((s, i) => `Slot ${i + 1}: ${s.name}`),
      giftNote: giftNote.trim() || null,
    });
    setGiftNote('');
    setCommitted(true);
    setTimeout(() => setCommitted(false), 2500);
  };

  return (
    <section id="carrier-box" className="tss-box-section">
      <div className="tss-container">
        <div className="tss-box-layout">
          {/* Left Visual Showcase featuring the authentic 4-Cup Carrier photo */}
          <div className="tss-box-visual-col">
            <div className="tss-box-photo-frame">
              <img
                {...responsiveImg('/images/brand/four-pack-carrier.jpg', IMG_SIZES.half)}
                alt="The Sweet Spot 4-Cup Kraft Carrier Box"
                loading="lazy"
              />
              <div className="tss-box-ribbon-badge">
                <Sparkles size={14} />
                <span>SAVE 10% ON EVERY 4-PACK CARRIER</span>
              </div>
            </div>
            <div className="tss-box-perks">
              <div>
                <strong>Sturdy Eco-Kraft Carrier</strong>
                <span>Designed for picnics, campus squads, birthdays & office treats</span>
              </div>
              <div>
                <strong>4 Birch Spoons & Seals</strong>
                <span>Every cup individually tamper-sealed & tied with jute twine</span>
              </div>
            </div>
          </div>

          {/* Right Interactive 4-Slot Packer */}
          <div className="tss-box-packer-col">
            <span className="tss-kicker">GIFTING, PICNICS & SHARING</span>
            <h2 className="tss-section-title">
              Pack Your <em>4-Cup Kraft Carrier</em>
            </h2>
            <p className="tss-box-intro">
              Mix any 4 cake cups, berry cheesecakes, mixed fruit bowls, or layered cocktails into
              our signature carry handle box and unlock <strong>10% off automatically</strong>.
            </p>

            {/* 4 Interactive Slots */}
            <div className="tss-four-slots-grid">
              {[0, 1, 2, 3].map((slotIdx) => {
                const cup = boxSlots[slotIdx];
                return (
                  <div
                    key={slotIdx}
                    className={`tss-carrier-slot ${cup ? 'is-filled' : 'is-empty'}`}
                  >
                    {cup ? (
                      <>
                        <img {...responsiveImg(cup.image, IMG_SIZES.thumb)} alt={cup.name} />
                        <div className="tss-slot-info">
                          <span className="tss-slot-num">SLOT 0{slotIdx + 1}</span>
                          <strong>{cup.name}</strong>
                          <span>KES {cup.price}</span>
                        </div>
                        <button
                          className="tss-slot-remove"
                          onClick={() => onRemoveSlot(slotIdx)}
                          aria-label={`Remove ${cup.name}`}
                        >
                          <X size={14} />
                        </button>
                      </>
                    ) : (
                      <div className="tss-slot-placeholder">
                        <Package size={20} />
                        <span>Slot 0{slotIdx + 1}</span>
                        <small>Pick a cup below</small>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Quick Pick Carousel */}
            {filledCount < 4 && (
              <div className="tss-quick-pick-area">
                <span className="tss-quick-label">
                  TAP TO DROP INTO SLOT 0{filledCount + 1} ({4 - filledCount} REMAINING):
                </span>
                <div className="tss-quick-pick-chips">
                  {products.map((p) => (
                    <button
                      key={p.id}
                      className="tss-quick-cup-pill"
                      onClick={() => onAddSlot(p)}
                    >
                      <img {...responsiveImg(p.image, IMG_SIZES.thumb)} alt={p.name} loading="lazy" />
                      <span>{p.name.replace(' Cup', '').replace(' Parfait', '')}</span>
                      <Plus size={13} />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Complimentary Kraft Gift Note */}
            <div className="tss-gift-note-field">
              <label htmlFor="kraft-gift-note">
                <Gift size={14} /> Complimentary Handwritten Kraft Tag Note (Optional)
              </label>
              <input
                id="kraft-gift-note"
                type="text"
                maxLength={80}
                placeholder="e.g. Happy Birthday Wanjiku! Peel to indulge ♥"
                value={giftNote}
                onChange={(e) => setGiftNote(e.target.value)}
              />
            </div>

            {/* Summary & Commit Action */}
            <div className="tss-box-footer-bar">
              <div className="tss-box-pricing">
                <span>
                  {filledCount}/4 Cups Selected{' '}
                  {filledCount === 4 && <em>(10% Bundle Discount Applied!)</em>}
                </span>
                <strong>
                  {filledCount === 4 ? (
                    <>
                      <del>KES {rawSubtotal}</del> KES {discountedTotal}
                    </>
                  ) : (
                    `KES ${rawSubtotal}`
                  )}
                </strong>
              </div>

              <button
                className="tss-btn-primary"
                disabled={filledCount < 4}
                onClick={handleAddCompleteBox}
              >
                {committed ? (
                  <>
                    <Check size={17} />
                    <span>4-Pack Added to Bag!</span>
                  </>
                ) : filledCount < 4 ? (
                  <span>Add {4 - filledCount} More to Complete Box</span>
                ) : (
                  <>
                    <Package size={17} />
                    <span>Add 4-Pack Box to Bag</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
