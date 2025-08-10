-- Create access_codes table
CREATE TABLE IF NOT EXISTS access_codes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  code VARCHAR(20) UNIQUE NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('main_admin', 'admin', 'moderator', 'client')),
  assigned_to_email VARCHAR(255),
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create groups table
CREATE TABLE IF NOT EXISTS groups (
  group_id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  group_name VARCHAR(255) NOT NULL,
  created_by UUID REFERENCES access_codes(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create clients table
CREATE TABLE IF NOT EXISTS clients (
  client_id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  client_name VARCHAR(255) NOT NULL,
  group_id UUID REFERENCES groups(group_id) ON DELETE CASCADE,
  access_code VARCHAR(20) REFERENCES access_codes(code),
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create videos table
CREATE TABLE IF NOT EXISTS videos (
  video_id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  group_id UUID REFERENCES groups(group_id) ON DELETE CASCADE,
  iframe_link TEXT NOT NULL,
  expiration_date TIMESTAMP WITH TIME ZONE,
  added_by UUID REFERENCES access_codes(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create feedback table
CREATE TABLE IF NOT EXISTS feedback (
  feedback_id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  video_id UUID REFERENCES videos(video_id) ON DELETE CASCADE,
  client_id UUID REFERENCES clients(client_id) ON DELETE CASCADE,
  timestamp_seconds INTEGER NOT NULL,
  comment TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert main admin code
INSERT INTO access_codes (code, role, assigned_to_email) 
VALUES ('7016565502', 'main_admin', 'admin@upsocial.com')
ON CONFLICT (code) DO NOTHING;

-- Enable Row Level Security
ALTER TABLE access_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE feedback ENABLE ROW LEVEL SECURITY;

-- Create policies (simplified for code-based access)
CREATE POLICY "Enable read access for all users" ON access_codes FOR SELECT USING (true);
CREATE POLICY "Enable read access for all users" ON groups FOR SELECT USING (true);
CREATE POLICY "Enable read access for all users" ON clients FOR SELECT USING (true);
CREATE POLICY "Enable read access for all users" ON videos FOR SELECT USING (true);
CREATE POLICY "Enable read access for all users" ON feedback FOR SELECT USING (true);

CREATE POLICY "Enable insert for all users" ON groups FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable insert for all users" ON clients FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable insert for all users" ON videos FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable insert for all users" ON feedback FOR INSERT WITH CHECK (true);

CREATE POLICY "Enable update for all users" ON groups FOR UPDATE USING (true);
CREATE POLICY "Enable update for all users" ON clients FOR UPDATE USING (true);
CREATE POLICY "Enable update for all users" ON videos FOR UPDATE USING (true);
CREATE POLICY "Enable update for all users" ON access_codes FOR UPDATE USING (true);

CREATE POLICY "Enable delete for all users" ON groups FOR DELETE USING (true);
CREATE POLICY "Enable delete for all users" ON clients FOR DELETE USING (true);
CREATE POLICY "Enable delete for all users" ON videos FOR DELETE USING (true);
CREATE POLICY "Enable delete for all users" ON feedback FOR DELETE USING (true);
