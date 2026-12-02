import React, { useEffect, useState } from 'react';
import {
  X,
  Plus,
  Minus,
  Trash2,
  Smartphone,
  MessageCircle,
  CheckCircle2,
  MapPin,
  Loader2,
} from 'lucide-react';
import { IMG_SIZES, responsiveImg } from '../utils/responsiveImage';
import { isSupabaseConfigured, submitSweetSpotOrder } from '../lib/supabase';

const DEFAULT_NAKURU_ZONES = [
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
  zones,
  whatsappNumber = '254701502683',
  onUpdateQty,
  onRemoveItem,
  onClearCart,
}) {
  const activeZones = zones?.length ? zones : DEFAULT_NAKURU_ZONES;
  const [zone, setZone] = useState(activeZones[0]);
  const [customerName, setCustomerName] = useState('');
  const [mpesaPhone, setMpesaPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  useEffect(() => {
    setZone((prev) => activeZones.find((z) => z.id === prev?.id) || activeZones[0]);
  }, [activeZones]);

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const deliveryFee = items.length > 0 ? zone.fee : 0;
  const grandTotal = subtotal + deliveryFee;

  const cleanWhatsApp = String(whatsappNumber || '254701502683').replace(/[^\d]/g, '');

  const buildWhatsAppUrl = (orderRef = null, orderItems = items, orderTotal = grandTotal) => {
    const lines = [
      `Hello *THE SWEET SPOT NAKURU*! ✨`,
      orderRef
        ? `I just placed a Sealed Fresh order (*Ref: ${orderRef}*):`
        : `I would like to place a Sealed Fresh order:`,
      ``,
      ...orderItems.map((it, idx) => {
        const layerText = it.layers?.length ? ` _(${it.layers.join(' + ')})_` : '';
        const giftText = it.giftNote ? ` [Gift Note: "${it.giftNote}"]` : '';
        return `${idx + 1}. *${it.qty}x ${it.name}* — KES ${it.price * it.qty}${layerText}${giftText}`;
      }),
      ``,
      `📍 *Delivery Zone:* ${zone.label} (KES ${deliveryFee})`,
      deliveryAddress ? `🏠 *Landmark / Hostel:* ${deliveryAddress}` : '',
      `💳 *Total (M-Pesa):* KES ${orderTotal}`,
      customerName ? `👤 *Name:* ${customerName}` : '',
      mpesaPhone ? `📱 *M-Pesa Contact:* ${mpesaPhone}` : '',
    ].filter(Boolean);

    return `https://wa.me/${cleanWhatsApp}?text=${encodeURIComponent(lines.join('\n'))}`;
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (submitting || items.length === 0) return;

    setSubmitError('');
    setSubmitting(true);

    const snapshotItems = items.map((it) => ({ ...it }));
    const snapshotTotal = grandTotal;

    try {
      let orderResult = { order_ref: null, total_kes: snapshotTotal };

      if (isSupabaseConfigured) {
        orderResult = await submitSweetSpotOrder({
          customer_name: customerName.trim(),
          customer_phone: mpesaPhone.trim(),
          zone_id: zone.id,
          zone_label: zone.label,
          delivery_fee_kes: deliveryFee,
          delivery_address: deliveryAddress.trim(),
          source: 'web',
          items: snapshotItems.map((it) => ({
            id: it.id,
            name: it.name,
            qty: it.qty,
            price: it.price,
            isBox: Boolean(it.isBox),
            isCustom: Boolean(it.isCustom || String(it.id).startsWith('custom-')),
            layers: it.layers || [],
            giftNote: it.giftNote || null,
          })),
        });
      }

      setConfirmedOrder({
        ref: orderResult?.order_ref || 'SS-ORDER',
        total: orderResult?.total_kes ?? snapshotTotal,
        whatsappUrl: buildWhatsAppUrl(
          orderResult?.order_ref || null,
          snapshotItems,
          orderResult?.total_kes ?? snapshotTotal
        ),
      });
      onClearCart();
    } catch (err) {
      setSubmitError(err.message || 'Could not save order. Please try again or order via WhatsApp.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setConfirmedOrder(null);
    setSubmitError('');
    onClose();
  };

  return (
    <div className="tss-drawer-backdrop" onClick={handleClose}>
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
          <button className="tss-drawer-close" onClick={handleClose} aria-label="Close bag">
            <X size={20} />
          </button>
        </div>

        {confirmedOrder ? (
          <div className="tss-order-success">
            <CheckCircle2 size={52} color="#78B856" />
            <h4>Order Confirmed!</h4>
            <p style={{ fontWeight: 700, letterSpacing: '0.06em', color: 'var(--kraft-gold)' }}>
              REF: {confirmedOrder.ref}
            </p>
            <p>
              Your order of <strong>KES {confirmedOrder.total}</strong> is saved in our kitchen
              queue in Nakuru. Tap below to send your reference on WhatsApp for express dispatch &amp;
              M-Pesa confirmation.
            </p>
            <a
              href={confirmedOrder.whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="tss-whatsapp-btn"
              style={{ marginTop: '1rem', width: '100%' }}
            >
              <MessageCircle size={17} />
              <span>Confirm on WhatsApp ({confirmedOrder.ref})</span>
            </a>
            <button
              type="button"
              onClick={handleClose}
              style={{
                marginTop: '0.75rem',
                fontSize: '0.85rem',
                color: 'var(--cream-400)',
                textDecoration: 'underline',
              }}
            >
              Back to Menu
            </button>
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
                    {item.layers?.length > 0 && (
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

            <form className="tss-drawer-checkout" onSubmit={handlePlaceOrder}>
              <div className="tss-field-row">
                <label>
                  <MapPin size={13} /> Nakuru Delivery Zone
                </label>
                <select
                  value={zone.id}
                  onChange={(e) =>
                    setZone(activeZones.find((z) => z.id === e.target.value) || activeZones[0])
                  }
                >
                  {activeZones.map((z) => (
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

              {zone.id !== 'pickup' && (
                <div className="tss-field-row">
                  <input
                    type="text"
                    placeholder="Hostel / Estate / Landmark (Optional)"
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                  />
                </div>
              )}

              {submitError && (
                <p style={{ color: '#ff6b7a', fontSize: '0.8rem', marginBottom: '0.5rem' }}>
                  {submitError}
                </p>
              )}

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

              <button type="submit" className="tss-mpesa-btn" disabled={submitting}>
                {submitting ? <Loader2 size={17} className="animate-spin" /> : <Smartphone size={17} />}
                <span>
                  {submitting ? 'Saving Order...' : `Place Order · KES ${grandTotal} (M-Pesa)`}
                </span>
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
