-- Step 1: Trigger for syncing auth.users to public.users
-- This assumes public.users is already created by Drizzle.
-- If not, Drizzle should be run first.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.users (id, email, role, created_at, updated_at)
  VALUES (new.id, new.email, 'user', now(), now())
  ON CONFLICT (id) DO NOTHING;
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop the trigger if it already exists to allow re-running
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- Step 2: Ensure RLS is enabled and set up policies
-- Enable RLS
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- Allow users to read their own data
CREATE POLICY "Users can view own profile" 
ON public.users 
FOR SELECT 
USING (auth.uid()::text = id);

-- Allow admins to read all data
CREATE POLICY "Admins can view all profiles" 
ON public.users 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.users WHERE id = auth.uid()::text AND role = 'admin'
  )
);

-- Allow admins to update user roles
CREATE POLICY "Admins can update user profiles"
ON public.users
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.users WHERE id = auth.uid()::text AND role = 'admin'
  )
);

-- Note: The schema.ts already defined some permissive policies for users_manage_own
-- But since auth.uid() is typical for Supabase, we add these or ensure Drizzle policies handle them.
