-- ============================================================================
-- AlgoForce Christmas Canvas 2026 — Isolated Seasonal Campaign Schema
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.christmas_wishes_gallery (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id text NOT NULL,
  format text NOT NULL DEFAULT 'portrait' CHECK (format IN ('portrait', 'landscape', 'story', 'square')),
  sender_name text NOT NULL CHECK (char_length(sender_name) BETWEEN 1 AND 80),
  recipient_name text CHECK (recipient_name IS NULL OR char_length(recipient_name) <= 80),
  main_greeting text NOT NULL CHECK (char_length(main_greeting) BETWEEN 1 AND 120),
  message text NOT NULL CHECK (char_length(message) BETWEEN 1 AND 500),
  signature text CHECK (signature IS NULL OR char_length(signature) <= 80),
  card_config jsonb NOT NULL DEFAULT '{}'::jsonb,
  consent_given boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'hidden')),
  report_count int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_christmas_gallery_status
  ON public.christmas_wishes_gallery (status, created_at DESC);

CREATE TABLE IF NOT EXISTS public.christmas_analytics_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type text NOT NULL CHECK (event_type IN (
    'page_visit',
    'popup_impression',
    'popup_click',
    'editor_start',
    'card_completed',
    'card_download',
    'whatsapp_share',
    'gallery_submit'
  )),
  template_id text,
  format text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_christmas_analytics_type
  ON public.christmas_analytics_events (event_type, created_at DESC);

-- Safe RPC for community reporting without granting public UPDATE
CREATE OR REPLACE FUNCTION public.report_christmas_wish(wish_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.christmas_wishes_gallery
  SET report_count = report_count + 1
  WHERE id = wish_id AND status = 'approved';
END;
$$;

GRANT EXECUTE ON FUNCTION public.report_christmas_wish(uuid) TO anon, authenticated;

-- RLS Policies
ALTER TABLE public.christmas_wishes_gallery ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.christmas_analytics_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read approved christmas wishes" ON public.christmas_wishes_gallery;
CREATE POLICY "Public read approved christmas wishes"
  ON public.christmas_wishes_gallery FOR SELECT
  USING (status = 'approved' OR public.is_admin());

DROP POLICY IF EXISTS "Public submit christmas wish with consent" ON public.christmas_wishes_gallery;
CREATE POLICY "Public submit christmas wish with consent"
  ON public.christmas_wishes_gallery FOR INSERT
  WITH CHECK (consent_given = true AND status = 'pending');

DROP POLICY IF EXISTS "Admin moderate christmas wishes" ON public.christmas_wishes_gallery;
CREATE POLICY "Admin moderate christmas wishes"
  ON public.christmas_wishes_gallery FOR UPDATE
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admin delete christmas wishes" ON public.christmas_wishes_gallery;
CREATE POLICY "Admin delete christmas wishes"
  ON public.christmas_wishes_gallery FOR DELETE
  USING (public.is_admin());

DROP POLICY IF EXISTS "Public insert anonymous christmas analytics" ON public.christmas_analytics_events;
CREATE POLICY "Public insert anonymous christmas analytics"
  ON public.christmas_analytics_events FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Admin read christmas analytics" ON public.christmas_analytics_events;
CREATE POLICY "Admin read christmas analytics"
  ON public.christmas_analytics_events FOR SELECT
  USING (public.is_admin());
