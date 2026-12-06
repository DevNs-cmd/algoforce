-- ============================================================================
-- Owner-Only Admin Security Lock + Access Request Workflow
-- Only dnsuman.12@gmail.com can hold/exercise 'admin' privileges.
-- ============================================================================

-- 1. Harden is_admin() at the database RLS layer
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT lower(coalesce(auth.jwt() ->> 'email', '')) = 'dnsuman.12@gmail.com'
    AND EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid()
        AND role = 'admin'
        AND approval_status = 'approved'
    );
$$;

-- Ensure dnsuman.12@gmail.com has approved admin role in user_roles
INSERT INTO public.user_roles (user_id, role, approval_status)
SELECT id, 'admin', 'approved'
FROM auth.users
WHERE lower(email) = 'dnsuman.12@gmail.com'
ON CONFLICT (user_id, role) DO UPDATE SET approval_status = 'approved';

-- Prevent non-owner accounts from holding active admin role
UPDATE public.user_roles ur
SET approval_status = 'rejected'
FROM auth.users au
WHERE ur.user_id = au.id
  AND ur.role = 'admin'
  AND lower(au.email) <> 'dnsuman.12@gmail.com';

-- 2. Access Requests table for employees/interns/partners requesting portal access
CREATE TABLE IF NOT EXISTS public.access_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text,
  requested_role text NOT NULL CHECK (requested_role IN ('partner', 'intern', 'employee', 'team_lead', 'manager', 'hr_ops')),
  department_slug text DEFAULT 'engineering-ai',
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  review_note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_access_requests_status ON public.access_requests (status, created_at DESC);

ALTER TABLE public.access_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own access requests or admin reads all" ON public.access_requests;
CREATE POLICY "Users read own access requests or admin reads all"
  ON public.access_requests FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Users submit own access requests" ON public.access_requests;
CREATE POLICY "Users submit own access requests"
  ON public.access_requests FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admin manages all access requests" ON public.access_requests;
CREATE POLICY "Admin manages all access requests"
  ON public.access_requests FOR UPDATE TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "Admin deletes access requests" ON public.access_requests;
CREATE POLICY "Admin deletes access requests"
  ON public.access_requests FOR DELETE TO authenticated
  USING (public.is_admin());
