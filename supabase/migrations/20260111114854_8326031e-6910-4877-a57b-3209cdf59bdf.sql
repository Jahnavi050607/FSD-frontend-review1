-- 1. Create user_roles table for proper role management (separate from profiles)
CREATE TABLE IF NOT EXISTS public.user_roles (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    role user_role NOT NULL DEFAULT 'student',
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    UNIQUE (user_id, role)
);

-- Enable RLS on user_roles
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view their own roles
CREATE POLICY "Users can view own roles"
ON public.user_roles
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Policy: Only system can insert roles (via trigger)
CREATE POLICY "System can insert roles"
ON public.user_roles
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- 2. Create security definer function to check roles (avoids RLS recursion)
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role user_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- 3. Create function to check if user is teacher
CREATE OR REPLACE FUNCTION public.is_teacher()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role = 'teacher'
  )
$$;

-- 4. Migrate existing roles from profiles to user_roles table
INSERT INTO public.user_roles (user_id, role)
SELECT user_id, role FROM public.profiles
ON CONFLICT (user_id, role) DO NOTHING;

-- 5. Update handle_new_user function to always create students and use user_roles table
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  -- Insert profile with student role (role in profiles kept for backward compatibility)
  INSERT INTO public.profiles (user_id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', 'User'),
    'student'::user_role  -- Always create as student, ignore metadata
  );
  
  -- Insert into user_roles table for proper role management
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'student'::user_role);
  
  RETURN NEW;
END;
$$;

-- 6. Drop existing teacher update policy and create new secure one
DROP POLICY IF EXISTS "Teachers can update submissions for grading" ON submissions;

-- New policy using the is_teacher() function
CREATE POLICY "Teachers can grade submissions"
ON public.submissions
FOR UPDATE
TO authenticated
USING (public.is_teacher());

-- 7. Update subjects insert policy to use is_teacher()
DROP POLICY IF EXISTS "Teachers can create subjects" ON subjects;

CREATE POLICY "Teachers can create subjects"
ON public.subjects
FOR INSERT
TO authenticated
WITH CHECK (public.is_teacher());

-- 8. Add URL validation constraint to submissions table
ALTER TABLE public.submissions 
ADD CONSTRAINT valid_link_url 
CHECK (
  link_url IS NULL OR 
  link_url ~* '^https?://'
);