-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create departments table
CREATE TABLE IF NOT EXISTS departments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL UNIQUE,
  name_ps TEXT,
  name_dr TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create profiles table with role
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  department_id UUID REFERENCES departments(id),
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'manager', 'admin', 'super_admin')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create documents table
CREATE TABLE IF NOT EXISTS documents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  type TEXT,
  doc_category TEXT,
  letter_number TEXT UNIQUE,
  subject TEXT,
  sender_receiver TEXT,
  decree_source TEXT,
  issuer_authority TEXT,
  decree_date DATE,
  arrival_date DATE,
  minister_instruction TEXT,
  urgency TEXT,
  priority TEXT,
  deadline_years INTEGER DEFAULT 0,
  deadline_months INTEGER DEFAULT 0,
  deadline_days INTEGER DEFAULT 15,
  due_date DATE,
  status TEXT DEFAULT 'جریان',
  execution_status TEXT DEFAULT 'جریان',
  scan_url TEXT,
  qr_code_hash TEXT UNIQUE,
  custom_fields JSONB DEFAULT '{}',
  department_id UUID REFERENCES departments(id),
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create document_routing table
CREATE TABLE IF NOT EXISTS document_routing (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  document_id UUID REFERENCES documents(id) ON DELETE CASCADE,
  step_order INTEGER NOT NULL,
  from_entity TEXT NOT NULL,
  to_entity TEXT NOT NULL,
  routing_type TEXT,
  instruction_note TEXT,
  estimated_days INTEGER,
  delay_reason TEXT,
  new_status TEXT,
  action_scan_url TEXT,
  digital_signature TEXT,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_routing ENABLE ROW LEVEL SECURITY;

-- RLS Policies for departments
CREATE POLICY "Allow read access to all authenticated users" ON departments
  FOR SELECT USING (auth.role() = 'authenticated');

-- RLS Policies for profiles
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Admins can view all profiles" ON profiles
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'super_admin')
    )
  );

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Admins can update all profiles" ON profiles
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'super_admin')
    )
  );

-- RLS Policies for documents
CREATE POLICY "Users can view documents in their department" ON documents
  FOR SELECT USING (
    department_id IN (
      SELECT department_id FROM profiles WHERE id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'super_admin')
    )
  );

CREATE POLICY "Users can insert documents" ON documents
  FOR INSERT WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users can update own documents" ON documents
  FOR UPDATE USING (auth.uid() = created_by);

CREATE POLICY "Admins can update all documents" ON documents
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'super_admin')
    )
  );

-- RLS Policies for document_routing
CREATE POLICY "Users can view routing for their documents" ON document_routing
  FOR SELECT USING (
    document_id IN (
      SELECT id FROM documents WHERE department_id IN (
        SELECT department_id FROM profiles WHERE id = auth.uid()
      ) OR created_by = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'super_admin')
    )
  );

CREATE POLICY "Users can insert routing for their documents" ON document_routing
  FOR INSERT WITH CHECK (
    document_id IN (
      SELECT id FROM documents WHERE created_by = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'super_admin')
    )
  );

-- Function to check if user is admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'super_admin')
  );
END;
$$;

-- Function to check if user is super_admin
CREATE OR REPLACE FUNCTION is_super_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin'
  );
END;
$$;

-- Insert default departments
INSERT INTO departments (name, name_ps, name_dr) VALUES
  ('Ministry Office', 'مقام محترم وزارت', 'مقام محترم وزارت'),
  ('Office of the Minister', 'ریاست دفتر', 'ریاست دفتر'),
  ('Internal Audit', 'ریاست تفتیش داخلی', 'ریاست تفتیش داخلی'),
  ('Policy and Planning', 'ریاست پالیسی و پلان', 'ریاست پالیسی و پلان'),
  ('Coordination and Provincial Relations', 'ریاست هماهنگی و ارتباط با ولایات', 'ریاست هماهنگی و ارتباط با ولایات'),
  ('Technical Archive Authority', 'آمریت آرشیف تخنیکی', 'آمریت آرشیف تخنیکی'),
  ('Legal Affairs', 'ریاست امور حقوقی', 'ریاست امور حقوقی'),
  ('Institute of Urban Development and Housing', 'ریاست انستیتوت شهرسازی و مسکن', 'ریاست انستیتوت شهرسازی و مسکن'),
  ('Permanent Housing for Migrants', 'ریاست دارالانشاء اسکان دایمی امور مهاجرین', 'ریاست دارالانشاء اسکان دایمی امور مهاجرین'),
  ('Technical Advisory', 'مشاوریت تخنیکی', 'مشاوریت تخنیکی'),
  ('Map Visa Board', 'بورد ویزه نقشه‌ها', 'بورد ویزه نقشه‌ها'),
  ('Urban Affairs Deputy', 'معینیت امور شهری', 'معینیت امور شهری'),
  ('Historic Cities Preservation', 'ریاست حفاظت از شهرهای قدیم', 'ریاست حفاظت از شهرهای قدیم'),
  ('Survey and GIS', 'ریاست سروی و GIS', 'ریاست سروی و GIS'),
  ('General Urban Development', 'ریاست عمومی شهرسازی', 'ریاست عمومی شهرسازی'),
  ('Urban Studies and National Master Plans', 'ریاست مطالعات شهری و پلان‌های جامع ملی', 'ریاست مطالعات شهری و پلان‌های جامع ملی'),
  ('Detailed Plans', 'ریاست پلان‌های تفصیلی', 'ریاست پلان‌های تفصیلی'),
  ('Urban Infrastructure Design', 'ریاست طراحی زیربنای شهری', 'ریاست طراحی زیربنای شهری')
ON CONFLICT (name) DO NOTHING;

-- Create storage bucket for document scans
INSERT INTO storage.buckets (id, name, public) VALUES ('documents_scans', 'documents_scans', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies
CREATE POLICY "Public read access" ON storage.objects
  FOR SELECT USING (bucket_id = 'documents_scans');

CREATE POLICY "Authenticated users can upload" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'documents_scans' AND auth.role() = 'authenticated');

CREATE POLICY "Users can update own uploads" ON storage.objects
  FOR UPDATE USING (bucket_id = 'documents_scans' AND auth.uid() = owner);

CREATE POLICY "Admins can delete any upload" ON storage.objects
  FOR DELETE USING (bucket_id = 'documents_scans' AND EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'super_admin')
  ));