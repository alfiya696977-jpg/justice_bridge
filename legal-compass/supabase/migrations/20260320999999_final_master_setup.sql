-- ==========================================
-- JUSTICE BRIDGE 3.0: MASTER DATABASE & STORAGE SETUP
-- Run this in your Supabase SQL Editor (Final Fix)
-- ==========================================

-- 1. Create the 'cases' table if it doesn't exist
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

-- 2. Create the 'evidence' table to track uploaded files
CREATE TABLE IF NOT EXISTS public.evidence (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id UUID REFERENCES public.cases(id) ON DELETE CASCADE,
    file_name TEXT NOT NULL,
    file_path TEXT,
    file_type TEXT,
    analysis TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Setup STORAGE: Create the 'evidence' bucket if it doesn't exist
-- Note: This part needs to be run in SQL to bypass the UI if possible
INSERT INTO storage.buckets (id, name, public)
VALUES ('evidence', 'evidence', true)
ON CONFLICT (id) DO NOTHING;

-- 4. Set RLS Policies for Storage (Bucket: 'evidence')
-- Allow public access to view evidence
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE policyname = 'Public Read Access' AND tablename = 'objects' AND schemaname = 'storage'
    ) THEN
        CREATE POLICY "Public Read Access" ON storage.objects FOR SELECT USING (bucket_id = 'evidence');
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE policyname = 'Public Insert Access' AND tablename = 'objects' AND schemaname = 'storage'
    ) THEN
        CREATE POLICY "Public Insert Access" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'evidence');
    END IF;
END $$;

-- 5. Set RLS Policies for Database (Table: 'cases' and 'evidence')
ALTER TABLE public.cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evidence ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Enable all for all' AND tablename = 'cases') THEN
        CREATE POLICY "Enable all for all" ON public.cases FOR ALL USING (true) WITH CHECK (true);
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Enable all for all' AND tablename = 'evidence') THEN
        CREATE POLICY "Enable all for all" ON public.evidence FOR ALL USING (true) WITH CHECK (true);
    END IF;
END $$;

-- 6. Add some default case types for the filter if needed
-- (Optional: you can add more metadata tables here)
