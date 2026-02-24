-- Drop overly permissive policy
DROP POLICY IF EXISTS "Anyone can view reviews" ON public.reviews;

-- Reviewers can see their own reviews
CREATE POLICY "Reviewers can view own reviews"
ON public.reviews FOR SELECT
TO authenticated
USING (auth.uid() = reviewer_id);

-- Submission owners can see reviews of their work
CREATE POLICY "Users can view reviews of their submissions"
ON public.reviews FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM submissions
    WHERE submissions.id = reviews.submission_id
    AND submissions.user_id = auth.uid()
  )
);

-- Teachers can view all reviews for moderation
CREATE POLICY "Teachers can view all reviews"
ON public.reviews FOR SELECT
TO authenticated
USING (public.is_teacher());