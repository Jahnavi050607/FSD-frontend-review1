import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { validateUrl, getSafeUrl } from '@/lib/validation';
import { 
  BookOpen, 
  ArrowLeft, 
  Upload,
  LogOut,
  User,
  Link,
  FileText,
  Send,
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
  description: string;
  file_url: string | null;
  link_url: string | null;
  created_at: string;
  grade: number | null;
  teacher_feedback: string | null;
}

export default function SubmitAssignment() {
  const { id: subjectId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, profile, loading, signOut } = useAuth();
  const { toast } = useToast();
  const [subject, setSubject] = useState<Subject | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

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

    // Fetch user's submissions
    const { data: submissionsData } = await supabase
      .from('submissions')
      .select('*')
      .eq('subject_id', subjectId)
      .eq('user_id', user.id)
      .eq('submission_type', 'individual')
      .order('created_at', { ascending: false });
    
    if (submissionsData) setSubmissions(submissionsData);
  };

  useEffect(() => {
    fetchData();
  }, [subjectId, user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !subjectId) return;

    if (!title.trim()) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Please enter a title for your submission.',
      });
      return;
    }

    // Validate URL before submission
    if (linkUrl.trim() && !validateUrl(linkUrl.trim())) {
      toast({
        variant: 'destructive',
        title: 'Invalid URL',
        description: 'Please enter a valid HTTP or HTTPS URL.',
      });
      return;
    }

    setIsSubmitting(true);

    const { error } = await supabase
      .from('submissions')
      .insert({
        subject_id: subjectId,
        user_id: user.id,
        title: title.trim(),
        description: description.trim() || null,
        link_url: linkUrl.trim() || null,
        submission_type: 'individual',
      });

    if (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to submit. Please try again.',
      });
    } else {
      toast({
        title: 'Submitted!',
        description: 'Your assignment has been submitted successfully.',
      });
      setTitle('');
      setDescription('');
      setLinkUrl('');
      fetchData();
    }

    setIsSubmitting(false);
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
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-green-600 flex items-center justify-center">
              <Upload className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-3xl font-display font-bold">Submit Assignment</h2>
              <p className="text-muted-foreground">{subject?.name}</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Submission Form */}
          <Card className="animate-fade-in">
            <CardHeader>
              <CardTitle className="font-display flex items-center gap-2">
                <Send className="w-5 h-5" />
                New Submission
              </CardTitle>
              <CardDescription>
                Submit your assignment with a link and description
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Title *</Label>
                  <Input
                    id="title"
                    placeholder="Assignment title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="link">Link (GitHub, Drive, etc.)</Label>
                  <div className="relative">
                    <Link className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="link"
                      placeholder="https://..."
                      value={linkUrl}
                      onChange={(e) => setLinkUrl(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    placeholder="Describe your submission, approach, and any notes for reviewers..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={5}
                  />
                </div>
                <Button type="submit" className="w-full gradient-primary gap-2" disabled={isSubmitting}>
                  <Send className="w-4 h-4" />
                  {isSubmitting ? 'Submitting...' : 'Submit Assignment'}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Previous Submissions */}
          <div className="animate-fade-in" style={{ animationDelay: '100ms' }}>
            <h3 className="text-xl font-display font-bold mb-4 flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Your Submissions
            </h3>
            
            {submissions.length > 0 ? (
              <div className="space-y-4">
                {submissions.map((submission) => (
                  <Card key={submission.id}>
                    <CardContent className="pt-4">
                      <div className="flex items-start gap-3">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                          submission.grade !== null ? 'bg-primary/20' : 'bg-accent/20'
                        }`}>
                          <CheckCircle className={`w-4 h-4 ${
                            submission.grade !== null ? 'text-primary' : 'text-accent'
                          }`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <h4 className="font-medium truncate">{submission.title}</h4>
                            {submission.grade !== null && (
                              <span className="text-sm font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded">
                                {submission.grade}/100
                              </span>
                            )}
                          </div>
                          {submission.description && (
                            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                              {submission.description}
                            </p>
                          )}
                          {submission.teacher_feedback && (
                            <div className="mt-2 p-2 bg-secondary/50 rounded-md">
                              <p className="text-xs font-medium text-muted-foreground mb-1">Teacher Feedback:</p>
                              <p className="text-sm">{submission.teacher_feedback}</p>
                            </div>
                          )}
                          {getSafeUrl(submission.link_url) && (
                            <a 
                              href={getSafeUrl(submission.link_url)!} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="text-sm text-primary hover:underline flex items-center gap-1 mt-2"
                            >
                              <Link className="w-3 h-3" />
                              View Link
                            </a>
                          )}
                          <p className="text-xs text-muted-foreground mt-2">
                            Submitted {new Date(submission.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="py-8 text-center text-muted-foreground">
                  <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No submissions yet</p>
                  <p className="text-sm">Submit your first assignment above</p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
