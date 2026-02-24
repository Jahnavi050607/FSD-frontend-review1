import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { 
  BookOpen, 
  ArrowLeft, 
  MessageSquare,
  LogOut,
  User,
  Link,
  Star,
  Send,
  ExternalLink
} from 'lucide-react';

interface Subject {
  id: string;
  name: string;
  code: string;
}

interface Submission {
  id: string;
  title: string;
  description: string;
  file_url: string | null;
  link_url: string | null;
  created_at: string;
  user_id: string;
  profiles: {
    full_name: string;
  };
}

interface Review {
  id: string;
  submission_id: string;
  feedback: string;
  rating: number;
  reviewer_id: string;
}

export default function ReviewOthers() {
  const { id: subjectId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, profile, loading, signOut } = useAuth();
  const { toast } = useToast();
  const [subject, setSubject] = useState<Subject | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [userReviews, setUserReviews] = useState<Record<string, Review>>({});
  const [feedbackText, setFeedbackText] = useState<Record<string, string>>({});
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [isSubmitting, setIsSubmitting] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  const fetchData = async () => {
    if (!subjectId || !user) return;

    // Fetch subject
    const { data: subjectData } = await supabase
      .from('subjects')
      .select('id, name, code')
      .eq('id', subjectId)
      .single();
    
    if (subjectData) setSubject(subjectData);

    // Fetch all submissions except user's own
    const { data: submissionsData } = await supabase
      .from('submissions')
      .select(`
        *,
        profiles:user_id (full_name)
      `)
      .eq('subject_id', subjectId)
      .eq('submission_type', 'individual')
      .neq('user_id', user.id)
      .order('created_at', { ascending: false });
    
    if (submissionsData) setSubmissions(submissionsData as any);

    // Fetch user's reviews
    const { data: reviewsData } = await supabase
      .from('reviews')
      .select('*')
      .eq('reviewer_id', user.id);
    
    if (reviewsData) {
      const reviewMap: Record<string, Review> = {};
      reviewsData.forEach((review) => {
        reviewMap[review.submission_id] = review;
      });
      setUserReviews(reviewMap);
    }
  };

  useEffect(() => {
    fetchData();
  }, [subjectId, user]);

  const handleSubmitReview = async (submissionId: string) => {
    if (!user) return;

    const feedback = feedbackText[submissionId]?.trim();
    const rating = ratings[submissionId];

    if (!feedback) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Please enter your feedback.',
      });
      return;
    }

    setIsSubmitting(submissionId);

    const existingReview = userReviews[submissionId];

    if (existingReview) {
      // Update existing review
      const { error } = await supabase
        .from('reviews')
        .update({
          feedback,
          rating: rating || null,
        })
        .eq('id', existingReview.id);

      if (error) {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Failed to update review. Please try again.',
        });
      } else {
        toast({
          title: 'Updated!',
          description: 'Your review has been updated.',
        });
        fetchData();
      }
    } else {
      // Create new review
      const { error } = await supabase
        .from('reviews')
        .insert({
          submission_id: submissionId,
          reviewer_id: user.id,
          feedback,
          rating: rating || null,
        });

      if (error) {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Failed to submit review. Please try again.',
        });
      } else {
        toast({
          title: 'Submitted!',
          description: 'Your review has been submitted.',
        });
        setFeedbackText((prev) => ({ ...prev, [submissionId]: '' }));
        setRatings((prev) => ({ ...prev, [submissionId]: 0 }));
        fetchData();
      }
    }

    setIsSubmitting(null);
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/auth');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card shadow-soft">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="font-display font-bold text-lg">PeerReview</h1>
              <p className="text-xs text-muted-foreground capitalize">{profile?.role} Portal</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-sm">
              <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center">
                <User className="w-4 h-4 text-muted-foreground" />
              </div>
              <span className="hidden sm:inline font-medium">{profile?.full_name}</span>
            </div>
            <Button variant="ghost" size="sm" onClick={handleLogout} className="gap-2">
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <Button
          variant="ghost"
          onClick={() => navigate(`/subject/${subjectId}`)}
          className="gap-2 mb-6 hover:bg-secondary"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to {subject?.name}
        </Button>

        <div className="mb-8 animate-fade-in">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center">
              <MessageSquare className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-3xl font-display font-bold">Review Others</h2>
              <p className="text-muted-foreground">{subject?.name}</p>
            </div>
          </div>
        </div>

        {/* Submissions List */}
        {submissions.length > 0 ? (
          <div className="space-y-6">
            {submissions.map((submission, index) => {
              const existingReview = userReviews[submission.id];
              const currentFeedback = feedbackText[submission.id] ?? existingReview?.feedback ?? '';
              const currentRating = ratings[submission.id] ?? existingReview?.rating ?? 0;
              
              return (
                <Card 
                  key={submission.id} 
                  className="animate-fade-in"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <CardHeader>
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <CardTitle className="font-display text-lg">
                          {submission.title}
                        </CardTitle>
                        <CardDescription className="flex items-center gap-2 mt-1">
                          <User className="w-3 h-3" />
                          {submission.profiles?.full_name}
                          <span className="text-xs">•</span>
                          {new Date(submission.created_at).toLocaleDateString()}
                        </CardDescription>
                      </div>
                      {existingReview && (
                        <Badge variant="secondary" className="flex items-center gap-1">
                          <MessageSquare className="w-3 h-3" />
                          Reviewed
                        </Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {submission.description && (
                      <p className="text-muted-foreground">{submission.description}</p>
                    )}
                    
                    {submission.link_url && (
                      <a 
                        href={submission.link_url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-primary hover:underline"
                      >
                        <ExternalLink className="w-4 h-4" />
                        View Submission
                      </a>
                    )}

                    <div className="border-t border-border pt-4">
                      <p className="font-medium mb-3">
                        {existingReview ? 'Update your feedback:' : 'Leave feedback:'}
                      </p>
                      
                      <div className="flex items-center gap-1 mb-3">
                        <span className="text-sm text-muted-foreground mr-2">Rating:</span>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setRatings((prev) => ({ ...prev, [submission.id]: star }))}
                            className="p-1 hover:scale-110 transition-transform"
                          >
                            <Star 
                              className={`w-5 h-5 ${
                                star <= currentRating 
                                  ? 'text-amber-500 fill-amber-500' 
                                  : 'text-muted-foreground'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                      
                      <Textarea
                        placeholder="Write constructive feedback for this submission..."
                        value={currentFeedback}
                        onChange={(e) => setFeedbackText((prev) => ({ ...prev, [submission.id]: e.target.value }))}
                        rows={3}
                        className="mb-3"
                      />
                      
                      <Button
                        onClick={() => handleSubmitReview(submission.id)}
                        disabled={isSubmitting === submission.id}
                        className="gap-2"
                      >
                        <Send className="w-4 h-4" />
                        {isSubmitting === submission.id 
                          ? 'Submitting...' 
                          : existingReview 
                            ? 'Update Review' 
                            : 'Submit Review'}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              <MessageSquare className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p className="text-lg">No submissions to review yet</p>
              <p className="text-sm">Check back later when other students submit their work</p>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
