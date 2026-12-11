# Tracen Sivar — Contexto de Proyecto (Builder Day Supabase)

## 1. Visión del Producto
**Tracen Sivar** es una plataforma web interactiva inspirada en la estética y mecánicas de *Uma Musume: Pretty Derby* (Academia Tracen, cartas de apoyo SR/SSR, Winning Live), diseñada para potenciar el *Artist Alley* de convenciones de anime y eventos culturales en El Salvador (ej. Kamikaze, AniFest, bazares locales).

### Problema que resuelve
En las convenciones locales, los ilustradores independientes venden *prints*, *stickers*, *charms* y comisiones con inventario muy limitado, gestionando pedidos previos de forma desordenada por Instagram/WhatsApp y sin visibilidad de *stock* en tiempo real durante el evento.

### Propuesta de Valor y Mecánicas Core
1. **Establos / Círculos de Artistas:** Perfiles de expositores con su catálogo de mercancía clasificada por rareza (`N`, `R`, `SR`, `SSR`).
2. **Scout & Mazo de Apoyo (Wishlist + Reserva QR):** Los asistentes exploran el catálogo antes o durante el evento, arman su lista de deseos y reservan piezas generando un **Pase QR único** (UUID).
3. **Inventario en Tiempo Real ("Last Spurt"):** Cuando el artista confirma una entrega o venta directa en su mesa, el *stock* disminuye en vivo mediante **Supabase Realtime** para todos los usuarios conectados, destacando artículos con pocas unidades.
4. **Winning Live (Votación del Público en Vivo):** Los asistentes que validan al menos una compra o visita mediante QR desbloquean su voto para elegir al **MVP del Artist Alley**, reflejado en una pista de carreras animada en tiempo real.

---

## 2. Stack Tecnológico Recomendado
- **Frontend:** React + Vite + TypeScript + Tailwind CSS (o Next.js App Router).
- **Backend & BaaS:** Supabase:
  - **PostgreSQL:** Esquema relacional con funciones RPC atómicas (`FOR UPDATE`) para evitar sobreventa de inventario.
  - **Supabase Realtime:** Suscripciones a cambios en `products` (stock en vivo) y `live_votes` (carrera de votos).
  - **Supabase Auth:** Autenticación de asistentes y expositores (`role`: `'attendee'` | `'artist'`).
  - **Row Level Security (RLS):** Seguridad granular por rol y propiedad del recurso.
  - **Supabase Storage:** Bucket público `artworks` para ilustraciones y avatares de establos.
- **Librerías clave sugeridas:** `@supabase/supabase-js`, `lucide-react`, `qrcode.react` (para generar pases QR en cliente).

---

## 3. Estructura de este Paquete de Contexto
- `README.md`: Visión general, reglas de negocio y arquitectura.
- `docs/AGENT_INSTRUCTIONS.md`: Guía de estilo UI/UX (estética Tracen / Uma Musume + identidad salvadoreña) e instrucciones para el agente de desarrollo (Antigravity).
- `supabase/migrations/001_schema_and_rls.sql`: Script SQL completo listo para ejecutar en Supabase (tablas, RLS, función RPC atómica `reserve_item`, triggers y publicación Realtime).
- `supabase/seed.sql`: Datos de prueba realistas con artistas, productos SR/SSR y temática local de El Salvador para la demo del Builder Day.

## 4. Ejecutar la aplicación

No abras `index.html` con doble clic: Vite debe servir el proyecto para compilar React y sus módulos.

1. Copia `.env.example` a `.env` y coloca la URL del proyecto y su publishable key.
2. Ejecuta `npm install` y `npm run dev` desde esta carpeta.
3. Abre la dirección local que Vite muestra en la terminal (normalmente `http://localhost:5173`).
4. En Supabase, abre **SQL Editor**, ejecuta `supabase/migrations/001_schema_and_rls.sql` y después crea usuarios de prueba y los productos para el catálogo. `supabase/seed.sql` contiene ejemplos que debes completar con UUIDs de perfiles existentes.

La clave del frontend se guarda en `.env`, archivo ignorado por Git. Nunca uses una `service_role` o Secret key en el navegador.

## 5. Publicar en GitHub Pages

El workflow `.github/workflows/deploy.yml` publica automáticamente al hacer push a `main`. En GitHub, configura **Settings → Secrets and variables → Actions**: crea la variable `VITE_SUPABASE_URL` y el secret `VITE_SUPABASE_ANON_KEY`. En **Settings → Pages**, elige **GitHub Actions** como fuente. La carpeta Pages usa el nombre del repositorio para ajustar la ruta base.
