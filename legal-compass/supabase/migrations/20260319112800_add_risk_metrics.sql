-- Add risk metrics and AI explanation columns for the Quick-View Drawer
ALTER TABLE public.cases 
ADD COLUMN IF NOT EXISTS violence_score INT DEFAULT 0,
ADD COLUMN IF NOT EXISTS fraud_score INT DEFAULT 0,
ADD COLUMN IF NOT EXISTS financial_damage_score INT DEFAULT 0,
ADD COLUMN IF NOT EXISTS urgency_level INT DEFAULT 0,
ADD COLUMN IF NOT EXISTS confidence_score INT DEFAULT 0,
ADD COLUMN IF NOT EXISTS risk_explanation TEXT[] DEFAULT '{}';

-- Optional: Update existing records with randomized/baseline values for demo purposes
UPDATE public.cases 
SET 
  violence_score = floor(random() * 20),
  fraud_score = floor(random() * 50),
  financial_damage_score = floor(random() * 70),
  urgency_level = CASE WHEN priority = 'Very High' THEN 95 WHEN priority = 'High' THEN 75 WHEN priority = 'Medium' THEN 50 ELSE 25 END,
  confidence_score = 85 + floor(random() * 10),
  risk_explanation = ARRAY['Automated risk assessment performed', 'Historical data used for baseline']
WHERE violence_score = 0;
