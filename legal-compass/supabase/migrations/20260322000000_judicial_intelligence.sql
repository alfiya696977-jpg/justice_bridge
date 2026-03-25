-- ==========================================
-- JUSTICE BRIDGE 4.0: JUDICIAL INTELLIGENCE UPGRADE
-- ==========================================

-- 1. Detailed Judicial Data in Cases Table
ALTER TABLE public.cases 
ADD COLUMN IF NOT EXISTS timeline JSONB DEFAULT '[]',
ADD COLUMN IF NOT EXISTS evidence_list JSONB DEFAULT '[]',
ADD COLUMN IF NOT EXISTS legal_sections JSONB DEFAULT '[]',
ADD COLUMN IF NOT EXISTS recommendation JSONB DEFAULT '{}',
ADD COLUMN IF NOT EXISTS win_probability_breakdown JSONB DEFAULT '{}',
ADD COLUMN IF NOT EXISTS factor_weights JSONB DEFAULT '{}',
ADD COLUMN IF NOT EXISTS decision_history JSONB DEFAULT '[]';

-- 2. Evidence Strength & Tagging (Optional: could be a separate table but JSONB is faster for AI)
-- Already handled by evidence_list JSONB column above

-- 3. Update Status to include Decision-based states
-- Pending, Under Review, Action Taken, Closed are standard.
-- We ensure the status column exists and has a default.
ALTER TABLE public.cases ALTER COLUMN status SET DEFAULT 'Pending';

-- 4. Enable RLS (Should already be enabled, but reinforcing)
ALTER TABLE public.cases ENABLE ROW LEVEL SECURITY;
