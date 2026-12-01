import React, { useState } from 'react';
import { X, Plus, Minus, Trash2, Smartphone, MessageCircle, CheckCircle2, MapPin } from 'lucide-react';
import { IMG_SIZES, responsiveImg } from '../utils/responsiveImage';

const NAKURU_ZONES = [
  { id: 'cbd', label: 'Nakuru CBD / Town Center', fee: 80 },
  { id: 'milimani', label: 'Milimani / Section 58', fee: 120 },
  { id: 'naka', label: 'Naka / Free Area / Lanet', fee: 150 },
  { id: 'kiamunyi', label: 'Kiamunyi / Kabarak Route', fee: 180 },
  { id: 'egerton', label: 'Egerton / Njoro Campus Drop', fee: 200 },
  { id: 'pickup', label: 'Pick-Up Sealed Fresh (No Delivery Fee)', fee: 0 },
];

export default function CartDrawer({
  isOpen,
  onClose,
  items,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
}) {
  const [zone, setZone] = useState(NAKURU_ZONES[0]);
  const [customerName, setCustomerName] = useState('');
  const [mpesaPhone, setMpesaPhone] = useState('');
  const [orderPlaced, setOrderPlaced] = useState(false);

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const deliveryFee = items.length > 0 ? zone.fee : 0;
  const grandTotal = subtotal + deliveryFee;

  const buildWhatsAppUrl = () => {
    const lines = [
      `Hello *THE SWEET SPOT NAKURU*! ✨`,
      `I would like to place a Sealed Fresh order:`,
      ``,
      ...items.map((it, idx) => {
        const layerText = it.layers ? ` _(${it.layers.join(' + ')})_` : '';
        const giftText = it.giftNote ? ` [Gift Note: "${it.giftNote}"]` : '';
        return `${idx + 1}. *${it.qty}x ${it.name}* — KES ${it.price * it.qty}${layerText}${giftText}`;
      }),
      ``,
      `📍 *Delivery Zone:* ${zone.label} (KES ${deliveryFee})`,
      `💳 *Total (M-Pesa):* KES ${grandTotal}`,
      customerName ? `👤 *Name:* ${customerName}` : '',
      mpesaPhone ? `📱 *M-Pesa Contact:* ${mpesaPhone}` : '',
    ].filter(Boolean);

    return `https://wa.me/254700000000?text=${encodeURIComponent(lines.join('\n'))}`;
  };

  const handleMpesaSimulate = (e) => {
    e.preventDefault();
    setOrderPlaced(true);
    setTimeout(() => {
      setOrderPlaced(false);
      onClearCart();
      onClose();
    }, 3200);
  };

  return (
    <div className="tss-drawer-backdrop" onClick={onClose}>
      <aside
        className="tss-cart-drawer"
        data-lenis-prevent
        onClick={(e) => e.stopPropagation()}
      >
        <div className="tss-drawer-header">
          <div>
            <span className="tss-drawer-kicker">SEALED FRESH DISPATCH</span>
            <h3>Your Sweet Spot Bag</h3>
          </div>
          <button className="tss-drawer-close" onClick={onClose} aria-label="Close bag">
            <X size={20} />
          </button>
        </div>

        {orderPlaced ? (
          <div className="tss-order-success">
            <CheckCircle2 size={52} color="#78B856" />
            <h4>Order Confirmed!</h4>
            <p>
              We are assembling your fresh layers and sealing your cups right now in Nakuru. Check
              your phone for the M-Pesa prompt of <strong>KES {grandTotal}</strong>.
            </p>
          </div>
        ) : items.length === 0 ? (
          <div className="tss-drawer-empty">
            <p>Your bag is currently empty.</p>
            <span>Add a signature cup, a custom 3D creation, or a 4-pack Kraft carrier box!</span>
          </div>
        ) : (
          <>
            <div className="tss-drawer-items">
              {items.map((item) => (
                <div key={item.id} className="tss-drawer-item">
                  <img {...responsiveImg(item.image, IMG_SIZES.thumb)} alt={item.name} />
                  <div className="tss-drawer-item-body">
                    <div className="tss-drawer-item-top">
                      <strong>{item.name}</strong>
                      <button
                        onClick={() => onRemoveItem(item.id)}
                        className="tss-item-trash"
                        aria-label="Remove item"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    {item.layers && (
                      <small className="tss-item-layers-text">
                        {item.layers.slice(0, 3).join(' • ')}
                        {item.layers.length > 3 ? '…' : ''}
                      </small>
                    )}
                    {item.giftNote && (
                      <small className="tss-item-gift-tag">Gift Note: “{item.giftNote}”</small>
                    )}
                    <div className="tss-drawer-item-bottom">
                      <div className="tss-qty-stepper">
                        <button onClick={() => onUpdateQty(item.id, -1)} aria-label="Decrease">
                          <Minus size={13} />
                        </button>
                        <span>{item.qty}</span>
                        <button onClick={() => onUpdateQty(item.id, 1)} aria-label="Increase">
                          <Plus size={13} />
                        </button>
                      </div>
                      <span className="tss-item-subtotal">KES {item.price * item.qty}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <form className="tss-drawer-checkout" onSubmit={handleMpesaSimulate}>
              <div className="tss-field-row">
                <label>
                  <MapPin size={13} /> Nakuru Delivery Zone
                </label>
                <select
                  value={zone.id}
                  onChange={(e) =>
                    setZone(NAKURU_ZONES.find((z) => z.id === e.target.value) || NAKURU_ZONES[0])
                  }
                >
                  {NAKURU_ZONES.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.label} ({z.fee === 0 ? 'Free' : `KES ${z.fee}`})
                    </option>
                  ))}
                </select>
              </div>

              <div className="tss-field-two-col">
                <input
                  type="text"
                  placeholder="Your Name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  required
                />
                <input
                  type="tel"
                  placeholder="M-Pesa No (07XX...)"
                  value={mpesaPhone}
                  onChange={(e) => setMpesaPhone(e.target.value)}
                  required
                />
              </div>

              <div className="tss-totals-card">
                <div>
                  <span>Cups Subtotal</span>
                  <span>KES {subtotal}</span>
                </div>
                <div>
                  <span>Chilled Rider Dispatch</span>
                  <span>{deliveryFee === 0 ? 'FREE' : `KES ${deliveryFee}`}</span>
                </div>
                <div className="tss-grand-row">
                  <strong>Total to Pay</strong>
                  <strong>KES {grandTotal}</strong>
                </div>
              </div>

              <button type="submit" className="tss-mpesa-btn">
                <Smartphone size={17} />
                <span>Pay KES {grandTotal} via M-Pesa Express</span>
              </button>

              <a
                href={buildWhatsAppUrl()}
                target="_blank"
                rel="noreferrer"
                className="tss-whatsapp-btn"
              >
                <MessageCircle size={17} />
                <span>Send Order via WhatsApp</span>
              </a>
            </form>
          </>
        )}
      </aside>
    </div>
  );
}
