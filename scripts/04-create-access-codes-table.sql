-- =====================================================
-- CREATE ACCESS CODES TABLE - SIMPLE VERSION
-- This script creates just the access_codes table
-- =====================================================

-- Drop table if it exists (be careful in production)
DROP TABLE IF EXISTS access_codes CASCADE;

-- Create the access_codes table
CREATE TABLE access_codes (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    code VARCHAR(50) UNIQUE NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('main_admin', 'admin', 'moderator', 'editor', 'client')),
    assigned_to_email VARCHAR(255),
    active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX idx_access_codes_code ON access_codes(code);
CREATE INDEX idx_access_codes_role ON access_codes(role);
CREATE INDEX idx_access_codes_active ON access_codes(active);

-- Enable Row Level Security
ALTER TABLE access_codes ENABLE ROW LEVEL SECURITY;

-- Create a permissive policy for code-based access
CREATE POLICY "Allow all operations on access_codes" ON access_codes 
FOR ALL 
USING (true) 
WITH CHECK (true);

-- Insert working access codes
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

-- Verify the setup
SELECT 'Setup completed successfully!' as status;
SELECT 'Total codes inserted:' as info, COUNT(*) as count FROM access_codes;
SELECT 'Codes by role:' as breakdown;
SELECT role, COUNT(*) as count FROM access_codes GROUP BY role ORDER BY role;

-- Show all codes for reference
SELECT 'All access codes:' as reference;
SELECT code, role, assigned_to_email, active FROM access_codes ORDER BY role, code;
