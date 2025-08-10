-- =====================================================
-- THE EDIT HUB - DATABASE VERIFICATION SCRIPT
-- Run this after the main setup to verify everything works
-- =====================================================

-- Check all tables exist
SELECT 
    'Tables Created:' as check_type,
    COUNT(*) as count
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN (
    'access_codes', 'groups', 'clients', 'videos', 'feedback',
    'chat_rooms', 'chat_participants', 'chat_messages',
    'video_analytics', 'notifications'
);

-- Check indexes exist
SELECT 
    'Indexes Created:' as check_type,
    COUNT(*) as count
FROM pg_indexes 
WHERE schemaname = 'public'
AND indexname LIKE 'idx_%';

-- Check RLS is enabled
SELECT 
    'RLS Enabled Tables:' as check_type,
    COUNT(*) as count
FROM pg_tables t
JOIN pg_class c ON c.relname = t.tablename
WHERE t.schemaname = 'public'
AND c.relrowsecurity = true;

-- Check policies exist
SELECT 
    'RLS Policies:' as check_type,
    COUNT(*) as count
FROM pg_policies
WHERE schemaname = 'public';

-- Check functions exist
SELECT 
    'Functions Created:' as check_type,
    COUNT(*) as count
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public'
AND p.proname IN ('update_updated_at_column', 'update_video_status', 'increment_video_view_count', 'get_client_videos', 'create_video_chat_room');

-- Check triggers exist
SELECT 
    'Triggers Created:' as check_type,
    COUNT(*) as count
FROM information_schema.triggers
WHERE trigger_schema = 'public';

-- Check views exist
SELECT 
    'Views Created:' as check_type,
    COUNT(*) as count
FROM information_schema.views
WHERE table_schema = 'public'
AND table_name IN ('video_details', 'client_details', 'feedback_details');

-- Verify sample data
SELECT '=== SAMPLE DATA VERIFICATION ===' as section;

SELECT 'Access Codes by Role:' as data_type;
SELECT role, COUNT(*) as count FROM access_codes GROUP BY role ORDER BY role;

SELECT 'Groups:' as data_type;
SELECT group_name, COUNT(c.client_id) as client_count
FROM groups g
LEFT JOIN clients c ON g.group_id = c.group_id
GROUP BY g.group_id, g.group_name
ORDER BY g.group_name;

SELECT 'Videos by Group:' as data_type;
SELECT g.group_name, COUNT(v.video_id) as video_count
FROM groups g
LEFT JOIN videos v ON g.group_id = v.group_id
GROUP BY g.group_id, g.group_name
ORDER BY g.group_name;

SELECT 'Feedback Count:' as data_type;
SELECT COUNT(*) as total_feedback FROM feedback;

-- Test the custom function
SELECT '=== TESTING CUSTOM FUNCTIONS ===' as section;

SELECT 'Videos for CLIENT001:' as test_type;
SELECT * FROM get_client_videos('CLIENT001');

-- Test views
SELECT '=== TESTING VIEWS ===' as section;

SELECT 'Video Details View:' as view_type;
SELECT video_id, name, group_name, editor_email FROM video_details LIMIT 3;

SELECT 'Client Details View:' as view_type;
SELECT client_name, group_name, access_code FROM client_details LIMIT 3;

SELECT 'Feedback Details View:' as view_type;
SELECT video_name, client_name, comment FROM feedback_details LIMIT 3;

-- Check for any potential issues
SELECT '=== POTENTIAL ISSUES CHECK ===' as section;

-- Check for orphaned records
SELECT 'Orphaned Clients (no group):' as issue_type;
SELECT COUNT(*) FROM clients WHERE group_id IS NULL;

SELECT 'Orphaned Videos (no group):' as issue_type;
SELECT COUNT(*) FROM videos WHERE group_id IS NULL;

SELECT 'Inactive Access Codes:' as issue_type;
SELECT COUNT(*) FROM access_codes WHERE active = false;

SELECT 'Expired Videos:' as issue_type;
SELECT COUNT(*) FROM videos WHERE expiration_date IS NOT NULL AND expiration_date <= NOW();

-- Final status
SELECT '✅ DATABASE VERIFICATION COMPLETE!' as status;
SELECT 'If all counts are greater than 0 and no orphaned records exist, the database is ready!' as message;
