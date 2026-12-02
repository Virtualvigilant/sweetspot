import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;

/**
 * Fetches live menu items, Nakuru delivery zones, and public storefront settings
 * from Supabase. Returns null fields gracefully if unavailable so static fallbacks work.
 */
export async function fetchStorefrontData() {
  if (!supabase) return { products: null, zones: null, settings: null };

  const [menuRes, zonesRes, settingsRes] = await Promise.all([
    supabase
      .from('menu_items')
      .select('*')
      .eq('active', true)
      .order('sort_order', { ascending: true }),
    supabase
      .from('delivery_zones')
      .select('*')
      .eq('active', true)
      .order('sort_order', { ascending: true }),
    supabase.from('settings').select('key, value').eq('is_public', true),
  ]);

  const products =
    !menuRes.error && Array.isArray(menuRes.data) && menuRes.data.length > 0
      ? menuRes.data.map((row) => ({
          id: row.id,
          name: row.name,
          category: row.category,
          price: row.price_kes,
          badge: row.badge,
          calories: row.calories,
          prepTag: row.prep_tag,
          image: row.image_url,
          hoverImage: row.hover_image_url,
          accent: row.accent_hex,
          layers: Array.isArray(row.layers) ? row.layers : [],
          description: row.description,
          inStock: row.in_stock,
        }))
      : null;

  const zones =
    !zonesRes.error && Array.isArray(zonesRes.data) && zonesRes.data.length > 0
      ? zonesRes.data.map((z) => ({
          id: z.id,
          label: z.label,
          fee: z.fee_kes,
          etaMinutes: z.eta_minutes,
        }))
      : null;

  const settings =
    !settingsRes.error && Array.isArray(settingsRes.data)
      ? Object.fromEntries(settingsRes.data.map((s) => [s.key, s.value]))
      : null;

  return { products, zones, settings };
}

/**
 * Persists a customer order atomically via the hardened Postgres RPC
 * `create_sweetspot_order(payload jsonb)`.
 */
export async function submitSweetSpotOrder(payload) {
  if (!supabase) {
    throw new Error('Supabase is not configured yet.');
  }
  const { data, error } = await supabase.rpc('create_sweetspot_order', { payload });
  if (error) {
    throw new Error(error.message || 'Could not place order. Please try again.');
  }
  return data;
}

/**
 * Looks up a customer order by order_ref (e.g. SS-2026-0001) + Kenyan phone number.
 */
export async function lookupSweetSpotOrder(orderRef, phone) {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('lookup_sweetspot_order', {
    p_order_ref: orderRef,
    p_phone: phone,
  });
  if (error) throw new Error(error.message);
  return data;
}
