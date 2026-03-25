-- ==========================================
-- JUSTICE BRIDGE 4.0: ADVANCED RAG & BULK PROCESSING SETUP
-- ==========================================

-- 1. Enable Vector Extension for RAG support
CREATE EXTENSION IF NOT EXISTS vector;

-- 2. Enhanced Cases Table for Detailed AI Analysis
ALTER TABLE public.cases 
ADD COLUMN IF NOT EXISTS key_facts TEXT[],
ADD COLUMN IF NOT EXISTS parties TEXT[],
ADD COLUMN IF NOT EXISTS legal_issues TEXT[],
ADD COLUMN IF NOT EXISTS suggested_actions TEXT[],
ADD COLUMN IF NOT EXISTS priority_score INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}';

-- 3. Document Chunks for Vector Search (RAG)
CREATE TABLE IF NOT EXISTS public.document_chunks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id UUID REFERENCES public.cases(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    embedding vector(1536), -- Standard OpenAI/embedding-3-small dimension
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 4. Search Function for RAG (Similarity Search)
CREATE OR REPLACE FUNCTION match_document_chunks (
  query_embedding vector(1536),
  match_threshold float,
  match_count int
)
RETURNS TABLE (
  id UUID,
  case_id UUID,
  content TEXT,
  similarity float,
  metadata JSONB
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    document_chunks.id,
    document_chunks.case_id,
    document_chunks.content,
    1 - (document_chunks.embedding <=> query_embedding) AS similarity,
    document_chunks.metadata
  FROM document_chunks
  WHERE 1 - (document_chunks.embedding <=> query_embedding) > match_threshold
  ORDER BY similarity DESC
  LIMIT match_count;
END;
$$;

-- 5. Set RLS Policies for Document Chunks
ALTER TABLE public.document_chunks ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Enable all for all' AND tablename = 'document_chunks') THEN
        CREATE POLICY "Enable all for all" ON public.document_chunks FOR ALL USING (true) WITH CHECK (true);
    END IF;
END $$;
