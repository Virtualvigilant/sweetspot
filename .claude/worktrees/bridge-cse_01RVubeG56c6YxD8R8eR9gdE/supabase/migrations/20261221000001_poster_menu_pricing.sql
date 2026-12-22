-- =============================================================================
-- THE SWEET SPOT NAKURU — Printed Menu Pricing (Every Cup KES 150 – 350)
-- =============================================================================

-- 1. Cup prices
update public.menu_items as m
set price_kes = v.price_kes
from (values
  ('ruby-strawberry-cheesecake',     250),
  ('midnight-oreo-fudge',            280),
  ('nakuru-espresso-tiramisu',       320),
  ('passionfruit-gold-cheesecake',   250),
  ('house-special-fruit-cocktail',   300),
  ('orchard-emerald-mixed-fruit',    200),
  ('forest-triple-berry-trifle',     320),
  ('salted-caramel-nut-cake',        350),
  ('crimson-passion-berry-cooler',   220),
  ('highland-berry-cookie-crunch',   270),
  ('rift-valley-sunshine-medley',    150),
  ('royal-pistachio-mango-cocktail', 350)
) as v(id, price_kes)
where m.id = v.id;

-- 2. New: Vanilla Sponge Mini (KES 150)
insert into public.menu_items (
  id, name, category, price_kes, badge, calories, prep_tag,
  image_url, hover_image_url, accent_hex, layers, description, in_stock, sort_order, active
) values (
  'vanilla-sponge-mini',
  'Vanilla Sponge Mini Cup',
  'cakes',
  150,
  'Everyday Treat',
  '260 kcal',
  'Mini Size',
  '/images/brand/four-signature-lineup.jpg',
  '/images/brand/spoon-indulge-scoop.jpg',
  '#E5A952',
  '["Golden Butter Biscuit Crumb","Warm Vanilla Sponge Cubes","Velvet Vanilla Cream","Butter Crumb Crown"]'::jsonb,
  'Our petite everyday treat: warm Madagascar vanilla sponge cubes and buttery biscuit crumb folded through velvet cream.',
  true, 13, true
)
on conflict (id) do update set
  name = excluded.name,
  category = excluded.category,
  price_kes = excluded.price_kes,
  badge = excluded.badge,
  calories = excluded.calories,
  prep_tag = excluded.prep_tag,
  image_url = excluded.image_url,
  hover_image_url = excluded.hover_image_url,
  accent_hex = excluded.accent_hex,
  layers = excluded.layers,
  description = excluded.description,
  in_stock = excluded.in_stock,
  sort_order = excluded.sort_order,
  active = excluded.active;

-- 3. Build Your Own Custom Cup — from KES 180 (cheapest base + cream + fruit, no extras)
update public.customizer_options as c
set price_kes = v.price_kes
from (values
  ('golden-sponge',       70),
  ('dark-oreo-base',      80),
  ('espresso-lotus',      90),
  ('red-velvet',          90),
  ('mascarpone-vanilla',  50),
  ('cookies-cream',       60),
  ('strawberry-silk',     60),
  ('mango-passion-whip',  60)
) as v(id, price_kes)
where c.id = v.id;
