-- Add facts and highlights columns for deeper AI analysis
ALTER TABLE public.cases 
ADD COLUMN IF NOT EXISTS facts TEXT[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS highlights TEXT[] DEFAULT '{}';
