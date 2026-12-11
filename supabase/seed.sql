-- ============================================================================
-- TRACEN SIVAR - DATOS DE PRUEBA (SEED) PARA DEMO EN VIVO
-- Nota: Para insertar perfiles vinculados a auth.users, crea primero 2 o 3
-- usuarios de prueba desde Authentication -> Users en el Dashboard de Supabase
-- o ejecuta este bloque reemplazando los UUIDs si deseas datos precargados.
-- ============================================================================

-- Ejemplo de inserción directa si se desactiva temporalmente la FK o usando usuarios reales:
/*
INSERT INTO public.profiles (id, username, role, stable_name, booth_number, bio)
VALUES
  ('00000000-0000-0000-0000-000000000001', 'fer_art', 'artist', 'Establo Cuscatlán Art', 'Mesa A-01', 'Ilustraciones cel-shaded, prints holográficos y fanart de Uma Musume y fighting games.'),
  ('00000000-0000-0000-0000-000000000002', 'sakura_sv', 'artist', 'Círculo Torogoz', 'Mesa A-04', 'Stickers resistentes al agua, charms acrílicos y retratos chibi en vivo.');

INSERT INTO public.products (artist_id, title, description, category, rarity, price, stock)
VALUES
  ('00000000-0000-0000-0000-000000000001', 'Print Holográfico Oguri Cap - Sivar Edition', 'Print tamaño tabloide acabado brillante con marco dorado.', 'print', 'SSR', 8.00, 4),
  ('00000000-0000-0000-0000-000000000001', 'Pack Stickers Chibi Tracen (5 uds)', 'Vinilo laminado matte ideal para laptops y termos.', 'sticker', 'SR', 3.50, 15),
  ('00000000-0000-0000-0000-000000000002', 'Acrylic Charm Tokai Teio & Torogoz', 'Llavero acrílico doble cara de 6cm con broche estrella.', 'charm', 'SSR', 6.00, 3);
*/
