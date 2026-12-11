-- ============================================================================
-- TRACEN SIVAR - ESQUEMA DE BASE DE DATOS, RLS, RPC Y REALTIME (SUPABASE)
-- ============================================================================

-- Extensiones necesarias
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. TABLA DE PERFILES (Artistas/Establos y Asistentes)
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    username TEXT UNIQUE NOT NULL,
    role TEXT NOT NULL DEFAULT 'attendee' CHECK (role IN ('artist', 'attendee')),
    stable_name TEXT, -- Nombre del stand o círculo artístico (si role = 'artist')
    booth_number TEXT, -- Ej: "Mesa A-12"
    bio TEXT,
    avatar_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Crear el perfil base al registrarse. El rol siempre inicia como asistente.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_username TEXT;
BEGIN
    v_username := COALESCE(NULLIF(NEW.raw_user_meta_data->>'username', ''), split_part(COALESCE(NEW.email, 'artista'), '@', 1));
    INSERT INTO public.profiles (id, username, role)
    VALUES (NEW.id, v_username || '_' || substr(NEW.id::text, 1, 6), 'attendee');
    RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.prevent_self_role_change()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF auth.uid() IS NOT NULL AND NEW.role <> OLD.role THEN
        RAISE EXCEPTION 'No puedes cambiar tu propio rol';
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_prevent_self_role_change
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.prevent_self_role_change();

-- 2. TABLA DE PRODUCTOS (Catálogo del Artist Alley)
CREATE TABLE public.products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    artist_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    category TEXT NOT NULL CHECK (category IN ('print', 'sticker', 'charm', 'commission', 'other')),
    rarity TEXT NOT NULL DEFAULT 'SR' CHECK (rarity IN ('N', 'R', 'SR', 'SSR')),
    price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
    stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
    image_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. TABLA DE RESERVAS / VENTAS CON QR
CREATE TABLE public.reservations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    attendee_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
    qr_token UUID NOT NULL UNIQUE DEFAULT gen_random_uuid(),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'cancelled')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. TABLA DE VOTOS EN VIVO ("WINNING LIVE")
CREATE TABLE public.live_votes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    voter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    artist_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    event_code TEXT NOT NULL DEFAULT 'SIVAR-2026',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (voter_id, event_code) -- Un voto por asistente por evento
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.live_votes ENABLE ROW LEVEL SECURITY;

-- Políticas para PROFILES
CREATE POLICY "Perfiles visibles para todos"
    ON public.profiles FOR SELECT USING (true);

CREATE POLICY "Usuarios pueden crear su propio perfil"
    ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Usuarios pueden actualizar su propio perfil"
    ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Políticas para PRODUCTS
CREATE POLICY "Catalogo visible para todos"
    ON public.products FOR SELECT USING (true);

CREATE POLICY "Solo artistas crean productos"
    ON public.products FOR INSERT
    WITH CHECK (
        auth.uid() = artist_id AND
        EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'artist')
    );

CREATE POLICY "Artistas editan sus propios productos"
    ON public.products FOR UPDATE
    USING (auth.uid() = artist_id);

-- Políticas para RESERVATIONS
CREATE POLICY "Asistentes y artistas involucrados ven reservas"
    ON public.reservations FOR SELECT
    USING (
        auth.uid() = attendee_id OR
        EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.artist_id = auth.uid())
    );

CREATE POLICY "Artistas actualizan estado de reservas de sus productos"
    ON public.reservations FOR UPDATE
    USING (
        EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.artist_id = auth.uid())
    );

-- Políticas para LIVE_VOTES
CREATE POLICY "Votos visibles para todos para el podio en vivo"
    ON public.live_votes FOR SELECT USING (true);

CREATE POLICY "Usuarios autenticados pueden emitir su voto"
    ON public.live_votes FOR INSERT
    WITH CHECK (auth.uid() = voter_id);

-- ============================================================================
-- FUNCIONES RPC ATÓMICAS (EVITAN CONCURRENCIA / SOBREVENTA)
-- ============================================================================

-- Reservar producto y descontar stock de forma segura
CREATE OR REPLACE FUNCTION public.reserve_item(
    p_product_id UUID,
    p_quantity INTEGER DEFAULT 1
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_current_stock INTEGER;
    v_reservation_id UUID;
    v_qr_token UUID;
    v_user_id UUID := auth.uid();
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Usuario no autenticado';
    END IF;

    IF p_quantity <= 0 THEN
        RAISE EXCEPTION 'La cantidad debe ser mayor a cero';
    END IF;

    -- Bloqueo pesimista sobre la fila del producto
    SELECT stock INTO v_current_stock
    FROM public.products
    WHERE id = p_product_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Producto no encontrado';
    END IF;

    IF v_current_stock < p_quantity THEN
        RAISE EXCEPTION 'Stock insuficiente. Solo quedan % unidades.', v_current_stock;
    END IF;

    -- Descontar inventario
    UPDATE public.products
    SET stock = stock - p_quantity
    WHERE id = p_product_id;

    -- Crear reserva con token QR
    INSERT INTO public.reservations (attendee_id, product_id, quantity, status)
    VALUES (v_user_id, p_product_id, p_quantity, 'pending')
    RETURNING id, qr_token INTO v_reservation_id, v_qr_token;

    RETURN jsonb_build_object(
        'reservation_id', v_reservation_id,
        'qr_token', v_qr_token,
        'remaining_stock', v_current_stock - p_quantity
    );
END;
$$;

-- Cancelar reserva y devolver stock (si el comprador no llega o el artista cancela)
CREATE OR REPLACE FUNCTION public.cancel_reservation(p_reservation_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_product_id UUID;
    v_qty INTEGER;
    v_status TEXT;
    v_attendee_id UUID;
    v_artist_id UUID;
BEGIN
    SELECT r.product_id, r.quantity, r.status, r.attendee_id, p.artist_id
    INTO v_product_id, v_qty, v_status, v_attendee_id, v_artist_id
    FROM public.reservations r
    JOIN public.products p ON p.id = r.product_id
    WHERE r.id = p_reservation_id
    FOR UPDATE OF r;

    IF NOT FOUND OR v_status <> 'pending' OR auth.uid() IS NULL
       OR auth.uid() NOT IN (v_attendee_id, v_artist_id) THEN
        RAISE EXCEPTION 'Reserva inválida o ya procesada';
    END IF;

    UPDATE public.reservations
    SET status = 'cancelled', updated_at = NOW()
    WHERE id = p_reservation_id;

    UPDATE public.products
    SET stock = stock + v_qty
    WHERE id = v_product_id;
END;
$$;

-- ============================================================================
-- HABILITAR SUPABASE REALTIME EN PRODUCTOS Y VOTOS
-- ============================================================================
ALTER PUBLICATION supabase_realtime ADD TABLE public.products;
ALTER PUBLICATION supabase_realtime ADD TABLE public.live_votes;
