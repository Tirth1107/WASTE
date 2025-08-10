-- =====================================================
-- THE EDIT HUB - COMPLETE DATABASE SETUP
-- This script creates the entire database from scratch
-- =====================================================

-- Drop existing tables if they exist (in correct order due to foreign keys)
DROP TABLE IF EXISTS chat_messages CASCADE;
DROP TABLE IF EXISTS chat_participants CASCADE;
DROP TABLE IF EXISTS chat_rooms CASCADE;
DROP TABLE IF EXISTS feedback CASCADE;
DROP TABLE IF EXISTS videos CASCADE;
DROP TABLE IF EXISTS clients CASCADE;
DROP TABLE IF EXISTS groups CASCADE;
DROP TABLE IF EXISTS access_codes CASCADE;

-- Drop existing policies
DROP POLICY IF EXISTS "Allow all operations on access_codes" ON access_codes;
DROP POLICY IF EXISTS "Allow all operations on groups" ON groups;
DROP POLICY IF EXISTS "Allow all operations on clients" ON clients;
DROP POLICY IF EXISTS "Allow all operations on videos" ON videos;
DROP POLICY IF EXISTS "Allow all operations on feedback" ON feedback;
DROP POLICY IF EXISTS "Users can view chat rooms they participate in" ON chat_rooms;
DROP POLICY IF EXISTS "Users can create chat rooms" ON chat_rooms;
DROP POLICY IF EXISTS "Users can view participants in their rooms" ON chat_participants;
DROP POLICY IF EXISTS "Users can join chat rooms" ON chat_participants;
DROP POLICY IF EXISTS "Users can view messages in their rooms" ON chat_messages;
DROP POLICY IF EXISTS "Users can send messages to their rooms" ON chat_messages;

-- =====================================================
-- CREATE TABLES
-- =====================================================

-- 1. ACCESS CODES TABLE (Base authentication)
CREATE TABLE access_codes (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    code VARCHAR(50) UNIQUE NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('main_admin', 'admin', 'moderator', 'editor', 'client')),
    assigned_to_email VARCHAR(255),
    active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. GROUPS TABLE (Client organization)
CREATE TABLE groups (
    group_id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    group_name VARCHAR(255) NOT NULL,
    description TEXT,
    created_by UUID REFERENCES access_codes(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. CLIENTS TABLE (End users who view videos)
CREATE TABLE clients (
    client_id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    client_name VARCHAR(255) NOT NULL,
    client_email VARCHAR(255),
    group_id UUID REFERENCES groups(group_id) ON DELETE CASCADE,
    access_code VARCHAR(50) REFERENCES access_codes(code) ON DELETE CASCADE,
    active BOOLEAN DEFAULT true,
    last_login TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. VIDEOS TABLE (Video content with editor assignment)
CREATE TABLE videos (
    video_id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    group_id UUID REFERENCES groups(group_id) ON DELETE CASCADE,
    iframe_link TEXT NOT NULL,
    thumbnail_url TEXT,
    duration_seconds INTEGER DEFAULT 0,
    expiration_date TIMESTAMP WITH TIME ZONE,
    editor_id UUID REFERENCES access_codes(id), -- NEW: Editor assignment
    added_by UUID REFERENCES access_codes(id),
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'archived', 'expired')),
    view_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. FEEDBACK TABLE (Timeline-based comments)
CREATE TABLE feedback (
    feedback_id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    video_id UUID REFERENCES videos(video_id) ON DELETE CASCADE,
    client_id UUID REFERENCES clients(client_id) ON DELETE CASCADE,
    timestamp_seconds INTEGER NOT NULL,
    comment TEXT NOT NULL,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'resolved', 'archived')),
    priority VARCHAR(10) DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. CHAT ROOMS TABLE (Communication channels)
CREATE TABLE chat_rooms (
    room_id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    room_name VARCHAR(255),
    room_type VARCHAR(20) NOT NULL CHECK (room_type IN ('direct', 'video', 'group', 'general')),
    video_id UUID REFERENCES videos(video_id) ON DELETE CASCADE,
    group_id UUID REFERENCES groups(group_id) ON DELETE CASCADE,
    created_by UUID REFERENCES access_codes(id),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. CHAT PARTICIPANTS TABLE (Who can access which chat rooms)
CREATE TABLE chat_participants (
    participant_id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    room_id UUID REFERENCES chat_rooms(room_id) ON DELETE CASCADE,
    user_id UUID REFERENCES access_codes(id) ON DELETE CASCADE,
    user_type VARCHAR(20) NOT NULL CHECK (user_type IN ('main_admin', 'admin', 'moderator', 'editor', 'client')),
    user_name VARCHAR(255) NOT NULL,
    user_email VARCHAR(255),
    is_active BOOLEAN DEFAULT true,
    last_seen TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 8. CHAT MESSAGES TABLE (Actual messages)
CREATE TABLE chat_messages (
    message_id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    room_id UUID REFERENCES chat_rooms(room_id) ON DELETE CASCADE,
    sender_id UUID REFERENCES access_codes(id) ON DELETE CASCADE,
    sender_name VARCHAR(255) NOT NULL,
    sender_role VARCHAR(20) NOT NULL,
    sender_email VARCHAR(255),
    message_text TEXT NOT NULL,
    message_type VARCHAR(20) DEFAULT 'text' CHECK (message_type IN ('text', 'system', 'file', 'image')),
    is_edited BOOLEAN DEFAULT false,
    edited_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 9. VIDEO ANALYTICS TABLE (Track video interactions)
CREATE TABLE video_analytics (
    analytics_id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    video_id UUID REFERENCES videos(video_id) ON DELETE CASCADE,
    client_id UUID REFERENCES clients(client_id) ON DELETE CASCADE,
    session_id UUID DEFAULT gen_random_uuid(),
    action_type VARCHAR(50) NOT NULL CHECK (action_type IN ('view', 'play', 'pause', 'seek', 'feedback', 'complete')),
    timestamp_seconds INTEGER,
    duration_watched INTEGER DEFAULT 0,
    device_info JSONB,
    ip_address INET,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 10. NOTIFICATIONS TABLE (System notifications)
CREATE TABLE notifications (
    notification_id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    recipient_id UUID REFERENCES access_codes(id) ON DELETE CASCADE,
    sender_id UUID REFERENCES access_codes(id) ON DELETE SET NULL,
    notification_type VARCHAR(50) NOT NULL CHECK (notification_type IN ('feedback', 'video_added', 'assignment', 'system', 'chat')),
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    related_video_id UUID REFERENCES videos(video_id) ON DELETE CASCADE,
    related_feedback_id UUID REFERENCES feedback(feedback_id) ON DELETE CASCADE,
    is_read BOOLEAN DEFAULT false,
    read_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- CREATE INDEXES FOR PERFORMANCE
-- =====================================================

-- Access codes indexes
CREATE INDEX idx_access_codes_code ON access_codes(code);
CREATE INDEX idx_access_codes_role ON access_codes(role);
CREATE INDEX idx_access_codes_active ON access_codes(active);

-- Groups indexes
CREATE INDEX idx_groups_created_by ON groups(created_by);
CREATE INDEX idx_groups_created_at ON groups(created_at);

-- Clients indexes
CREATE INDEX idx_clients_group_id ON clients(group_id);
CREATE INDEX idx_clients_access_code ON clients(access_code);
CREATE INDEX idx_clients_active ON clients(active);

-- Videos indexes
CREATE INDEX idx_videos_group_id ON videos(group_id);
CREATE INDEX idx_videos_editor_id ON videos(editor_id);
CREATE INDEX idx_videos_added_by ON videos(added_by);
CREATE INDEX idx_videos_status ON videos(status);
CREATE INDEX idx_videos_expiration_date ON videos(expiration_date);
CREATE INDEX idx_videos_created_at ON videos(created_at);

-- Feedback indexes
CREATE INDEX idx_feedback_video_id ON feedback(video_id);
CREATE INDEX idx_feedback_client_id ON feedback(client_id);
CREATE INDEX idx_feedback_timestamp ON feedback(timestamp_seconds);
CREATE INDEX idx_feedback_status ON feedback(status);
CREATE INDEX idx_feedback_created_at ON feedback(created_at);

-- Chat indexes
CREATE INDEX idx_chat_rooms_video_id ON chat_rooms(video_id);
CREATE INDEX idx_chat_rooms_group_id ON chat_rooms(group_id);
CREATE INDEX idx_chat_rooms_type ON chat_rooms(room_type);
CREATE INDEX idx_chat_participants_room_id ON chat_participants(room_id);
CREATE INDEX idx_chat_participants_user_id ON chat_participants(user_id);
CREATE INDEX idx_chat_messages_room_id ON chat_messages(room_id);
CREATE INDEX idx_chat_messages_sender_id ON chat_messages(sender_id);
CREATE INDEX idx_chat_messages_created_at ON chat_messages(created_at);

-- Analytics indexes
CREATE INDEX idx_video_analytics_video_id ON video_analytics(video_id);
CREATE INDEX idx_video_analytics_client_id ON video_analytics(client_id);
CREATE INDEX idx_video_analytics_action_type ON video_analytics(action_type);
CREATE INDEX idx_video_analytics_created_at ON video_analytics(created_at);

-- Notifications indexes
CREATE INDEX idx_notifications_recipient_id ON notifications(recipient_id);
CREATE INDEX idx_notifications_type ON notifications(notification_type);
CREATE INDEX idx_notifications_is_read ON notifications(is_read);
CREATE INDEX idx_notifications_created_at ON notifications(created_at);

-- =====================================================
-- CREATE FUNCTIONS AND TRIGGERS
-- =====================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply updated_at triggers to all relevant tables
CREATE TRIGGER update_access_codes_updated_at BEFORE UPDATE ON access_codes FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_groups_updated_at BEFORE UPDATE ON groups FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_clients_updated_at BEFORE UPDATE ON clients FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_videos_updated_at BEFORE UPDATE ON videos FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_feedback_updated_at BEFORE UPDATE ON feedback FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_chat_rooms_updated_at BEFORE UPDATE ON chat_rooms FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to automatically update video status based on expiration
CREATE OR REPLACE FUNCTION update_video_status()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.expiration_date IS NOT NULL AND NEW.expiration_date <= NOW() THEN
        NEW.status = 'expired';
    END IF;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER check_video_expiration BEFORE UPDATE ON videos FOR EACH ROW EXECUTE FUNCTION update_video_status();

-- Function to increment view count
CREATE OR REPLACE FUNCTION increment_video_view_count()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.action_type = 'view' THEN
        UPDATE videos SET view_count = view_count + 1 WHERE video_id = NEW.video_id;
    END IF;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER increment_view_count AFTER INSERT ON video_analytics FOR EACH ROW EXECUTE FUNCTION increment_video_view_count();

-- =====================================================
-- ENABLE ROW LEVEL SECURITY
-- =====================================================

ALTER TABLE access_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE video_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- CREATE RLS POLICIES (Permissive for code-based access)
-- =====================================================

-- Access codes policies
CREATE POLICY "Allow all operations on access_codes" ON access_codes FOR ALL USING (true) WITH CHECK (true);

-- Groups policies
CREATE POLICY "Allow all operations on groups" ON groups FOR ALL USING (true) WITH CHECK (true);

-- Clients policies
CREATE POLICY "Allow all operations on clients" ON clients FOR ALL USING (true) WITH CHECK (true);

-- Videos policies
CREATE POLICY "Allow all operations on videos" ON videos FOR ALL USING (true) WITH CHECK (true);

-- Feedback policies
CREATE POLICY "Allow all operations on feedback" ON feedback FOR ALL USING (true) WITH CHECK (true);

-- Chat rooms policies
CREATE POLICY "Allow all operations on chat_rooms" ON chat_rooms FOR ALL USING (true) WITH CHECK (true);

-- Chat participants policies
CREATE POLICY "Allow all operations on chat_participants" ON chat_participants FOR ALL USING (true) WITH CHECK (true);

-- Chat messages policies
CREATE POLICY "Allow all operations on chat_messages" ON chat_messages FOR ALL USING (true) WITH CHECK (true);

-- Video analytics policies
CREATE POLICY "Allow all operations on video_analytics" ON video_analytics FOR ALL USING (true) WITH CHECK (true);

-- Notifications policies
CREATE POLICY "Allow all operations on notifications" ON notifications FOR ALL USING (true) WITH CHECK (true);

-- =====================================================
-- INSERT INITIAL DATA
-- =====================================================

-- Insert main admin access code
INSERT INTO access_codes (code, role, assigned_to_email, active) VALUES 
('MAINADMIN2024', 'main_admin', 'admin@upsocial.com', true);

-- Insert sample admin codes
INSERT INTO access_codes (code, role, assigned_to_email, active) VALUES 
('ADMIN001', 'admin', 'admin1@upsocial.com', true),
('ADMIN002', 'admin', 'admin2@upsocial.com', true);

-- Insert sample moderator codes
INSERT INTO access_codes (code, role, assigned_to_email, active) VALUES 
('MOD001', 'moderator', 'mod1@upsocial.com', true),
('MOD002', 'moderator', 'mod2@upsocial.com', true);

-- Insert sample editor codes
INSERT INTO access_codes (code, role, assigned_to_email, active) VALUES 
('EDITOR001', 'editor', 'editor1@upsocial.com', true),
('EDITOR002', 'editor', 'editor2@upsocial.com', true),
('EDITOR003', 'editor', 'editor3@upsocial.com', true);

-- Insert sample client codes
INSERT INTO access_codes (code, role, active) VALUES 
('CLIENT001', 'client', true),
('CLIENT002', 'client', true),
('CLIENT003', 'client', true),
('CLIENT004', 'client', true),
('CLIENT005', 'client', true);

-- Insert sample groups
INSERT INTO groups (group_name, description, created_by) VALUES 
('Premium Clients', 'High-priority client group with premium features', (SELECT id FROM access_codes WHERE code = 'MAINADMIN2024')),
('Standard Clients', 'Regular client group with standard features', (SELECT id FROM access_codes WHERE code = 'ADMIN001')),
('Beta Testers', 'Early access group for testing new features', (SELECT id FROM access_codes WHERE code = 'ADMIN002'));

-- Insert sample clients
INSERT INTO clients (client_name, client_email, group_id, access_code) VALUES 
('John Smith', 'john.smith@example.com', (SELECT group_id FROM groups WHERE group_name = 'Premium Clients'), 'CLIENT001'),
('Sarah Johnson', 'sarah.johnson@example.com', (SELECT group_id FROM groups WHERE group_name = 'Premium Clients'), 'CLIENT002'),
('Mike Davis', 'mike.davis@example.com', (SELECT group_id FROM groups WHERE group_name = 'Standard Clients'), 'CLIENT003'),
('Lisa Wilson', 'lisa.wilson@example.com', (SELECT group_id FROM groups WHERE group_name = 'Standard Clients'), 'CLIENT004'),
('Tom Brown', 'tom.brown@example.com', (SELECT group_id FROM groups WHERE group_name = 'Beta Testers'), 'CLIENT005');

-- Insert sample videos
INSERT INTO videos (name, description, group_id, iframe_link, editor_id, added_by, duration_seconds) VALUES 
(
    'Product Demo Video', 
    'Comprehensive product demonstration for premium clients',
    (SELECT group_id FROM groups WHERE group_name = 'Premium Clients'),
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    (SELECT id FROM access_codes WHERE code = 'EDITOR001'),
    (SELECT id FROM access_codes WHERE code = 'ADMIN001'),
    300
),
(
    'Tutorial: Getting Started', 
    'Basic tutorial for new users',
    (SELECT group_id FROM groups WHERE group_name = 'Standard Clients'),
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    (SELECT id FROM access_codes WHERE code = 'EDITOR002'),
    (SELECT id FROM access_codes WHERE code = 'ADMIN001'),
    180
),
(
    'Beta Feature Preview', 
    'Preview of upcoming features for beta testers',
    (SELECT group_id FROM groups WHERE group_name = 'Beta Testers'),
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    (SELECT id FROM access_codes WHERE code = 'EDITOR003'),
    (SELECT id FROM access_codes WHERE code = 'ADMIN002'),
    240
);

-- Insert sample feedback
INSERT INTO feedback (video_id, client_id, timestamp_seconds, comment, priority) VALUES 
(
    (SELECT video_id FROM videos WHERE name = 'Product Demo Video'),
    (SELECT client_id FROM clients WHERE client_name = 'John Smith'),
    45,
    'Great introduction! Could you add more details about the pricing?',
    'normal'
),
(
    (SELECT video_id FROM videos WHERE name = 'Product Demo Video'),
    (SELECT client_id FROM clients WHERE client_name = 'Sarah Johnson'),
    120,
    'The audio quality could be improved in this section.',
    'high'
),
(
    (SELECT video_id FROM videos WHERE name = 'Tutorial: Getting Started'),
    (SELECT client_id FROM clients WHERE client_name = 'Mike Davis'),
    30,
    'This is very helpful! Thank you for the clear explanation.',
    'normal'
);

-- Create general chat room
INSERT INTO chat_rooms (room_name, room_type, created_by) VALUES 
('General Discussion', 'general', (SELECT id FROM access_codes WHERE code = 'MAINADMIN2024'));

-- Insert sample notifications
INSERT INTO notifications (recipient_id, sender_id, notification_type, title, message, related_video_id) VALUES 
(
    (SELECT id FROM access_codes WHERE code = 'EDITOR001'),
    (SELECT id FROM access_codes WHERE code = 'ADMIN001'),
    'assignment',
    'New Video Assignment',
    'You have been assigned to edit "Product Demo Video"',
    (SELECT video_id FROM videos WHERE name = 'Product Demo Video')
),
(
    (SELECT id FROM access_codes WHERE code = 'CLIENT001'),
    (SELECT id FROM access_codes WHERE code = 'ADMIN001'),
    'video_added',
    'New Video Available',
    'A new video "Product Demo Video" has been added to your group',
    (SELECT video_id FROM videos WHERE name = 'Product Demo Video')
);

-- =====================================================
-- CREATE VIEWS FOR EASIER DATA ACCESS
-- =====================================================

-- View for video details with editor and group info
CREATE OR REPLACE VIEW video_details AS
SELECT 
    v.video_id,
    v.name,
    v.description,
    v.iframe_link,
    v.duration_seconds,
    v.expiration_date,
    v.status,
    v.view_count,
    v.created_at,
    v.updated_at,
    g.group_name,
    g.group_id,
    e.code as editor_code,
    e.assigned_to_email as editor_email,
    a.code as added_by_code,
    a.assigned_to_email as added_by_email
FROM videos v
LEFT JOIN groups g ON v.group_id = g.group_id
LEFT JOIN access_codes e ON v.editor_id = e.id
LEFT JOIN access_codes a ON v.added_by = a.id;

-- View for client details with group info
CREATE OR REPLACE VIEW client_details AS
SELECT 
    c.client_id,
    c.client_name,
    c.client_email,
    c.access_code,
    c.active,
    c.last_login,
    c.created_at,
    g.group_name,
    g.group_id,
    g.description as group_description
FROM clients c
LEFT JOIN groups g ON c.group_id = g.group_id;

-- View for feedback with video and client details
CREATE OR REPLACE VIEW feedback_details AS
SELECT 
    f.feedback_id,
    f.timestamp_seconds,
    f.comment,
    f.status,
    f.priority,
    f.created_at,
    v.name as video_name,
    v.video_id,
    c.client_name,
    c.client_id,
    c.client_email,
    g.group_name
FROM feedback f
JOIN videos v ON f.video_id = v.video_id
JOIN clients c ON f.client_id = c.client_id
JOIN groups g ON c.group_id = g.group_id;

-- =====================================================
-- CREATE FUNCTIONS FOR COMMON OPERATIONS
-- =====================================================

-- Function to get active videos for a client
CREATE OR REPLACE FUNCTION get_client_videos(client_access_code VARCHAR)
RETURNS TABLE (
    video_id UUID,
    name VARCHAR,
    description TEXT,
    iframe_link TEXT,
    duration_seconds INTEGER,
    expiration_date TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE,
    editor_email VARCHAR
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        v.video_id,
        v.name,
        v.description,
        v.iframe_link,
        v.duration_seconds,
        v.expiration_date,
        v.created_at,
        e.assigned_to_email
    FROM videos v
    JOIN clients c ON v.group_id = c.group_id
    LEFT JOIN access_codes e ON v.editor_id = e.id
    WHERE c.access_code = client_access_code
    AND c.active = true
    AND v.status = 'active'
    AND (v.expiration_date IS NULL OR v.expiration_date > NOW())
    ORDER BY v.created_at DESC;
END;
$$ LANGUAGE plpgsql;

-- Function to create a video-specific chat room
CREATE OR REPLACE FUNCTION create_video_chat_room(video_uuid UUID, creator_id UUID)
RETURNS UUID AS $$
DECLARE
    room_uuid UUID;
    video_name VARCHAR;
    video_group_id UUID;
BEGIN
    -- Get video details
    SELECT v.name, v.group_id INTO video_name, video_group_id
    FROM videos v WHERE v.video_id = video_uuid;
    
    -- Create chat room
    INSERT INTO chat_rooms (room_name, room_type, video_id, group_id, created_by)
    VALUES (video_name || ' Discussion', 'video', video_uuid, video_group_id, creator_id)
    RETURNING room_id INTO room_uuid;
    
    RETURN room_uuid;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- FINAL VERIFICATION QUERIES
-- =====================================================

-- Verify table creation
SELECT 
    schemaname,
    tablename,
    tableowner
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename IN (
    'access_codes', 'groups', 'clients', 'videos', 'feedback',
    'chat_rooms', 'chat_participants', 'chat_messages',
    'video_analytics', 'notifications'
)
ORDER BY tablename;

-- Verify data insertion
SELECT 'access_codes' as table_name, COUNT(*) as record_count FROM access_codes
UNION ALL
SELECT 'groups', COUNT(*) FROM groups
UNION ALL
SELECT 'clients', COUNT(*) FROM clients
UNION ALL
SELECT 'videos', COUNT(*) FROM videos
UNION ALL
SELECT 'feedback', COUNT(*) FROM feedback
UNION ALL
SELECT 'chat_rooms', COUNT(*) FROM chat_rooms;

-- Show sample data
SELECT 'Sample Access Codes:' as info;
SELECT code, role, assigned_to_email, active FROM access_codes ORDER BY role, code;

SELECT 'Sample Groups:' as info;
SELECT group_name, description FROM groups;

SELECT 'Sample Videos:' as info;
SELECT name, description, duration_seconds FROM videos;

-- =====================================================
-- COMPLETION MESSAGE
-- =====================================================
SELECT '🎉 THE EDIT HUB DATABASE SETUP COMPLETE! 🎉' as status;
SELECT 'All tables, indexes, triggers, and sample data have been created successfully.' as message;
SELECT 'You can now use the application with the provided access codes.' as next_step;
