-- Add new columns for AI reporting and file metadata
ALTER TABLE public.cases 
ADD COLUMN IF NOT EXISTS priority_score INT DEFAULT 0,
ADD COLUMN IF NOT EXISTS file_metadata JSONB DEFAULT '{}'::jsonb;

-- Update existing records to have a baseline score based on priority
UPDATE public.cases 
SET priority_score = 
  CASE 
    WHEN priority = 'Very High' THEN 90
    WHEN priority = 'High' THEN 75
    WHEN priority = 'Medium' THEN 50
    WHEN priority = 'Low' THEN 25
    ELSE 0
  END
WHERE priority_score = 0;
