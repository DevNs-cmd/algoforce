-- ============================================================================
-- AlgoForce Post-Login Ecosystem & Engagement Upgrade — Additive Migration
-- Preserves all existing tables, auth, OAuth, and RLS policies.
-- ============================================================================

-- 1. Extend profiles & projects safely
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS bio text,
  ADD COLUMN IF NOT EXISTS avatar_url text,
  ADD COLUMN IF NOT EXISTS interests text[] NOT NULL DEFAULT '{}';

ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS lifecycle_stage text NOT NULL DEFAULT 'DISCOVERY'
    CHECK (lifecycle_stage IN ('DISCOVERY', 'PROPOSAL', 'APPROVAL', 'DEVELOPMENT', 'REVIEW', 'DELIVERY', 'SUPPORT'));

-- 2. Reading Collections (My AlgoForce)
CREATE TABLE IF NOT EXISTS public.reading_collections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.collection_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  collection_id uuid NOT NULL REFERENCES public.reading_collections(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  article_id uuid NOT NULL REFERENCES public.news_articles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (collection_id, article_id)
);

-- 3. AlgoForce Launchpad (/launchpad)
CREATE TABLE IF NOT EXISTS public.startup_ideas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  problem text NOT NULL,
  target_customers text NOT NULL,
  proposed_solution text NOT NULL,
  ai_brief jsonb,
  mvp_checklist jsonb NOT NULL DEFAULT '[]'::jsonb,
  roadmap jsonb NOT NULL DEFAULT '[]'::jsonb,
  market_questions jsonb NOT NULL DEFAULT '[]'::jsonb,
  stage text NOT NULL DEFAULT 'ideation' CHECK (stage IN ('ideation', 'validated', 'brief_ready', 'enquiry_sent')),
  converted_enquiry_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4. AlgoForce Build Studio (/build-studio) & CRM Pipeline
CREATE TABLE IF NOT EXISTS public.project_briefs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  contact_email text NOT NULL,
  contact_name text,
  project_type text NOT NULL CHECK (project_type IN (
    'Business Website', 'Web Application', 'SaaS Platform', 'AI Chatbot',
    'Business Automation', 'Analytics Dashboard', 'Mobile Application',
    'Lead Generation System', 'Custom Software'
  )),
  title text NOT NULL,
  description text NOT NULL,
  intended_audience text,
  requirements text,
  expected_timeline text,
  budget_range text,
  structured_brief jsonb,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'in_review', 'proposal_sent', 'converted', 'archived')),
  assigned_owner_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  internal_notes text,
  referral_code text,
  service_enquiry_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 5. AlgoForce Opportunities (/opportunities)
CREATE TABLE IF NOT EXISTS public.opportunities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  title text NOT NULL,
  organisation text NOT NULL,
  description text NOT NULL,
  eligibility text,
  deadline date,
  location_mode text NOT NULL DEFAULT 'Remote',
  category text NOT NULL CHECK (category IN (
    'Internships', 'Hackathons', 'Startup Competitions', 'Fellowships',
    'Grants', 'Events', 'Workshops', 'Developer Programs', 'Training Opportunities'
  )),
  apply_url text NOT NULL,
  source_name text NOT NULL,
  verified_at date NOT NULL DEFAULT CURRENT_DATE,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'pending_review', 'archived')),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.saved_opportunities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  opportunity_id uuid NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  reminder_enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, opportunity_id)
);

-- Seed verified real-world developer & startup programs cleanly
INSERT INTO public.opportunities (slug, title, organisation, description, eligibility, deadline, location_mode, category, apply_url, source_name, status) VALUES
  ('google-summer-of-code-2026', 'Google Summer of Code (Open Source Mentorship)', 'Google Open Source', 'Global online program focused on bringing new contributors into open source software development with mentorship.', 'Students & open-source beginners (18+)', NULL, 'Remote', 'Developer Programs', 'https://summerofcode.withgoogle.com/', 'Google Open Source Official', 'active'),
  ('y-combinator-startup-school', 'Y Combinator Startup School', 'Y Combinator', 'Free online curriculum and founder community for early-stage technology startups building MVPs.', 'Aspiring & early-stage founders globally', NULL, 'Remote', 'Startup Competitions', 'https://www.startupschool.org/', 'Y Combinator Official', 'active'),
  ('hugging-face-open-source-ai', 'Hugging Face Community & Open Source Contributions', 'Hugging Face', 'Contribute models, datasets, spaces, and open-source PRs across transformers and diffusers ecosystems.', 'AI developers & researchers', NULL, 'Remote', 'Developer Programs', 'https://huggingface.co/docs', 'Hugging Face Official', 'active'),
  ('microsoft-for-startups-founders-hub', 'Microsoft for Startups Founders Hub', 'Microsoft', 'Cloud infrastructure credits, developer tooling, and technical advisory for qualifying technology startups.', 'Early-stage software & AI startups', NULL, 'Remote', 'Grants', 'https://www.microsoft.com/en-us/startups', 'Microsoft Official', 'active')
ON CONFLICT (slug) DO NOTHING;

-- 6. AlgoForce Knowledge Hub (/knowledge)
CREATE TABLE IF NOT EXISTS public.knowledge_resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  title text NOT NULL,
  summary text NOT NULL,
  content text NOT NULL,
  category text NOT NULL CHECK (category IN (
    'Artificial Intelligence', 'AI Agents', 'Python', 'Programming', 'Automation',
    'Business Analytics', 'Startup Building', 'Software Development',
    'Digital Transformation', 'Business Technology'
  )),
  format text NOT NULL DEFAULT 'guide' CHECK (format IN ('article', 'tutorial', 'guide', 'collection', 'explainer', 'walkthrough', 'video')),
  video_url text,
  estimated_minutes int NOT NULL DEFAULT 8,
  is_published boolean NOT NULL DEFAULT true,
  author_name text NOT NULL DEFAULT 'AlgoForce Engineering',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.knowledge_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  resource_id uuid NOT NULL REFERENCES public.knowledge_resources(id) ON DELETE CASCADE,
  bookmarked boolean NOT NULL DEFAULT false,
  completed boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, resource_id)
);

INSERT INTO public.knowledge_resources (slug, title, summary, content, category, format, estimated_minutes) VALUES
  ('production-ai-agents-architecture', 'Designing Production AI Agents with Tool Guardrails', 'Architectural patterns for deterministic tool execution, human-in-the-loop approvals, and bounded retries.', 'Modern AI agents fail in production when tool schemas are ambiguous or side effects run unchecked. Start with strict JSON schemas, separate read vs. write tools, enforce confirmation gates before external mutations, and log every step for auditability.', 'AI Agents', 'guide', 10),
  ('python-async-pipelines-for-ai', 'Building Resilient Async Data Pipelines in Python', 'Practical walkthrough covering concurrency limits, exponential backoff, and structured validation.', 'When orchestrating LLM or RSS ingestion pipelines in Python, bound concurrency with asyncio.Semaphore, validate payloads with Pydantic, and store idempotent canonical keys to prevent duplicate writes.', 'Python', 'walkthrough', 12),
  ('mvp-scoping-for-b2b-saas', 'Scoping an Enterprise-Ready B2B SaaS MVP in 4 Weeks', 'How founders separate core customer workflow value from premature infrastructure complexity.', 'Focus on one high-pain workflow, clean relational data modeling with Row Level Security, verifiable authentication, and measurable activation before scaling into multi-region orchestration.', 'Startup Building', 'article', 8),
  ('business-automation-roi-framework', 'Evaluating Business Process Automation ROI', 'A structured methodology for operations leaders prioritizing ERP, CRM, and reporting automation.', 'Measure baseline manual hours, error rates, and turnaround delays before automating. Target high-frequency, rule-driven handoffs first and keep exception queues transparent.', 'Automation', 'explainer', 7)
ON CONFLICT (slug) DO NOTHING;

-- 7. AlgoForce Community (/community)
CREATE TABLE IF NOT EXISTS public.community_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  author_name text NOT NULL,
  category text NOT NULL CHECK (category IN (
    'Founder Discussions', 'AI Discussions', 'Technology Questions',
    'Project Showcases', 'Learning Discussions', 'Collaboration Requests', 'Event Discussions'
  )),
  title text NOT NULL,
  body text NOT NULL,
  status text NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'flagged', 'hidden')),
  comment_count int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.community_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  author_name text NOT NULL,
  body text NOT NULL,
  status text NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'hidden')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.community_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid REFERENCES public.community_posts(id) ON DELETE CASCADE,
  reporter_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved', 'dismissed')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 8. AlgoForce Partner Network (/partners)
CREATE TABLE IF NOT EXISTS public.partner_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  organisation_name text NOT NULL,
  partner_type text NOT NULL CHECK (partner_type IN (
    'College / Educational Institution', 'Digital Agency', 'IT Service Provider',
    'Independent Consultant', 'Business Association', 'Technology Vendor', 'Independent Associate'
  )),
  website_url text,
  pitch text NOT NULL,
  referral_code text UNIQUE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.partner_referrals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  referral_code text NOT NULL,
  lead_name text NOT NULL,
  lead_email text NOT NULL,
  project_brief_id uuid REFERENCES public.project_briefs(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'qualified', 'converted', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (partner_user_id, lead_email)
);

CREATE TABLE IF NOT EXISTS public.partner_commissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  referral_id uuid REFERENCES public.partner_referrals(id) ON DELETE SET NULL,
  approved_amount numeric(12,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'INR',
  payout_status text NOT NULL DEFAULT 'pending_approval' CHECK (payout_status IN ('pending_approval', 'approved', 'paid', 'cancelled')),
  approved_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 9. AlgoForce AI Workspace (/ai-workspace)
CREATE TABLE IF NOT EXISTS public.ai_workspace_outputs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tool_name text NOT NULL,
  prompt_input text NOT NULL,
  output_text text NOT NULL,
  provider text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- RLS POLICIES FOR ALL ECOSYSTEM TABLES
-- ============================================================================

ALTER TABLE public.reading_collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collection_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.startup_ideas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_briefs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partner_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partner_referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partner_commissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_workspace_outputs ENABLE ROW LEVEL SECURITY;

-- Personal tables
CREATE POLICY "User manage reading collections" ON public.reading_collections FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "User manage collection items" ON public.collection_items FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "User manage startup ideas" ON public.startup_ideas FOR ALL USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "User manage own project briefs" ON public.project_briefs FOR ALL USING (auth.uid() = user_id OR public.is_staff());
CREATE POLICY "User manage saved opportunities" ON public.saved_opportunities FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "User manage knowledge progress" ON public.knowledge_progress FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "User manage ai workspace outputs" ON public.ai_workspace_outputs FOR ALL USING (auth.uid() = user_id);

-- Public catalogs with Admin CMS
CREATE POLICY "Public read active opportunities" ON public.opportunities FOR SELECT USING (status = 'active' OR public.is_admin());
CREATE POLICY "Admin manage opportunities" ON public.opportunities FOR ALL USING (public.is_admin());

CREATE POLICY "Public read published knowledge" ON public.knowledge_resources FOR SELECT USING (is_published = true OR public.is_admin());
CREATE POLICY "Admin manage knowledge" ON public.knowledge_resources FOR ALL USING (public.is_admin());

-- Community
CREATE POLICY "Public read published community posts" ON public.community_posts FOR SELECT USING (status = 'published' OR auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Authenticated create community posts" ON public.community_posts FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Owner or admin update community posts" ON public.community_posts FOR UPDATE USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Owner or admin delete community posts" ON public.community_posts FOR DELETE USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Public read community comments" ON public.community_comments FOR SELECT USING (status = 'published' OR public.is_admin());
CREATE POLICY "Authenticated create community comments" ON public.community_comments FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admin manage community comments" ON public.community_comments FOR ALL USING (public.is_admin());

CREATE POLICY "Users submit community reports" ON public.community_reports FOR INSERT TO authenticated WITH CHECK (auth.uid() = reporter_id);
CREATE POLICY "Admin manage community reports" ON public.community_reports FOR ALL USING (public.is_admin());

-- Partners
CREATE POLICY "Users read/submit own partner application" ON public.partner_applications FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Users create partner application" ON public.partner_applications FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admin manage partner applications" ON public.partner_applications FOR UPDATE USING (public.is_admin());

CREATE POLICY "Partner read own referrals" ON public.partner_referrals FOR SELECT USING (auth.uid() = partner_user_id OR public.is_admin());
CREATE POLICY "Partner create referrals" ON public.partner_referrals FOR INSERT TO authenticated WITH CHECK (auth.uid() = partner_user_id);
CREATE POLICY "Admin manage referrals" ON public.partner_referrals FOR UPDATE USING (public.is_admin());

CREATE POLICY "Partner read own approved commissions" ON public.partner_commissions FOR SELECT USING (auth.uid() = partner_user_id OR public.is_admin());
CREATE POLICY "Admin manage commissions" ON public.partner_commissions FOR ALL USING (public.is_admin());
