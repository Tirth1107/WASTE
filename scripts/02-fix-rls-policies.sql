-- Drop existing policies
DROP POLICY IF EXISTS "Enable read access for all users" ON access_codes;
DROP POLICY IF EXISTS "Enable insert for all users" ON groups;
DROP POLICY IF EXISTS "Enable insert for all users" ON clients;
DROP POLICY IF EXISTS "Enable insert for all users" ON videos;
DROP POLICY IF EXISTS "Enable insert for all users" ON feedback;
DROP POLICY IF EXISTS "Enable update for all users" ON groups;
DROP POLICY IF EXISTS "Enable update for all users" ON clients;
DROP POLICY IF EXISTS "Enable update for all users" ON videos;
DROP POLICY IF EXISTS "Enable update for all users" ON access_codes;
DROP POLICY IF EXISTS "Enable delete for all users" ON groups;
DROP POLICY IF EXISTS "Enable delete for all users" ON clients;
DROP POLICY IF EXISTS "Enable delete for all users" ON videos;
DROP POLICY IF EXISTS "Enable delete for all users" ON feedback;

-- Create more permissive policies for code-based access
CREATE POLICY "Allow all operations on access_codes" ON access_codes FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on groups" ON groups FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on clients" ON clients FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on videos" ON videos FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on feedback" ON feedback FOR ALL USING (true) WITH CHECK (true);
