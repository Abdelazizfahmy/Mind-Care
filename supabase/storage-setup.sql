-- Avatar Storage Bucket Setup
-- This file sets up the avatar storage bucket and policies

-- Create avatars bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'avatars',
  'avatars',
  true,
  5242880, -- 5MB limit
  ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for avatars bucket

-- Allow authenticated users to upload their own avatars
CREATE POLICY "Users can upload their own avatar"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'avatars' 
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Allow authenticated users to update their own avatars
CREATE POLICY "Users can update their own avatar"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'avatars' 
  AND (storage.foldername(name))[1] = auth.uid()::text
)
WITH CHECK (
  bucket_id = 'avatars' 
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Allow authenticated users to delete their own avatars
CREATE POLICY "Users can delete their own avatar"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'avatars' 
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Allow public read access to all avatars
CREATE POLICY "Anyone can view avatars"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'avatars');

-- Function to automatically delete old avatar when new one is uploaded
CREATE OR REPLACE FUNCTION delete_old_avatar()
RETURNS TRIGGER AS $$
DECLARE
  old_avatar TEXT;
  new_avatar TEXT;
  old_path TEXT;
BEGIN
  old_avatar := OLD.raw_user_meta_data->>'avatar_url';
  new_avatar := NEW.raw_user_meta_data->>'avatar_url';

  -- Delete old avatar files when user updates their avatar_url
  IF old_avatar IS NOT NULL AND new_avatar IS DISTINCT FROM old_avatar THEN
    -- Extract the file path from the old URL
    old_path := substring(old_avatar from 'avatars/(.*)');
    
    IF old_path IS NOT NULL THEN
      DELETE FROM storage.objects 
      WHERE bucket_id = 'avatars' 
      AND name = old_path;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to delete old avatar on auth.users update
DROP TRIGGER IF EXISTS on_auth_user_avatar_updated ON auth.users;
CREATE TRIGGER on_auth_user_avatar_updated
  BEFORE UPDATE ON auth.users
  FOR EACH ROW
  WHEN (OLD.raw_user_meta_data->>'avatar_url' IS DISTINCT FROM NEW.raw_user_meta_data->>'avatar_url')
  EXECUTE FUNCTION delete_old_avatar();

-- Function to clean up orphaned avatars (optional maintenance)
CREATE OR REPLACE FUNCTION cleanup_orphaned_avatars()
RETURNS void AS $$
BEGIN
  DELETE FROM storage.objects
  WHERE bucket_id = 'avatars'
  AND created_at < NOW() - INTERVAL '30 days'
  AND NOT EXISTS (
    SELECT 1 FROM auth.users
    WHERE raw_user_meta_data->>'avatar_url' LIKE '%' || storage.objects.name
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
