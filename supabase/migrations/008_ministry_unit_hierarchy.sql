ALTER TABLE public.departments
  ADD COLUMN IF NOT EXISTS parent_id UUID REFERENCES public.departments(id) ON DELETE RESTRICT,
  ADD COLUMN IF NOT EXISTS name_en TEXT,
  ADD COLUMN IF NOT EXISTS unit_type TEXT NOT NULL DEFAULT 'directorate';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'departments_unit_type_check'
  ) THEN
    ALTER TABLE public.departments
      ADD CONSTRAINT departments_unit_type_check
      CHECK (unit_type IN ('ministry', 'deputy_ministry', 'general_directorate', 'directorate', 'amrit', 'management', 'committee'));
  END IF;
END;
$$;

CREATE INDEX IF NOT EXISTS departments_parent_id_idx ON public.departments(parent_id);

INSERT INTO public.departments (name, name_ps, name_dr, unit_type)
VALUES ('Ministry Organization', 'وزارت (تنه)', 'وزارت (تنه)', 'ministry')
ON CONFLICT (name) DO UPDATE
SET name_ps = EXCLUDED.name_ps,
    name_dr = EXCLUDED.name_dr,
    unit_type = EXCLUDED.unit_type;

UPDATE public.departments
SET parent_id = (
  SELECT id FROM public.departments WHERE name = 'Ministry Organization'
)
WHERE name <> 'Ministry Organization'
  AND parent_id IS NULL;

DROP POLICY IF EXISTS "Super admins can manage ministry units" ON public.departments;
CREATE POLICY "Super admins can manage ministry units"
  ON public.departments FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role::text = 'super_admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role::text = 'super_admin'
    )
  );
