-- ============================================================================
-- AlgoForce Intelligence + Workforce OS — Additive Migration
-- Preserves all existing tables, RLS policies, and Auth/OAuth flows.
-- ============================================================================

-- 1. Safely expand user_roles to include 'team_lead' and 'hr_ops'
DO $$
DECLARE
  v_constraint text;
BEGIN
  SELECT conname INTO v_constraint
  FROM pg_constraint
  WHERE conrelid = 'public.user_roles'::regclass
    AND contype = 'c'
    AND pg_get_constraintdef(oid) ILIKE '%role%';

  IF v_constraint IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.user_roles DROP CONSTRAINT %I', v_constraint);
  END IF;

  ALTER TABLE public.user_roles
    ADD CONSTRAINT user_roles_role_check
    CHECK (role IN ('customer', 'partner', 'intern', 'employee', 'team_lead', 'manager', 'hr_ops', 'admin'));
END $$;

-- Update staff helper to recognize team_lead and hr_ops
CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role IN ('intern', 'employee', 'team_lead', 'manager', 'hr_ops', 'admin')
      AND approval_status = 'approved'
  );
$$;

-- ============================================================================
-- 2. ALGOFORCE INTELLIGENCE SCHEMA
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.article_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  name text NOT NULL,
  description text,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.article_categories (slug, name, description, sort_order) VALUES
  ('artificial-intelligence', 'Artificial Intelligence', 'Core AI breakthroughs, policy, safety, and foundational industry shifts.', 1),
  ('large-language-models', 'Large Language Models', 'Frontier foundation models, reasoning architectures, benchmarks, and inference.', 2),
  ('ai-agents', 'AI Agents and Agentic Systems', 'Autonomous tool-using agents, multi-agent orchestration, and workflows.', 3),
  ('ai-research', 'AI Research and Breakthroughs', 'Peer-reviewed papers, arXiv preprints, and lab discoveries.', 4),
  ('machine-learning', 'Machine Learning', 'Training methods, alignment, RL, representation learning, and evaluations.', 5),
  ('robotics-automation', 'Robotics and Automation', 'Embodied AI, humanoid systems, industrial automation, and control.', 6),
  ('software-dev', 'Software and Developer Technology', 'AI coding tools, SDKs, developer workflows, and modern engineering stacks.', 7),
  ('cloud-infrastructure', 'Cloud Computing and Infrastructure', 'AI compute clusters, distributed systems, data centers, and orchestration.', 8),
  ('cybersecurity', 'Cybersecurity', 'AI security, threat intelligence, vulnerability research, and defense.', 9),
  ('semiconductors-hardware', 'Semiconductors and Hardware', 'GPUs, custom AI accelerators, silicon roadmaps, and edge hardware.', 10),
  ('startups-funding', 'Startups and Funding', 'Venture rounds, emerging AI startups, acquisitions, and market signals.', 11),
  ('tech-companies', 'Technology Companies', 'Major announcements from OpenAI, Anthropic, Google, Meta, Microsoft, NVIDIA.', 12),
  ('science-innovation', 'Science and Innovation', 'AI for biology, materials, climate, physics, and scientific discovery.', 13),
  ('enterprise-technology', 'Enterprise Technology', 'Production AI adoption, governance, ERP/CRM automation, and ROI.', 14),
  ('open-source', 'Open Source', 'Open-weight models, permissive frameworks, and community ecosystems.', 15)
ON CONFLICT (slug) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.news_sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  name text NOT NULL,
  source_family text NOT NULL CHECK (source_family IN ('official_ai', 'research', 'tech_startup')),
  homepage_url text NOT NULL,
  feed_url text NOT NULL,
  feed_type text NOT NULL DEFAULT 'rss' CHECK (feed_type IN ('rss', 'atom', 'arxiv_api', 'json_feed')),
  trust_tier int NOT NULL DEFAULT 1,
  is_enabled boolean NOT NULL DEFAULT true,
  fetch_interval_minutes int NOT NULL DEFAULT 60,
  last_fetched_at timestamptz,
  last_status text,
  last_error text,
  articles_ingested_count int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.news_sources (slug, name, source_family, homepage_url, feed_url, feed_type, trust_tier, is_enabled) VALUES
  ('openai-news', 'OpenAI News', 'official_ai', 'https://openai.com/news/', 'https://openai.com/news/rss.xml', 'rss', 1, true),
  ('google-ai-blog', 'Google AI Blog', 'official_ai', 'https://blog.google/technology/ai/', 'https://blog.google/technology/ai/rss/', 'rss', 1, true),
  ('google-deepmind', 'Google DeepMind', 'official_ai', 'https://deepmind.google/discover/blog/', 'https://deepmind.google/blog/rss.xml', 'rss', 1, true),
  ('microsoft-research', 'Microsoft Research', 'official_ai', 'https://www.microsoft.com/en-us/research/blog/', 'https://www.microsoft.com/en-us/research/feed/', 'rss', 1, true),
  ('nvidia-blog', 'NVIDIA Blog', 'official_ai', 'https://blogs.nvidia.com/', 'https://blogs.nvidia.com/feed/', 'rss', 1, true),
  ('huggingface-blog', 'Hugging Face Blog', 'official_ai', 'https://huggingface.co/blog', 'https://huggingface.co/blog/feed.xml', 'rss', 1, true),
  ('arxiv-cs-ai', 'arXiv AI & ML (cs.AI / cs.LG)', 'research', 'https://arxiv.org/', 'https://export.arxiv.org/api/query?search_query=cat:cs.AI+OR+cat:cs.LG&sortBy=submittedDate&sortOrder=descending&max_results=12', 'arxiv_api', 1, true),
  ('techcrunch-ai', 'TechCrunch AI', 'tech_startup', 'https://techcrunch.com/category/artificial-intelligence/', 'https://techcrunch.com/category/artificial-intelligence/feed/', 'rss', 2, true),
  ('the-verge-ai', 'The Verge AI', 'tech_startup', 'https://www.theverge.com/ai-artificial-intelligence', 'https://www.theverge.com/rss/ai-artificial-intelligence/index.xml', 'atom', 2, true),
  ('mit-tech-review', 'MIT Technology Review', 'tech_startup', 'https://www.technologyreview.com/', 'https://www.technologyreview.com/feed/', 'rss', 1, true),
  ('wired-ai', 'Wired', 'tech_startup', 'https://www.wired.com/', 'https://www.wired.com/feed/tag/ai/latest/rss', 'rss', 2, true),
  ('venturebeat-ai', 'VentureBeat AI', 'tech_startup', 'https://venturebeat.com/category/ai/', 'https://venturebeat.com/category/ai/feed/', 'rss', 2, true)
ON CONFLICT (slug) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.news_articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  canonical_url text UNIQUE NOT NULL,
  title text NOT NULL,
  title_fingerprint text NOT NULL,
  category_slug text NOT NULL REFERENCES public.article_categories(slug),
  primary_source_slug text REFERENCES public.news_sources(slug) ON DELETE SET NULL,
  primary_source_name text NOT NULL,
  author text,
  published_at timestamptz NOT NULL DEFAULT now(),
  ingested_at timestamptz NOT NULL DEFAULT now(),
  raw_excerpt text,
  ai_summary text NOT NULL,
  why_it_matters text,
  key_takeaways jsonb NOT NULL DEFAULT '[]'::jsonb,
  tags text[] NOT NULL DEFAULT '{}',
  image_url text,
  read_time_minutes int NOT NULL DEFAULT 2,
  quality_score int NOT NULL DEFAULT 80,
  trending_score numeric NOT NULL DEFAULT 0,
  source_count int NOT NULL DEFAULT 1,
  status text NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'pending_review', 'published', 'archived', 'rejected')),
  is_featured boolean NOT NULL DEFAULT false,
  view_count int NOT NULL DEFAULT 0,
  save_count int NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_news_articles_category ON public.news_articles (category_slug, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_news_articles_status_pub ON public.news_articles (status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_news_articles_fingerprint ON public.news_articles (title_fingerprint);

CREATE TABLE IF NOT EXISTS public.article_source_references (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  article_id uuid NOT NULL REFERENCES public.news_articles(id) ON DELETE CASCADE,
  source_slug text,
  source_name text NOT NULL,
  source_url text NOT NULL,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (article_id, source_url)
);

CREATE TABLE IF NOT EXISTS public.news_ingestion_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  trigger_type text NOT NULL DEFAULT 'manual',
  sources_checked int NOT NULL DEFAULT 0,
  items_fetched int NOT NULL DEFAULT 0,
  articles_created int NOT NULL DEFAULT 0,
  articles_deduplicated int NOT NULL DEFAULT 0,
  articles_flagged int NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'running',
  summary_log jsonb NOT NULL DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS public.user_preferences (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  onboarding_completed boolean NOT NULL DEFAULT false,
  onboarding_skipped boolean NOT NULL DEFAULT false,
  preferred_categories text[] NOT NULL DEFAULT '{}',
  digest_frequency text NOT NULL DEFAULT 'daily' CHECK (digest_frequency IN ('none', 'daily', 'weekly')),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.followed_topics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  topic_slug text NOT NULL,
  topic_name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, topic_slug)
);

CREATE TABLE IF NOT EXISTS public.saved_articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  article_id uuid NOT NULL REFERENCES public.news_articles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, article_id)
);

CREATE TABLE IF NOT EXISTS public.reading_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  article_id uuid NOT NULL REFERENCES public.news_articles(id) ON DELETE CASCADE,
  read_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, article_id)
);

CREATE TABLE IF NOT EXISTS public.newsletter_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  frequency text NOT NULL DEFAULT 'daily' CHECK (frequency IN ('daily', 'weekly')),
  topics text[] NOT NULL DEFAULT '{}',
  is_active boolean NOT NULL DEFAULT true,
  consent_given boolean NOT NULL DEFAULT false,
  consent_timestamp timestamptz NOT NULL DEFAULT now(),
  unsubscribe_token text UNIQUE NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- 3. ALGOFORCE WORKFORCE OS EXTENSIONS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  name text NOT NULL,
  lead_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.departments (slug, name, description) VALUES
  ('engineering-ai', 'Engineering & AI', 'Core AI systems, web platforms, and production deployments.'),
  ('research-labs', 'Research & Labs', 'Applied research, benchmarks, and experimental prototypes.'),
  ('product-design', 'Product & Design', 'UX/UI systems, client discovery, and frontend architecture.'),
  ('operations-hr', 'Operations & HR', 'Workforce management, onboarding, compliance, and administration.')
ON CONFLICT (slug) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.employee_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  full_name text,
  role text NOT NULL CHECK (role IN ('intern', 'employee', 'team_lead', 'manager', 'hr_ops', 'admin')),
  department_slug text REFERENCES public.departments(slug) ON DELETE SET NULL,
  invite_code text UNIQUE NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'revoked', 'expired')),
  invited_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  accepted_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '14 days'),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.attendance
  ADD COLUMN IF NOT EXISTS timezone text NOT NULL DEFAULT 'Asia/Kolkata',
  ADD COLUMN IF NOT EXISTS work_mode text NOT NULL DEFAULT 'remote',
  ADD COLUMN IF NOT EXISTS is_late boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS original_check_in timestamptz,
  ADD COLUMN IF NOT EXISTS original_check_out timestamptz;

CREATE TABLE IF NOT EXISTS public.attendance_corrections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  attendance_id uuid REFERENCES public.attendance(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  work_date date NOT NULL,
  requested_check_in timestamptz,
  requested_check_out timestamptz,
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  review_note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.holidays (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  holiday_date date UNIQUE NOT NULL,
  name text NOT NULL,
  holiday_type text NOT NULL DEFAULT 'company' CHECK (holiday_type IN ('national', 'company', 'optional')),
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.holidays (holiday_date, name, holiday_type, description) VALUES
  ('2026-01-26', 'Republic Day', 'national', 'Indian Republic Day public holiday'),
  ('2026-08-15', 'Independence Day', 'national', 'Indian Independence Day public holiday'),
  ('2026-10-02', 'Gandhi Jayanti', 'national', 'National holiday'),
  ('2026-12-25', 'Christmas Day', 'company', 'Company holiday')
ON CONFLICT (holiday_date) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.workforce_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  department_slug text REFERENCES public.departments(slug) ON DELETE SET NULL,
  project_title text DEFAULT 'Core Operations',
  assignee_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  assigner_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  workflow_status text NOT NULL DEFAULT 'ASSIGNED' CHECK (workflow_status IN (
    'ASSIGNED', 'ACCEPTED', 'IN_PROGRESS', 'SUBMITTED', 'UNDER_REVIEW', 'REVISION_REQUESTED', 'APPROVED', 'COMPLETED'
  )),
  due_date date,
  deliverable_url text,
  deliverable_notes text,
  review_feedback text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.task_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid NOT NULL REFERENCES public.workforce_tasks(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  author_name text,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.announcement_acknowledgements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  announcement_id uuid NOT NULL REFERENCES public.announcements(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  acknowledged_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (announcement_id, user_id)
);

ALTER TABLE public.document_verifications
  ADD COLUMN IF NOT EXISTS file_integrity_hash text,
  ADD COLUMN IF NOT EXISTS revoked_at timestamptz,
  ADD COLUMN IF NOT EXISTS revoked_reason text,
  ADD COLUMN IF NOT EXISTS qr_payload text;

-- ============================================================================
-- 4. RLS POLICIES
-- ============================================================================

ALTER TABLE public.article_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.news_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.news_articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.article_source_references ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.news_ingestion_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.followed_topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reading_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.newsletter_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_corrections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.holidays ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workforce_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcement_acknowledgements ENABLE ROW LEVEL SECURITY;

-- Public read access for Intelligence published content
DROP POLICY IF EXISTS "Public read article categories" ON public.article_categories;
CREATE POLICY "Public read article categories" ON public.article_categories FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public read enabled news sources" ON public.news_sources;
CREATE POLICY "Public read enabled news sources" ON public.news_sources FOR SELECT USING (is_enabled = true OR public.is_admin());

DROP POLICY IF EXISTS "Admin manage news sources" ON public.news_sources;
CREATE POLICY "Admin manage news sources" ON public.news_sources FOR ALL USING (public.is_admin());

DROP POLICY IF EXISTS "Public read published news articles" ON public.news_articles;
CREATE POLICY "Public read published news articles" ON public.news_articles FOR SELECT USING (status = 'published' OR public.is_admin());

DROP POLICY IF EXISTS "Admin manage news articles" ON public.news_articles;
CREATE POLICY "Admin manage news articles" ON public.news_articles FOR ALL USING (public.is_admin());

DROP POLICY IF EXISTS "Public read article references" ON public.article_source_references;
CREATE POLICY "Public read article references" ON public.article_source_references
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.news_articles a WHERE a.id = article_id AND (a.status = 'published' OR public.is_admin()))
  );

DROP POLICY IF EXISTS "Admin manage ingestion runs" ON public.news_ingestion_runs;
CREATE POLICY "Admin manage ingestion runs" ON public.news_ingestion_runs FOR ALL USING (public.is_admin());

-- User-owned Intelligence personalization
DROP POLICY IF EXISTS "User manage own preferences" ON public.user_preferences;
CREATE POLICY "User manage own preferences" ON public.user_preferences FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "User manage own followed topics" ON public.followed_topics;
CREATE POLICY "User manage own followed topics" ON public.followed_topics FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "User manage own saved articles" ON public.saved_articles;
CREATE POLICY "User manage own saved articles" ON public.saved_articles FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "User manage own reading history" ON public.reading_history;
CREATE POLICY "User manage own reading history" ON public.reading_history FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "User read/manage own newsletter" ON public.newsletter_subscriptions;
CREATE POLICY "User read/manage own newsletter" ON public.newsletter_subscriptions
  FOR ALL USING (auth.uid() = user_id OR public.is_admin()); DROP POLICY IF EXISTS "USER READ/MANGAGES"

-- Workforce OS RLS
DROP POLICY IF EXISTS "Staff read departments" ON public.departments;
CREATE POLICY "Staff read departments" ON public.departments FOR SELECT USING (public.is_staff());

DROP POLICY IF EXISTS "Admin manage departments" ON public.departments;
CREATE POLICY "Admin manage departments" ON public.departments FOR ALL USING (public.is_admin());

DROP POLICY IF EXISTS "Admin manage employee invitations" ON public.employee_invitations;
CREATE POLICY "Admin manage employee invitations" ON public.employee_invitations FOR ALL USING (public.is_admin());

DROP POLICY IF EXISTS "Staff manage own attendance corrections" ON public.attendance_corrections;
CREATE POLICY "Staff manage own attendance corrections" ON public.attendance_corrections
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Staff submit attendance corrections" ON public.attendance_corrections;
CREATE POLICY "Staff submit attendance corrections" ON public.attendance_corrections
  FOR INSERT WITH CHECK (auth.uid() = user_id AND public.is_staff());

DROP POLICY IF EXISTS "Admin review attendance corrections" ON public.attendance_corrections;
CREATE POLICY "Admin review attendance corrections" ON public.attendance_corrections
  FOR UPDATE USING (public.is_admin());

DROP POLICY IF EXISTS "Staff read holidays" ON public.holidays;
CREATE POLICY "Staff read holidays" ON public.holidays FOR SELECT USING (public.is_staff());

DROP POLICY IF EXISTS "Admin manage holidays" ON public.holidays;
CREATE POLICY "Admin manage holidays" ON public.holidays FOR ALL USING (public.is_admin());

DROP POLICY IF EXISTS "Staff read assigned or managed tasks" ON public.workforce_tasks;
CREATE POLICY "Staff read assigned or managed tasks" ON public.workforce_tasks
  FOR SELECT USING (auth.uid() = assignee_id OR auth.uid() = assigner_id OR public.is_admin());

DROP POLICY IF EXISTS "Staff update own tasks" ON public.workforce_tasks;
CREATE POLICY "Staff update own tasks" ON public.workforce_tasks
  FOR UPDATE USING (auth.uid() = assignee_id OR auth.uid() = assigner_id OR public.is_admin());

DROP POLICY IF EXISTS "Admin or manager create tasks" ON public.workforce_tasks;
CREATE POLICY "Admin or manager create tasks" ON public.workforce_tasks
  FOR INSERT WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS "Staff read task comments" ON public.task_comments;
CREATE POLICY "Staff read task comments" ON public.task_comments
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.workforce_tasks t
      WHERE t.id = task_id AND (t.assignee_id = auth.uid() OR t.assigner_id = auth.uid() OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "Staff insert task comments" ON public.task_comments;
CREATE POLICY "Staff insert task comments" ON public.task_comments
  FOR INSERT WITH CHECK (auth.uid() = author_id AND public.is_staff());

DROP POLICY IF EXISTS "Staff manage own announcement ack" ON public.announcement_acknowledgements;
CREATE POLICY "Staff manage own announcement ack" ON public.announcement_acknowledgements
  FOR ALL USING (auth.uid() = user_id OR public.is_admin());
