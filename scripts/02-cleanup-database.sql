-- =====================================================
-- THE EDIT HUB - DATABASE CLEANUP SCRIPT
-- Use this to completely reset the database
-- WARNING: This will delete ALL data!
-- =====================================================

-- Disable RLS temporarily
ALTER TABLE IF EXISTS chat_messages DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS chat_participants DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS chat_rooms DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS video_analytics DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS notifications DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS feedback DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS videos DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS clients DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS groups DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS access_codes DISABLE ROW LEVEL SECURITY;

-- Drop all policies
DROP POLICY IF EXISTS "Allow all operations on access_codes" ON access_codes;
DROP POLICY IF EXISTS "Allow all operations on groups" ON groups;
DROP POLICY IF EXISTS "Allow all operations on clients" ON clients;
DROP POLICY IF EXISTS "Allow all operations on videos" ON videos;
DROP POLICY IF EXISTS "Allow all operations on feedback" ON feedback;
DROP POLICY IF EXISTS "Allow all operations on chat_rooms" ON chat_rooms;
DROP POLICY IF EXISTS "Allow all operations on chat_participants" ON chat_participants;
DROP POLICY IF EXISTS "Allow all operations on chat_messages" ON chat_messages;
DROP POLICY IF EXISTS "Allow all operations on video_analytics" ON video_analytics;
DROP POLICY IF EXISTS "Allow all operations on notifications" ON notifications;

-- Drop all triggers
DROP TRIGGER IF EXISTS update_access_codes_updated_at ON access_codes;
DROP TRIGGER IF EXISTS update_groups_updated_at ON groups;
DROP TRIGGER IF EXISTS update_clients_updated_at ON clients;
DROP TRIGGER IF EXISTS update_videos_updated_at ON videos;
DROP TRIGGER IF EXISTS update_feedback_updated_at ON feedback;
DROP TRIGGER IF EXISTS update_chat_rooms_updated_at ON chat_rooms;
DROP TRIGGER IF EXISTS check_video_expiration ON videos;
DROP TRIGGER IF EXISTS increment_view_count ON video_analytics;

-- Drop all functions
DROP FUNCTION IF EXISTS update_updated_at_column();
DROP FUNCTION IF EXISTS update_video_status();
DROP FUNCTION IF EXISTS increment_video_view_count();
DROP FUNCTION IF EXISTS get_client_videos(VARCHAR);
DROP FUNCTION IF EXISTS create_video_chat_room(UUID, UUID);

-- Drop all views
DROP VIEW IF EXISTS video_details;
DROP VIEW IF EXISTS client_details;
DROP VIEW IF EXISTS feedback_details;

-- Drop all tables (in correct order due to foreign keys)
DROP TABLE IF EXISTS notifications CASCADE;
DROP TABLE IF EXISTS video_analytics CASCADE;
DROP TABLE IF EXISTS chat_messages CASCADE;
DROP TABLE IF EXISTS chat_participants CASCADE;
DROP TABLE IF EXISTS chat_rooms CASCADE;
DROP TABLE IF EXISTS feedback CASCADE;
DROP TABLE IF EXISTS videos CASCADE;
DROP TABLE IF EXISTS clients CASCADE;
DROP TABLE IF EXISTS groups CASCADE;
DROP TABLE IF EXISTS access_codes CASCADE;

-- Drop any remaining sequences
DROP SEQUENCE IF EXISTS access_codes_id_seq CASCADE;
DROP SEQUENCE IF EXISTS groups_group_id_seq CASCADE;
DROP SEQUENCE IF EXISTS clients_client_id_seq CASCADE;
DROP SEQUENCE IF EXISTS videos_video_id_seq CASCADE;
DROP SEQUENCE IF EXISTS feedback_feedback_id_seq CASCADE;
DROP SEQUENCE IF EXISTS chat_rooms_room_id_seq CASCADE;
DROP SEQUENCE IF EXISTS chat_participants_participant_id_seq CASCADE;
DROP SEQUENCE IF EXISTS chat_messages_message_id_seq CASCADE;
DROP SEQUENCE IF EXISTS video_analytics_analytics_id_seq CASCADE;
DROP SEQUENCE IF EXISTS notifications_notification_id_seq CASCADE;

SELECT '🧹 DATABASE CLEANUP COMPLETE!' as status;
SELECT 'All tables, functions, triggers, and policies have been removed.' as message;
SELECT 'You can now run the setup script to recreate everything fresh.' as next_step;
