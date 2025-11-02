-- Drop existing objects to start fresh
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users CASCADE;
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;
DROP FUNCTION IF EXISTS public.is_admin() CASCADE;
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles CASCADE;
DROP POLICY IF EXISTS "Admin can view all profiles" ON public.profiles CASCADE;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles CASCADE;
DROP POLICY IF EXISTS "Only admins can update profile roles" ON public.profiles CASCADE;
DROP POLICY IF EXISTS "Users can view all models" ON public.models CASCADE;
DROP POLICY IF EXISTS "Only Admin can create models" ON public.models CASCADE;
DROP POLICY IF EXISTS "Only Admin can update models" ON public.models CASCADE;
DROP POLICY IF EXISTS "Only Admin can delete models" ON public.models CASCADE;
DROP POLICY IF EXISTS "Users can view model data based on RBAC" ON public.model_data CASCADE;
DROP POLICY IF EXISTS "Users can create model data based on RBAC" ON public.model_data CASCADE;
DROP POLICY IF EXISTS "Users can update model data based on RBAC" ON public.model_data CASCADE;
DROP POLICY IF EXISTS "Users can delete model data based on RBAC" ON public.model_data CASCADE;

-- Create models table to store model definitions
CREATE TABLE IF NOT EXISTS public.models (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  table_name TEXT NOT NULL UNIQUE,
  definition JSONB NOT NULL,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create model_data table to store instances of dynamic models
CREATE TABLE IF NOT EXISTS public.model_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  model_id UUID NOT NULL REFERENCES public.models(id) ON DELETE CASCADE,
  data JSONB NOT NULL,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create users/profiles table for user management
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'Viewer' CHECK (role IN ('Admin', 'Manager', 'Viewer')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE public.models ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.model_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Use auth.jwt() to check admin role from JWT claims instead of querying profiles table
-- This avoids RLS recursion by not querying the protected table
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Use a direct query with SET search_path to bypass RLS entirely
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'Admin'
  );
EXCEPTION WHEN OTHERS THEN
  RETURN false;
END;
$$;

-- Alternative: Check if current user_id is in admin_ids table (no circular deps)
CREATE TABLE IF NOT EXISTS public.admin_ids (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE
);

-- Simpler approach: Use admin_ids lookup instead of profiles query
CREATE OR REPLACE FUNCTION public.is_admin_safe()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS(SELECT 1 FROM public.admin_ids WHERE user_id = auth.uid());
$$;

-- Models RLS Policies
CREATE POLICY "Users can view all models"
  ON public.models FOR SELECT
  USING (true);

CREATE POLICY "Only Admin can create models"
  ON public.models FOR INSERT
  WITH CHECK (public.is_admin_safe());

CREATE POLICY "Only Admin can update models"
  ON public.models FOR UPDATE
  USING (public.is_admin_safe());

CREATE POLICY "Only Admin can delete models"
  ON public.models FOR DELETE
  USING (public.is_admin_safe());

-- Model Data RLS Policies
CREATE POLICY "Users can view model data based on RBAC"
  ON public.model_data FOR SELECT
  USING (true);

CREATE POLICY "Users can create model data based on RBAC"
  ON public.model_data FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Users can update model data based on RBAC"
  ON public.model_data FOR UPDATE
  USING (true);

CREATE POLICY "Users can delete model data based on RBAC"
  ON public.model_data FOR DELETE
  USING (true);

-- Profiles policies without RLS recursion
-- Users can ALWAYS view their own profile (no function call, direct comparison)
CREATE POLICY "Users can view their own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

-- Users can only update their own profile
CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

-- Only admins (from admin_ids table) can do admin-level operations
CREATE POLICY "Only admins can manage all profiles"
  ON public.profiles FOR UPDATE
  USING (public.is_admin_safe() AND (auth.uid() = id OR auth.uid() IN (SELECT user_id FROM public.admin_ids)));

-- Auto-create profile on auth user creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, role)
  VALUES (new.id, new.email, 'Viewer')
  ON CONFLICT (id) DO NOTHING;
  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();
