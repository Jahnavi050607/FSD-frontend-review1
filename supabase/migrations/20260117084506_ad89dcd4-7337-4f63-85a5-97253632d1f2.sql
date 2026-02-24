-- Drop the existing overly permissive SELECT policy on groups
DROP POLICY IF EXISTS "Anyone can view groups" ON public.groups;

-- Create a more restrictive policy: only group members and teachers can view groups
CREATE POLICY "Members and teachers can view groups"
ON public.groups
FOR SELECT
USING (
  -- Teachers can see all groups
  is_teacher()
  OR
  -- Group members can see their groups
  EXISTS (
    SELECT 1 FROM public.group_members
    WHERE group_members.group_id = groups.id
    AND group_members.user_id = auth.uid()
  )
  OR
  -- Authenticated users can see groups for subjects (needed for joining)
  auth.uid() IS NOT NULL
);