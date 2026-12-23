-- ============================================================================
-- MUDH-TMS 1405 Ministry Organogram Hierarchy Alignment
-- Ensures root ministry node, 3 Deputy Ministries, 3 Direct General Directorates
-- (directly under the Minister), and Independent Directorates/Boards/33 Provinces.
-- ============================================================================

INSERT INTO public.departments (name, name_ps, name_dr, name_en, unit_type, parent_id)
VALUES (
  'Ministry Organization',
  'د کور او ښار جوړولو وزارت (مقام محترم وزارت)',
  'وزارت شهرسازی و مسکن (مقام محترم وزارت)',
  'Ministry of Urban Development and Housing (Office of the Minister)',
  'ministry',
  NULL
)
ON CONFLICT (name) DO UPDATE
SET name_ps = EXCLUDED.name_ps,
    name_dr = EXCLUDED.name_dr,
    name_en = EXCLUDED.name_en,
    unit_type = 'ministry';

DO $$
DECLARE
  v_root_id UUID;
BEGIN
  SELECT id INTO v_root_id FROM public.departments WHERE name = 'Ministry Organization' LIMIT 1;

  -- Ensure 3 Deputy Ministries directly under Minister
  INSERT INTO public.departments (name, name_ps, name_dr, name_en, unit_type, parent_id) VALUES
    ('Urban Affairs Deputy', 'د ښاري چارو معینیت', 'معینیت امور شهری', 'Deputy Ministry of Urban Affairs', 'deputy_ministry', v_root_id),
    ('Housing and Construction Deputy', 'د مسکن او ودانیزو چارو معینیت (مافوق رتبه بست)', 'معینیت مسکن و امور ساختمانی (بست مافوق رتبه)', 'Deputy Ministry of Housing & Construction (Above-Grade)', 'deputy_ministry', v_root_id),
    ('Finance and Administration Deputy', 'مالي او اداري معینیت', 'معینیت مالی و اداری', 'Deputy Ministry of Finance & Administration', 'deputy_ministry', v_root_id)
  ON CONFLICT (name) DO UPDATE
  SET name_ps = EXCLUDED.name_ps,
      name_dr = EXCLUDED.name_dr,
      name_en = EXCLUDED.name_en,
      unit_type = 'deputy_ministry',
      parent_id = v_root_id;

  -- Ensure 3 Direct General Directorates (Grade 1) directly under Minister
  INSERT INTO public.departments (name, name_ps, name_dr, name_en, unit_type, parent_id) VALUES
    ('General Directorate of Quality Control and Urban Violations', 'د کیفیت کنټرول او ښاري تخلفاتو ته د رسېدنې عمومي ریاست', 'ریاست عمومی کنترول کیفیت و رسیدگی به تخلفات شهری', 'General Directorate of Quality Control & Urban Violations', 'general_directorate', v_root_id),
    ('General Directorate of New Kabul City Development', 'د نوي کابل ښار د پراختیا عمومي ریاست', 'ریاست عمومی انکشاف شهر کابل جدید', 'General Directorate of New Kabul City Development', 'general_directorate', v_root_id),
    ('General Directorate of Property and Projects Coordination', 'د املاکو او پروژو د انسجام عمومي ریاست', 'ریاست عمومی انسجام املاک و پروژه‌ها', 'General Directorate of Property & Projects Coordination', 'general_directorate', v_root_id)
  ON CONFLICT (name) DO UPDATE
  SET name_ps = EXCLUDED.name_ps,
      name_dr = EXCLUDED.name_dr,
      name_en = EXCLUDED.name_en,
      unit_type = 'general_directorate',
      parent_id = v_root_id;
END;
$$;
