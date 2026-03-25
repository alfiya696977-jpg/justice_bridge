-- ==========================================
-- JUSTICE BRIDGE 4.0: ULTIMATE DATABASE SYNC
-- Run this in your Supabase SQL Editor to solve 'Could not find column' errors
-- ==========================================

-- 1. Create or Upgrade 'cases' table
CREATE TABLE IF NOT EXISTS public.cases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    summary TEXT,
    priority TEXT DEFAULT 'Medium',
    case_type TEXT DEFAULT 'General',
    status TEXT DEFAULT 'Active',
    win_probability INTEGER DEFAULT 50,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Add ALL missing columns to 'cases'
ALTER TABLE public.cases 
ADD COLUMN IF NOT EXISTS timeline JSONB DEFAULT '[]',
ADD COLUMN IF NOT EXISTS evidence_list JSONB DEFAULT '[]',
ADD COLUMN IF NOT EXISTS legal_sections JSONB DEFAULT '[]',
ADD COLUMN IF NOT EXISTS recommendation JSONB DEFAULT '{}',
ADD COLUMN IF NOT EXISTS win_probability_breakdown JSONB DEFAULT '{}',
ADD COLUMN IF NOT EXISTS factor_weights JSONB DEFAULT '{}',
ADD COLUMN IF NOT EXISTS step_by_step_reasoning JSONB DEFAULT '[]',
ADD COLUMN IF NOT EXISTS priority_score INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS decision_history JSONB DEFAULT '[]',
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);

-- 3. Create or Upgrade 'evidence' table
CREATE TABLE IF NOT EXISTS public.evidence (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id UUID REFERENCES public.cases(id) ON DELETE CASCADE,
    file_name TEXT NOT NULL,
    file_path TEXT,
    file_type TEXT,
    description TEXT,
    strength TEXT DEFAULT 'Medium',
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 4. Enable RLS and add public policies for development
ALTER TABLE public.cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evidence ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Enable all for all" ON public.cases;
CREATE POLICY "Enable all for all" ON public.cases FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Enable all for all" ON public.evidence;
CREATE POLICY "Enable all for all" ON public.evidence FOR ALL USING (true) WITH CHECK (true);

-- 5. Force PostgREST to reload the schema cache
NOTIFY pgrst, 'reload schema';

-- ==========================================
-- STORAGE SETUP (Run if Bucket not found error)
-- ==========================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('evidence', 'evidence', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public Read" ON storage.objects;
CREATE POLICY "Public Read" ON storage.objects FOR SELECT USING (bucket_id = 'evidence');

DROP POLICY IF EXISTS "Public Insert" ON storage.objects;
CREATE POLICY "Public Insert" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'evidence');
