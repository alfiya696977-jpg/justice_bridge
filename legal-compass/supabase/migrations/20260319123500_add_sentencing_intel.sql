-- Add sentencing columns to cases table
ALTER TABLE public.cases 
ADD COLUMN IF NOT EXISTS suggested_punishment TEXT,
ADD COLUMN IF NOT EXISTS sentencing_reasoning TEXT;
