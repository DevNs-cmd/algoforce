-- ============================================================================
-- AlgoForce Pulse — Website-Only Browser Web Push Schema
-- Stores VAPID subscriptions cleanly with RLS, frequency limits & dedup logs.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  endpoint text UNIQUE NOT NULL,
  p256dh text NOT NULL,
  auth text NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  visitor_token text,
  topics text[] NOT NULL DEFAULT ARRAY[
    'ai_news',
    'tech_announcements',
    'daily_briefings',
    'product_updates'
  ]::text[],
  is_workforce_enabled boolean NOT NULL DEFAULT false,
  frequency_limit text NOT NULL DEFAULT 'standard'
    CHECK (frequency_limit IN ('realtime', 'standard', 'daily_digest')),
  user_agent text,
  is_active boolean NOT NULL DEFAULT true,
  last_notified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_push_subscriptions_user ON public.push_subscriptions (user_id, is_active);
CREATE INDEX IF NOT EXISTS idx_push_subscriptions_active ON public.push_subscriptions (is_active, last_notified_at);

CREATE TABLE IF NOT EXISTS public.push_delivery_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dedup_key text UNIQUE,
  title text NOT NULL,
  body text NOT NULL,
  target_url text NOT NULL DEFAULT '/intelligence',
  category text NOT NULL DEFAULT 'ai_news',
  audience text NOT NULL DEFAULT 'all' CHECK (audience IN ('all', 'staff', 'topic', 'self_test')),
  sent_count int NOT NULL DEFAULT 0,
  failed_count int NOT NULL DEFAULT 0,
  expired_cleaned int NOT NULL DEFAULT 0,
  sent_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.push_delivery_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own push subscriptions" ON public.push_subscriptions;
CREATE POLICY "Users read own push subscriptions"
  ON public.push_subscriptions FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users update own push subscriptions" ON public.push_subscriptions;
CREATE POLICY "Users update own push subscriptions"
  ON public.push_subscriptions FOR UPDATE TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users delete own push subscriptions" ON public.push_subscriptions;
CREATE POLICY "Users delete own push subscriptions"
  ON public.push_subscriptions FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admin read push delivery logs" ON public.push_delivery_logs;
CREATE POLICY "Admin read push delivery logs"
  ON public.push_delivery_logs FOR SELECT TO authenticated
  USING (public.is_admin());
