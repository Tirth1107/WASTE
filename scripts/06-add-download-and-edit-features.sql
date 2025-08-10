-- =====================================================
-- ADD DOWNLOAD LINK AND EDIT FEATURES
-- =====================================================

-- Add download_link column to videos table
ALTER TABLE videos ADD COLUMN IF NOT EXISTS download_link TEXT;

-- Update existing videos with sample download links (optional)
UPDATE videos SET download_link = 'https://example.com/download/' || video_id || '.mp4' 
WHERE name LIKE '%Demo%' OR name LIKE '%Tutorial%';

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_videos_download_link ON videos(download_link) WHERE download_link IS NOT NULL;

-- Verify the changes
SELECT 'Download link column added successfully!' as status;
SELECT video_id, name, download_link FROM videos LIMIT 5;
