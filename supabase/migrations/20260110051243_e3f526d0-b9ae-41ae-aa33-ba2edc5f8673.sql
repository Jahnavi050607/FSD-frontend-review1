-- Add grade and teacher_feedback columns to submissions table
ALTER TABLE public.submissions 
ADD COLUMN grade integer,
ADD COLUMN teacher_feedback text;

-- Allow teachers to insert subjects
CREATE POLICY "Teachers can create subjects" 
ON public.subjects 
FOR INSERT 
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE profiles.user_id = auth.uid() 
    AND profiles.role = 'teacher'
  )
);

-- Allow teachers to update submissions (for grading)
CREATE POLICY "Teachers can update submissions for grading" 
ON public.submissions 
FOR UPDATE 
USING (
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE profiles.user_id = auth.uid() 
    AND profiles.role = 'teacher'
  )
);