-- =============================================================================
-- THE SWEET SPOT NAKURU — Seed Settings, Delivery Zones, Menu & Customizer
-- =============================================================================

-- 1. Storefront & Operations Settings
insert into public.settings (key, value, is_public) values
  ('business_name', '"The Sweet Spot"'::jsonb, true),
  ('tagline', '"Sealed Fresh • Peel to Indulge"'::jsonb, true),
  ('city', '"Nakuru, Kenya"'::jsonb, true),
  ('whatsapp_number', '"254701502683"'::jsonb, true),
  ('site_url', '"https://sweetspot-ke.vercel.app/"'::jsonb, true),
  ('instagram_handle', '"thesweetspot.nakuru"'::jsonb, true),
  ('operating_hours', '"Daily 8:00 AM – 8:30 PM"'::jsonb, true),
  ('four_pack_discount_pct', '10'::jsonb, true),
  ('orders_open', 'true'::jsonb, true),
  ('mpesa_till', '""'::jsonb, false)
on conflict (key) do update set
  value = excluded.value,
  is_public = excluded.is_public,
  updated_at = now();

-- 2. Nakuru Delivery Zones
insert into public.delivery_zones (id, label, fee_kes, eta_minutes, active, sort_order) values
  ('cbd',      'Nakuru CBD / Town Center',              80,  25, true, 1),
  ('milimani', 'Milimani / Section 58',                120,  30, true, 2),
  ('naka',     'Naka / Free Area / Lanet',             150,  35, true, 3),
  ('kiamunyi', 'Kiamunyi / Kabarak Route',             180,  40, true, 4),
  ('egerton',  'Egerton / Njoro Campus Drop',          200,  45, true, 5),
  ('pickup',   'Pick-Up Sealed Fresh (No Delivery Fee)', 0,  15, true, 6)
on conflict (id) do update set
  label = excluded.label,
  fee_kes = excluded.fee_kes,
  eta_minutes = excluded.eta_minutes,
  active = excluded.active,
  sort_order = excluded.sort_order;

-- 3. Menu Items (All 12 Creations from The Sweet Spot Storefront)
insert into public.menu_items (
  id, name, category, price_kes, badge, calories, prep_tag,
  image_url, hover_image_url, accent_hex, layers, description, in_stock, sort_order, active
) values
  (
    'ruby-strawberry-cheesecake',
    'Ruby Strawberry Cheesecake Cup',
    'berries',
    250,
    'Bestseller',
    '390 kcal',
    'Sealed Fresh Daily',
    '/images/brand/strawberry-cheesecake-solo.jpg',
    '/images/brand/spoon-indulge-scoop.jpg',
    '#D92643',
    '["Golden Butter Biscuit Base","Velvet Cream Cheese Mousse","Wall-Pressed Fresh Strawberries","House Ruby Berry Glaze"]'::jsonb,
    'Our runaway icon. Crisp buttery biscuit crumble beneath cloud-whipped cheesecake mousse, ringed with fresh sliced strawberries and glossy house-simmered berry compote.',
    true, 1, true
  ),
  (
    'midnight-oreo-fudge',
    'Midnight Oreo & Dark Fudge Cup',
    'cakes',
    280,
    'Fan Favorite',
    '460 kcal',
    '70% Dark Ganache',
    '/images/brand/oreo-fudge-solo.jpg',
    '/images/brand/trio-lineup-mpesa.jpg',
    '#8B5E3C',
    '["Crushed Dark Cocoa Crumb","Cookies & Cream Speckled Mousse","Silky 70% Chocolate Ganache","Chunky Oreo & Drizzle Crown"]'::jsonb,
    'Double-layered cookies-and-cream mousse divided by a thick belt of glossy dark chocolate fudge ganache, crowned with hand-broken Oreo chunks.',
    true, 2, true
  ),
  (
    'nakuru-espresso-tiramisu',
    'Nakuru Espresso Tiramisu Cup',
    'cakes',
    320,
    'Chef Signature',
    '420 kcal',
    'Kenyan AA Espresso',
    '/images/brand/passion-tiramisu-duo.jpg',
    '/images/brand/four-signature-lineup.jpg',
    '#C48A52',
    '["Kenyan AA Espresso Sponge","Whipped Italian-Style Mascarpone","Spiced Caramelized Biscuit Crumb","Dutch Cocoa Velvet Dusting"]'::jsonb,
    'Sponge cubes kissed with freshly pulled Kenyan AA espresso, layered twice with silky mascarpone cream and finished under a snowfall of rich Dutch cocoa.',
    true, 3, true
  ),
  (
    'passionfruit-gold-cheesecake',
    'Passionfruit Gold Parfait',
    'mixed-fruits',
    250,
    'Tropical Zest',
    '365 kcal',
    'Rift Valley Passion',
    '/images/brand/four-signature-lineup.jpg',
    '/images/brand/passion-tiramisu-duo.jpg',
    '#F5A623',
    '["Toasted Biscuit Crumb","Madagascar Vanilla Cream","Tangy Golden Passionfruit Curd","Crunchy Whole Passion Seeds"]'::jsonb,
    'Bright, sun-drenched Rift Valley passionfruit curd poured generously over cool vanilla bean cheesecake cream and buttery golden crumbs.',
    true, 4, true
  ),
  (
    'house-special-fruit-cocktail',
    'House Special Layered Fruit Cocktail',
    'cocktails',
    300,
    'Signature Cocktail',
    '340 kcal',
    '100% Fresh Fruit Puree',
    '/images/editorial/fruit-cocktail-special.jpg',
    '/images/editorial/mixed-fruits-cup.jpg',
    '#FF6B35',
    '["Velvety Alphonso Mango & Berry Puree Bands","Diced Papaya, Banana & Blueberries","Tangy Passionfruit Pulp","Whipped Cream, Cashews & Pistachios"]'::jsonb,
    'An East African classic reimagined in luxury form: alternating ribbons of thick mango and ruby berry puree packed with diced orchard fruits, crowned with cream, whole cashews, and crushed pistachios.',
    true, 5, true
  ),
  (
    'orchard-emerald-mixed-fruit',
    'Orchard Kiwi, Mango & Granola Cup',
    'mixed-fruits',
    200,
    'Morning Glow',
    '310 kcal',
    'Honey-Toasted Crunch',
    '/images/editorial/mixed-fruits-cup.jpg',
    '/images/editorial/fruit-cocktail-special.jpg',
    '#68B643',
    '["Ripe Diced Mango Cushion","Emerald Kiwi & Golden Pineapple","Ruby Pomegranate Jewels","Greek Yogurt, Granola & Whole Almonds"]'::jsonb,
    'Refreshing, vibrant, and naturally energizing: sweet mango cubes, sliced emerald kiwi, golden pineapple, pomegranate arils, strained Greek yogurt, and honey-toasted almond granola.',
    true, 6, true
  ),
  (
    'forest-triple-berry-trifle',
    'Forest Triple-Berry Sponge Trifle',
    'berries',
    320,
    'Limited Harvest',
    '380 kcal',
    '3-Berry Compote',
    '/images/editorial/berry-bliss-medley.jpg',
    '/images/brand/strawberry-cheesecake-solo.jpg',
    '#9B287B',
    '["Vanilla Butter Sponge Cubes","Blackberries, Blueberries & Raspberries","Double Mascarpone Custard","Warm Mulberry-Berry Drizzle"]'::jsonb,
    'Plump blackberries, highland blueberries, and ruby raspberries nestled between fluffy vanilla sponge cubes and double mascarpone cream.',
    true, 7, true
  ),
  (
    'salted-caramel-nut-cake',
    'Salted Caramel, Pecan & Almond Cake Cup',
    'cakes',
    350,
    'Pure Decadence',
    '510 kcal',
    'Slow-Roasted Nuts',
    '/images/editorial/nutty-caramel-cake-cup.jpg',
    '/images/brand/oreo-fudge-solo.jpg',
    '#D4813B',
    '["Moist Dark Chocolate Sponge Cubes","Warm Sea-Salt Caramel Ribbons","Whipped Hazelnut Praline Cream","Roasted Whole Almonds, Pecans & Biscuit"]'::jsonb,
    'Rich chocolate cake chunks drenched in golden sea-salt caramel, layered with nutty praline cream, spiced biscuit crunch, and crowned generously with roasted almonds and pecans.',
    true, 8, true
  ),
  (
    'crimson-passion-berry-cooler',
    'Sunset Berry & Passion Velvet Cocktail',
    'cocktails',
    220,
    'Chilled Refresher',
    '295 kcal',
    'Zero Refined Sugar Option',
    '/images/brand/spoon-indulge-scoop.jpg',
    '/images/editorial/fruit-cocktail-special.jpg',
    '#E84855',
    '["Chilled Strawberry-Guava Nectar","Diced Pineapple, Apple & Kiwi","Swirled Vanilla Yogurt Cloud","Toasted Almond Slivers & Mint"]'::jsonb,
    'Cool, spoonable tropical cocktail brimming with crisp diced fruits suspended in ruby strawberry-passion nectar and topped with a light yogurt swirl and toasted almonds.',
    true, 9, true
  ),
  (
    'highland-berry-cookie-crunch',
    'Strawberry & Oreo Crunch Parfait',
    'berries',
    270,
    'Dual Texture',
    '430 kcal',
    'Berries + Dark Cookie',
    '/images/brand/trio-lineup-mpesa.jpg',
    '/images/brand/spoon-indulge-scoop.jpg',
    '#C82349',
    '["Dark Cocoa Biscuit Base","Vanilla Cheesecake Whip","Fresh Sliced Ruby Strawberries","Crushed Oreo & Berry Compote Crown"]'::jsonb,
    'Where dark cocoa crunch meets juicy Naivasha strawberries—layered with velvety cheesecake cream and a tangy ruby compote finish.',
    true, 10, true
  ),
  (
    'rift-valley-sunshine-medley',
    'Classic Mixed Fruit Cup',
    'mixed-fruits',
    150,
    'Daily Essential',
    '280 kcal',
    'Raw Acacia Honey',
    '/images/brand/four-pack-carrier.jpg',
    '/images/editorial/mixed-fruits-cup.jpg',
    '#EAA221',
    '["Golden Pineapple & Papaya","Sweet Ripe Mango & Banana","Passionfruit & Raw Honey Drizzle","Fresh Mint Sprig"]'::jsonb,
    'Sun-ripened Rift Valley orchard fruits glazed lightly with raw highland honey for effortless everyday refreshment.',
    true, 11, true
  ),
  (
    'royal-pistachio-mango-cocktail',
    'Royal Mango, Cream & Pistachio Cocktail',
    'cocktails',
    350,
    'Luxury Reserve',
    '395 kcal',
    'Roasted Pistachios',
    '/images/editorial/fruit-cocktail-special.jpg',
    '/images/editorial/nutty-caramel-cake-cup.jpg',
    '#F08A24',
    '["Thick Cold-Pressed Mango Velouté","Fresh Strawberries, Banana & Kiwi","Madagascar Vanilla Cream Swirl","Whole Cashews & Crushed Pistachios"]'::jsonb,
    'Velvety cold-pressed mango nectar alternating with ruby berry puree, loaded with fresh fruit cubes and crowned with whipped cream and emerald pistachios.',
    true, 12, true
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

-- 4. Customizer Options (5 Layers)
insert into public.customizer_options (id, group_key, name, price_kes, meta, in_stock, sort_order) values
  -- Base
  ('golden-sponge',     'base',    'Vanilla Sponge & Butter Crumb',          80, '{"color":"#D99B4E","crumbColor":"#C48437"}'::jsonb, true, 1),
  ('dark-oreo-base',    'base',    'Dark Cocoa Oreo Crumb',                  90, '{"color":"#211917","crumbColor":"#171110"}'::jsonb, true, 2),
  ('espresso-lotus',    'base',    'Espresso Soaked Lotus Base',            100, '{"color":"#9E5D2B","crumbColor":"#82491E"}'::jsonb, true, 3),
  ('red-velvet',        'base',    'Crimson Red Velvet Cake Cubes',         100, '{"color":"#8F1D2C","crumbColor":"#6E1420"}'::jsonb, true, 4),
  -- Cream
  ('mascarpone-vanilla','cream',   'Madagascar Vanilla Mascarpone',          60, '{"color":"#FFF8EB"}'::jsonb, true, 1),
  ('cookies-cream',     'cream',   'Speckled Cookies & Cream Whip',          70, '{"color":"#EFE9E0"}'::jsonb, true, 2),
  ('strawberry-silk',   'cream',   'Blush Strawberry Cheesecake Silk',       70, '{"color":"#FFE0E6"}'::jsonb, true, 3),
  ('mango-passion-whip','cream',   'Golden Mango-Passion Mousse',            70, '{"color":"#FFE6A8"}'::jsonb, true, 4),
  -- Fruits
  ('ruby-berries',      'fruits',  'Sliced Strawberries & Berry Glaze',      70, '{"compoteColor":"#A80F29","fruitColor":"#D61C38"}'::jsonb, true, 1),
  ('passion-mango',     'fruits',  'Passionfruit Curd & Ripe Mango',         60, '{"compoteColor":"#EB9807","fruitColor":"#FFA600"}'::jsonb, true, 2),
  ('triple-forest',     'fruits',  'Blueberries, Blackberries & Plum',       80, '{"compoteColor":"#59114D","fruitColor":"#2E2963"}'::jsonb, true, 3),
  ('kiwi-tropical',     'fruits',  'Emerald Kiwi, Pineapple & Honey',        65, '{"compoteColor":"#D99B16","fruitColor":"#56AB2F"}'::jsonb, true, 4),
  -- Cookies
  ('oreo-fudge',        'cookies', 'Crushed Oreos & 70% Dark Ganache',       50, '{"fudgeColor":"#1C0D08","showCookies":true}'::jsonb, true, 1),
  ('lotus-caramel',     'cookies', 'Caramelized Biscuits & Sea-Salt Caramel',55, '{"fudgeColor":"#B8621B","showCookies":true}'::jsonb, true, 2),
  ('wafer-white-choc',  'cookies', 'Crisp Wafer Sticks & White Choc',        45, '{"fudgeColor":"#F2DEC1","showCookies":true}'::jsonb, true, 3),
  ('pure-fruit-clean',  'cookies', 'No Cookies (Pure Fruit & Cream)',         0, '{"fudgeColor":"#A80F29","showCookies":false}'::jsonb, true, 4),
  -- Nuts
  ('almonds-pistachio', 'nuts',    'Roasted Almonds & Emerald Pistachios',   45, '{"nutColor":"#8A4A21","shardColor":"#76B041","showNuts":true}'::jsonb, true, 1),
  ('coastal-cashews',   'nuts',    'Toasted Kenyan Cashews & Pecans',        50, '{"nutColor":"#C68B49","shardColor":"#D8A467","showNuts":true}'::jsonb, true, 2),
  ('honey-granola',     'nuts',    'Honey-Oat Granola Clusters',             35, '{"nutColor":"#B87A35","shardColor":"#E0AE63","showNuts":true}'::jsonb, true, 3),
  ('nut-free',          'nuts',    'Nut-Free (Fresh Mint Crown Only)',        0, '{"nutColor":"#8A4A21","shardColor":"#76B041","showNuts":false}'::jsonb, true, 4)
on conflict (id) do update set
  group_key = excluded.group_key,
  name = excluded.name,
  price_kes = excluded.price_kes,
  meta = excluded.meta,
  in_stock = excluded.in_stock,
  sort_order = excluded.sort_order;
