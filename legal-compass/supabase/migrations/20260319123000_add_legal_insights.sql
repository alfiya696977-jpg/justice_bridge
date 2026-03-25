-- Add legal insights columns to cases table
ALTER TABLE public.cases 
ADD COLUMN IF NOT EXISTS ipc_sections JSONB DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS case_category TEXT,
ADD COLUMN IF NOT EXISTS legal_description TEXT;
