import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { getSafeUrl } from '@/lib/validation';
import { 
  BookOpen, 
  ArrowLeft, 
  ClipboardList,
  LogOut,
  User,
  ExternalLink,
  Send,
  Star,
  CheckCircle
} from 'lucide-react';

interface Subject {
  id: string;
  name: string;
  code: string;
}

interface Submission {
  id: string;
  title: string;
  description: string | null;
  file_url: string | null;
  link_url: string | null;
  created_at: string;
  user_id: string;
  grade: number | null;
  teacher_feedback: string | null;
  profiles: {
    full_name: string;
    email: string;
  };
}

export default function ReviewIndividual() {
  const { id: subjectId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, profile, userRole, loading, signOut } = useAuth();
  const { toast } = useToast();
  const [subject, setSubject] = useState<Subject | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [grades, setGrades] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
    if (!loading && userRole !== 'teacher') {
      navigate('/dashboard');
    }
  }, [user, loading, navigate, userRole]);

  const fetchData = async () => {
    if (!subjectId || !user) return;

    const { data: subjectData, error: subjectError } = await supabase
      .from('subjects')
      .select('id, name, code')
      .eq('id', subjectId)
      .single();

    if (subjectError) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to load subject. Please try again.',
      });
      return;
    }

    if (subjectData) setSubject(subjectData);

    // NOTE: We intentionally do NOT join profiles here because there is no FK between
    // submissions.user_id and profiles.user_id in the database schema.
    const { data: submissionsData, error: submissionsError } = await supabase
      .from('submissions')
      .select('*')
      .eq('subject_id', subjectId)
      .eq('submission_type', 'individual')
      .order('created_at', { ascending: false });

    if (submissionsError) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to load submissions. Please try again.',
      });
      setSubmissions([]);
      return;
    }

    const uniqueUserIds = Array.from(
      new Set((submissionsData ?? []).map((s) => s.user_id).filter(Boolean))
    );

    let profilesByUserId: Record<string, { full_name: string; email: string }> = {};

    if (uniqueUserIds.length > 0) {
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('user_id, full_name, email')
        .in('user_id', uniqueUserIds);

      if (!profilesError && profilesData) {
        profilesByUserId = Object.fromEntries(
          profilesData.map((p) => [p.user_id, { full_name: p.full_name, email: p.email }])
        );
      }
    }

    const normalizedSubmissions = (submissionsData ?? []).map((sub) => ({
      ...sub,
      profiles: profilesByUserId[sub.user_id] ?? { full_name: 'Unknown', email: '' },
    }));

    setSubmissions(normalizedSubmissions as any);

    const gradeMap: Record<string, string> = {};
    const feedbackMap: Record<string, string> = {};

    normalizedSubmissions.forEach((sub: any) => {
      if (sub.grade !== null && sub.grade !== undefined) gradeMap[sub.id] = sub.grade.toString();
      if (sub.teacher_feedback) feedbackMap[sub.id] = sub.teacher_feedback;
    });

    setGrades(gradeMap);
    setFeedback(feedbackMap);
  };

  useEffect(() => {
    fetchData();
  }, [subjectId, user]);

  const handleGradeSubmission = async (submissionId: string) => {
    const gradeValue = grades[submissionId];
    const feedbackValue = feedback[submissionId];

    if (!gradeValue || isNaN(parseInt(gradeValue))) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Please enter a valid grade.',
      });
      return;
    }

    const grade = parseInt(gradeValue);
    if (grade < 0 || grade > 100) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Grade must be between 0 and 100.',
      });
      return;
    }

    setIsSubmitting(submissionId);

    const { error } = await supabase
      .from('submissions')
      .update({
        grade,
        teacher_feedback: feedbackValue || null,
      })
      .eq('id', submissionId);

    if (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to save grade. Please try again.',
      });
    } else {
      toast({
        title: 'Saved!',
        description: 'Grade and feedback have been saved.',
      });
      fetchData();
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
          onClick={() => navigate(`/teacher/subject/${subjectId}`)}
          className="gap-2 mb-6 hover:bg-secondary"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to {subject?.name}
        </Button>

        <div className="mb-8 animate-fade-in">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-green-600 flex items-center justify-center">
              <ClipboardList className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-3xl font-display font-bold">Individual Submissions</h2>
              <p className="text-muted-foreground">{subject?.name}</p>
            </div>
          </div>
        </div>

        {/* Submissions List */}
        {submissions.length > 0 ? (
          <div className="space-y-6">
            {submissions.map((submission, index) => (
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
                        {submission.profiles?.full_name} ({submission.profiles?.email})
                        <span className="text-xs">•</span>
                        {new Date(submission.created_at).toLocaleDateString()}
                      </CardDescription>
                    </div>
                    {submission.grade !== null && (
                      <Badge className="gradient-primary flex items-center gap-1">
                        <Star className="w-3 h-3" />
                        {submission.grade}/100
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {submission.description && (
                    <p className="text-muted-foreground">{submission.description}</p>
                  )}
                  
                  {getSafeUrl(submission.link_url) && (
                    <a 
                      href={getSafeUrl(submission.link_url)!} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-primary hover:underline"
                    >
                      <ExternalLink className="w-4 h-4" />
                      View Submission
                    </a>
                  )}

                  <div className="border-t border-border pt-4">
                    <p className="font-medium mb-3">Grade & Feedback:</p>
                    
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor={`grade-${submission.id}`}>Grade (0-100)</Label>
                        <Input
                          id={`grade-${submission.id}`}
                          type="number"
                          min="0"
                          max="100"
                          placeholder="Grade"
                          value={grades[submission.id] || ''}
                          onChange={(e) => setGrades((prev) => ({ ...prev, [submission.id]: e.target.value }))}
                        />
                      </div>
                      <div className="md:col-span-3 space-y-2">
                        <Label htmlFor={`feedback-${submission.id}`}>Feedback</Label>
                        <Textarea
                          id={`feedback-${submission.id}`}
                          placeholder="Provide feedback for the student..."
                          value={feedback[submission.id] || ''}
                          onChange={(e) => setFeedback((prev) => ({ ...prev, [submission.id]: e.target.value }))}
                          rows={2}
                        />
                      </div>
                    </div>
                    
                    <Button
                      onClick={() => handleGradeSubmission(submission.id)}
                      disabled={isSubmitting === submission.id}
                      className="gap-2 mt-4"
                    >
                      <Send className="w-4 h-4" />
                      {isSubmitting === submission.id ? 'Saving...' : submission.grade !== null ? 'Update Grade' : 'Save Grade'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              <ClipboardList className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p className="text-lg">No submissions yet</p>
              <p className="text-sm">Students haven't submitted any individual projects</p>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}