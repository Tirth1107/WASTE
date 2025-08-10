-- =====================================================
-- INSERT WORKING ACCESS CODES
-- This script ensures we have working access codes
-- =====================================================

-- First, let's make sure the access_codes table exists
-- If it doesn't exist, create it
CREATE TABLE IF NOT EXISTS access_codes (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    code VARCHAR(50) UNIQUE NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('main_admin', 'admin', 'moderator', 'editor', 'client')),
    assigned_to_email VARCHAR(255),
    active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS if not already enabled
ALTER TABLE access_codes ENABLE ROW LEVEL SECURITY;

-- Drop existing policy if it exists
DROP POLICY IF EXISTS "Allow all operations on access_codes" ON access_codes;

-- Create permissive policy for code-based access
CREATE POLICY "Allow all operations on access_codes" ON access_codes FOR ALL USING (true) WITH CHECK (true);

-- Clear existing codes to avoid conflicts
DELETE FROM access_codes;

-- Insert guaranteed working codes
INSERT INTO access_codes (code, role, assigned_to_email, active) VALUES 
-- Main Admin codes
('MAINADMIN', 'main_admin', 'admin@upsocial.com', true),
('SUPERADMIN', 'main_admin', 'super@upsocial.com', true),
('MAINADMIN2024', 'main_admin', 'admin@upsocial.com', true),

-- Admin codes
('ADMIN123', 'admin', 'admin1@upsocial.com', true),
('ADMIN456', 'admin', 'admin2@upsocial.com', true),
('TESTADMIN', 'admin', 'testadmin@upsocial.com', true),

-- Editor codes
('EDITOR123', 'editor', 'editor1@upsocial.com', true),
('EDITOR456', 'editor', 'editor2@upsocial.com', true),
('TESTEDITOR', 'editor', 'testeditor@upsocial.com', true),

-- Moderator codes
('MOD123', 'moderator', 'mod1@upsocial.com', true),
('TESTMOD', 'moderator', 'testmod@upsocial.com', true),

-- Client codes
('CLIENT123', 'client', null, true),
('CLIENT456', 'client', null, true),
('TESTCLIENT', 'client', null, true),
('DEMOCLIENT', 'client', null, true),
('SAMPLECLIENT', 'client', null, true);

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_access_codes_code ON access_codes(code);
CREATE INDEX IF NOT EXISTS idx_access_codes_active ON access_codes(active);

-- Verify the insertion
SELECT 'Access codes inserted successfully!' as status;
SELECT code, role, active FROM access_codes ORDER BY role, code;

-- Show count by role
SELECT 
    role,
    COUNT(*) as count,
    COUNT(CASE WHEN active THEN 1 END) as active_count
FROM access_codes 
GROUP BY role 
ORDER BY role;
