# Instrucciones para Antigravity (Guía de Desarrollo & UI/UX)

## Objetivo
Construir un MVP funcional, rápido y visualmente impactante de **Tracen Sivar** para presentar en el **Builder Day de Supabase** en El Salvador.

## Directrices de Diseño (UI/UX)
1. **Estética Visual ("Tracen Academy x Sivar"):**
   - Paleta principal: Blanco limpio y grises suaves de fondo, acentos en **Verde Esmeralda / Césped de Hipódromo** (`#10B981` / `#059669`), **Dorado / Ámbar** (`#F59E0B`) para elementos `SSR` y coronas de ganador, y **Azul Índigo / Celeste** (`#0284C7`) en guiño a El Salvador y al uniforme de la Academia Tracen.
   - Tipografía moderna y legibilidad alta en dispositivos móviles (pensado para usarse dentro de una convención con datos móviles).
2. **Componentes Clave:**
   - **Tarjetas de Producto estilo Carta Gacha:** Mostrar imagen de la obra, nombre del artista/establo, precio en USD (`$`), insignia de rareza (`SR` en plateado/morado, `SSR` con borde dorado brillante) y contador de `stock` en vivo con indicador pulsante si `stock <= 3` (*"¡Last Spurt!"*).
   - **Modal de Reserva & Pase QR:** Al reservar un artículo, invocar la función RPC `reserve_item` de Supabase y mostrar un código QR claro con el `qr_token` para que el expositor lo escanee o valide.
   - **Panel de Expositor (Modo Mesa):** Vista rápida donde el artista ve sus reservas pendientes, puede confirmar entregas (cambiando `status` a `'completed'`) o registrar ventas en mostrador (`stock - 1`).
   - **Pista "Winning Live" (Podio en Tiempo Real):** Barra o pista horizontal donde los avatares de los artistas avanzan según su conteo de votos en `live_votes`, actualizándose sin recargar la página mediante `supabase.channel()`.

## Reglas Técnicas Estrictas
- **Nunca descontar stock desde el cliente con un simple `UPDATE`:** Utilizar siempre las funciones RPC `reserve_item` y `confirm_or_direct_sale` definidas en `001_schema_and_rls.sql` para garantizar atomicidad y respetar RLS.
- **Suscripciones Realtime:** Asegurarse de limpiar los canales (`supabase.removeChannel(channel)`) en el `useEffect` de React para evitar fugas de memoria durante la demo.
- **Manejo de Errores:** Mostrar mensajes claros en español si un artículo se agota justo antes de confirmar la reserva.
