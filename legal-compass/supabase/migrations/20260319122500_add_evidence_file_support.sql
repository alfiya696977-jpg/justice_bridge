-- Add file path and type to evidence for storage integration
ALTER TABLE public.evidence 
ADD COLUMN IF NOT EXISTS file_path TEXT,
ADD COLUMN IF NOT EXISTS file_type TEXT;

-- Instructions: Create a storage bucket named 'evidence' in Supabase
-- and allow public/authenticated read access as per your security requirements.
