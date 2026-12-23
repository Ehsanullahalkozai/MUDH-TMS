-- ============================================================================
-- MUDH-TMS 1405 Full Staffing, Grade Governance & Position Roster Migration
-- ============================================================================

-- 1. Extend departments with 1405 grade, seat count, category, bypass & sort order
ALTER TABLE public.departments
  ADD COLUMN IF NOT EXISTS grade TEXT,
  ADD COLUMN IF NOT EXISTS seat_count INTEGER DEFAULT 1,
  ADD COLUMN IF NOT EXISTS position_category TEXT DEFAULT 'administrative',
  ADD COLUMN IF NOT EXISTS direct_bypass BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS sort_order INTEGER DEFAULT 0;

-- Ensure unit_type constraint also accommodates boards/advisory/provincial units if inserted directly
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'departments_unit_type_check'
  ) THEN
    ALTER TABLE public.departments DROP CONSTRAINT departments_unit_type_check;
  END IF;
  ALTER TABLE public.departments
    ADD CONSTRAINT departments_unit_type_check
    CHECK (unit_type IN (
      'ministry',
      'deputy_ministry',
      'general_directorate',
      'directorate',
      'amrit',
      'management',
      'committee',
      'board',
      'provincial_directorate',
      'post'
    ));
END;
$$;

-- 2. Extend profiles with father_name, civil service grade, category & default avatar
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS father_name TEXT,
  ADD COLUMN IF NOT EXISTS bast_grade TEXT,
  ADD COLUMN IF NOT EXISTS bast_category TEXT,
  ADD COLUMN IF NOT EXISTS avatar_url TEXT DEFAULT '/Profile%20Logo.jpg';

ALTER TABLE public.profiles
  ALTER COLUMN avatar_url SET DEFAULT '/Profile%20Logo.jpg';

UPDATE public.profiles
SET avatar_url = '/Profile%20Logo.jpg'
WHERE avatar_url IS NULL OR btrim(avatar_url) = '';

-- Ensure both Root Super Admins hold super_admin role
UPDATE public.profiles
SET role = 'super_admin',
    updated_at = NOW()
WHERE lower(email) IN ('alkozai.ahsan@gmail.com', 'alkozai.ehsan@gmail.com');

-- Update signup trigger so both Root Super Admins receive super_admin role and default avatar
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, father_name, avatar_url, role)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'father_name',
    COALESCE(NULLIF(NEW.raw_user_meta_data->>'avatar_url', ''), '/Profile%20Logo.jpg'),
    CASE
      WHEN lower(NEW.email) IN ('alkozai.ahsan@gmail.com', 'alkozai.ehsan@gmail.com') THEN 'super_admin'
      ELSE 'user'
    END
  )
  ON CONFLICT (id) DO UPDATE
  SET email = EXCLUDED.email,
      full_name = COALESCE(EXCLUDED.full_name, public.profiles.full_name),
      father_name = COALESCE(EXCLUDED.father_name, public.profiles.father_name),
      avatar_url = COALESCE(NULLIF(public.profiles.avatar_url, ''), EXCLUDED.avatar_url),
      updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 3. Restrict departments structure mutations to Root Super Admins
DROP POLICY IF EXISTS "Super admins can manage ministry units" ON public.departments;
CREATE POLICY "Root super admins can manage ministry units"
  ON public.departments FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid()
        AND lower(email) IN ('alkozai.ahsan@gmail.com', 'alkozai.ehsan@gmail.com')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid()
        AND lower(email) IN ('alkozai.ahsan@gmail.com', 'alkozai.ehsan@gmail.com')
    )
  );

-- 4. Create org_position_roster table for seat-level incumbent tracking
CREATE TABLE IF NOT EXISTS public.org_position_roster (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  department_id UUID REFERENCES public.departments(id) ON DELETE CASCADE,
  unit_name TEXT NOT NULL,
  bast_grade TEXT,
  position_category TEXT DEFAULT 'administrative',
  seat_index INTEGER NOT NULL DEFAULT 1,
  incumbent_name TEXT,
  father_name TEXT,
  phone_number TEXT,
  email TEXT,
  profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  direct_bypass BOOLEAN DEFAULT FALSE,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS org_position_roster_dept_seat_idx
  ON public.org_position_roster(department_id, seat_index)
  WHERE department_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS org_position_roster_unit_name_idx
  ON public.org_position_roster(unit_name);

ALTER TABLE public.org_position_roster ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can read position roster" ON public.org_position_roster;
CREATE POLICY "Authenticated users can read position roster"
  ON public.org_position_roster FOR SELECT
  USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Root super admins can manage position roster" ON public.org_position_roster;
CREATE POLICY "Root super admins can manage position roster"
  ON public.org_position_roster FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid()
        AND lower(email) IN ('alkozai.ahsan@gmail.com', 'alkozai.ehsan@gmail.com')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid()
        AND lower(email) IN ('alkozai.ahsan@gmail.com', 'alkozai.ehsan@gmail.com')
    )
  );
