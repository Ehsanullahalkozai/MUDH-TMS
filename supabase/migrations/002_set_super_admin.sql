-- Set alkozai.ahsan@gmail.com as Super Admin
-- Run this AFTER the user has signed up once (so their profile exists in auth.users)

-- Option 1: If user already exists in auth.users, update their profile
UPDATE profiles
SET role = 'super_admin',
    updated_at = NOW()
WHERE email = 'alkozai.ahsan@gmail.com';

-- Option 2: If user doesn't exist yet, this will be handled by the trigger below
-- Create a trigger to automatically set super_admin for this email on signup

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'full_name',
    CASE
      WHEN NEW.email = 'alkozai.ahsan@gmail.com' THEN 'super_admin'
      ELSE 'user'
    END
  );
  RETURN NEW;
END;
$$;

-- Drop existing trigger if exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Create trigger for new user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Verify the super admin
SELECT id, email, full_name, role, created_at
FROM profiles
WHERE email = 'alkozai.ahsan@gmail.com';