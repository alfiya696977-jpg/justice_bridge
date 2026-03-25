-- Add status and history columns for the Decision System
ALTER TABLE public.cases 
ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'Pending',
ADD COLUMN IF NOT EXISTS case_history JSONB DEFAULT '[]'::jsonb;

-- Optional: Update existing records to have an initial history entry
UPDATE public.cases 
SET case_history = jsonb_build_array(
  jsonb_build_object(
    'status', 'Pending',
    'timestamp', created_at,
    'comment', 'Initial case analysis completed'
  )
)
WHERE case_history = '[]'::jsonb;
