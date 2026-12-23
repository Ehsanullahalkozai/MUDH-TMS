-- ============================================================================
-- MUDH-TMS 1405 Ministry Organogram Hierarchy Alignment
-- 1. Ensures Ministry Root, 3 Deputy Ministries, and 3 Direct General Directorates
-- 2. Moves all 7 independent directorates directly under Minister Office (v_root_id)
-- 3. Ensures Housing & Construction Deputy has ONLY its 2 official branches + 4 sub-directorates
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
  v_housing_deputy_id UUID;
  v_design_gd_id UUID;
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

  -- Move all 7 Independent Directorates directly under Minister Office (v_root_id)
  UPDATE public.departments
  SET parent_id = v_root_id
  WHERE name IN (
    'Office of the Minister',
    'Internal Audit',
    'Policy and Planning',
    'Coordination and Provincial Relations',
    'Legal Affairs',
    'Institute of Urban Development and Housing',
    'Permanent Housing for Migrants',
    'Technical Archive Authority',
    'Map Visa Board',
    'Technical Advisory'
  )
  OR name_dr IN (
    'ریاست امور حقوقی',
    'ریاست انستیتوت شهرسازی و مسکن',
    'ریاست پالیسی و پلان',
    'ریاست تفتیش داخلی',
    'ریاست دارالانشاء اسکان دایمی امور مهاجرین',
    'ریاست دفتر',
    'ریاست هماهنگی و ارتباط با ولایات',
    'ریاست هماهنگی و ارتباط با ولایات (۳۳ ولایت)'
  );

  SELECT id INTO v_housing_deputy_id FROM public.departments WHERE name = 'Housing and Construction Deputy' LIMIT 1;

  -- Ensure ONLY the 2 direct branches under Housing & Construction Deputy
  INSERT INTO public.departments (name, name_ps, name_dr, name_en, unit_type, parent_id) VALUES
    ('General Building Design', 'د ودانیو او ودانیزو تاسیساتو د طرحې او ډیزاین عمومي ریاست (لومړی بست)', 'ریاست عمومی طرح، دیزاین ساختمان و تاسیسات ساختمانی (بست اول)', 'General Directorate of Building & Structural Facilities Design (Grade 1)', 'general_directorate', v_housing_deputy_id),
    ('Investment Affairs Directorate', 'د پانګونې چارو د تنظیم ریاست (بست ۲)', 'ریاست تنظیم امور سرمایه‌گذاری (بست ۲)', 'Investment Affairs Regulation Directorate (Grade 2)', 'directorate', v_housing_deputy_id)
  ON CONFLICT (name) DO UPDATE
  SET name_ps = EXCLUDED.name_ps,
      name_dr = EXCLUDED.name_dr,
      name_en = EXCLUDED.name_en,
      unit_type = EXCLUDED.unit_type,
      parent_id = v_housing_deputy_id;

  SELECT id INTO v_design_gd_id FROM public.departments WHERE name = 'General Building Design' LIMIT 1;

  INSERT INTO public.departments (name, name_ps, name_dr, name_en, unit_type, parent_id) VALUES
    ('Architecture and Landscape Design', 'د مهندسۍ او لندسکیپ د طرحې ریاست (بست ۲)', 'ریاست طرح مهندسی و لندسکیپ (بست ۲)', 'Architecture & Landscape Design Directorate (Grade 2)', 'directorate', v_design_gd_id),
    ('Structural and Facilities Design', 'د ودانیو او ودانیزو تاسیساتو د ډیزاین ریاست (بست ۲)', 'ریاست دیزاین ساختمان و تاسیسات ساختمانی (بست ۲)', 'Building & Structural Facilities Design Directorate (Grade 2)', 'directorate', v_design_gd_id),
    ('Technical Infrastructure Design', 'د تخنیکي زیربناوو د ډیزاین ریاست (بست ۲)', 'ریاست دیزاین زیربناهای تخنیکی (بست ۲)', 'Technical Infrastructure Design Directorate (Grade 2)', 'directorate', v_design_gd_id),
    ('Estimation and Evaluation', 'د سنجش او برآورد ریاست (بست ۲)', 'ریاست سنجش و برآورد (بست ۲)', 'Estimation & Surveying Directorate (Grade 2)', 'directorate', v_design_gd_id)
  ON CONFLICT (name) DO UPDATE
  SET name_ps = EXCLUDED.name_ps,
      name_dr = EXCLUDED.name_dr,
      name_en = EXCLUDED.name_en,
      unit_type = 'directorate',
      parent_id = v_design_gd_id;
END;
$$;
