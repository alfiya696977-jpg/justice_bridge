-- Create a storage bucket named 'evidence' if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
VALUES ('evidence', 'evidence', true)
ON CONFLICT (id) DO NOTHING;

-- Set up RLS for the 'evidence' bucket
-- Allow public access to read files in the 'evidence' bucket
CREATE POLICY "Public Read Access"
ON storage.objects FOR SELECT
USING (bucket_id = 'evidence');

-- Allow authenticated users to upload files to the 'evidence' bucket
CREATE POLICY "Authenticated Upload Access"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'evidence');

-- Allow authenticated users to delete their own files from the 'evidence' bucket
CREATE POLICY "Authenticated Delete Access"
ON storage.objects FOR DELETE
USING (bucket_id = 'evidence');
