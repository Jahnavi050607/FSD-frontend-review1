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
  FolderGit2,
  LogOut,
  User,
  ExternalLink,
  Send,
  Star,
  Users
} from 'lucide-react';

interface Subject {
  id: string;
  name: string;
  code: string;
}

interface GroupMember {
  user_id: string;
  profiles: {
    full_name: string;
  };
}

interface Submission {
  id: string;
  title: string;
  description: string | null;
  file_url: string | null;
  link_url: string | null;
  created_at: string;
  user_id: string;
  group_id: string;
  grade: number | null;
  teacher_feedback: string | null;
  groups: {
    id: string;
    name: string;
  };
}

export default function ReviewGroupProjects() {
  const { id: subjectId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, profile, userRole, loading, signOut } = useAuth();
  const { toast } = useToast();
  const [subject, setSubject] = useState<Subject | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [groupMembers, setGroupMembers] = useState<Record<string, GroupMember[]>>({});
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

    const { data: submissionsData, error: submissionsError } = await supabase
      .from('submissions')
      .select(`
        *,
        groups:group_id (id, name)
      `)
      .eq('subject_id', subjectId)
      .eq('submission_type', 'group')
      .not('group_id', 'is', null)
      .order('created_at', { ascending: false });

    if (submissionsError) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to load group submissions. Please try again.',
      });
      setSubmissions([]);
      setGroupMembers({});
      return;
    }

    if (!submissionsData) {
      setSubmissions([]);
      setGroupMembers({});
      return;
    }

    setSubmissions(submissionsData as any);

    // Fetch group members for each group (no direct join to profiles; there is no FK)
    const groupIds = [...new Set(submissionsData.map((s: any) => s.group_id).filter(Boolean))];

    if (groupIds.length > 0) {
      const { data: membersData, error: membersError } = await supabase
        .from('group_members')
        .select('group_id, user_id')
        .in('group_id', groupIds);

      if (membersError) {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Failed to load group members. Please try again.',
        });
      } else if (membersData) {
        const memberUserIds = Array.from(new Set(membersData.map((m) => m.user_id).filter(Boolean)));

        let profilesByUserId: Record<string, { full_name: string }> = {};

        if (memberUserIds.length > 0) {
          const { data: profilesData } = await supabase
            .from('profiles')
            .select('user_id, full_name')
            .in('user_id', memberUserIds);

          if (profilesData) {
            profilesByUserId = Object.fromEntries(
              profilesData.map((p) => [p.user_id, { full_name: p.full_name }])
            );
          }
        }

        const membersByGroup: Record<string, GroupMember[]> = {};

        membersData.forEach((member: any) => {
          if (!membersByGroup[member.group_id]) membersByGroup[member.group_id] = [];
          membersByGroup[member.group_id].push({
            user_id: member.user_id,
            profiles: profilesByUserId[member.user_id] ?? { full_name: 'Unknown' },
          });
        });

        setGroupMembers(membersByGroup);
      }
    } else {
      setGroupMembers({});
    }

    const gradeMap: Record<string, string> = {};
    const feedbackMap: Record<string, string> = {};

    submissionsData.forEach((sub: any) => {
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
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
              <FolderGit2 className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-3xl font-display font-bold">Group Project Submissions</h2>
              <p className="text-muted-foreground">{subject?.name}</p>
            </div>
          </div>
        </div>

        {/* Submissions List */}
        {submissions.length > 0 ? (
          <div className="space-y-6">
            {submissions.map((submission, index) => {
              const members = groupMembers[submission.group_id] || [];
              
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
                          <Users className="w-3 h-3" />
                          {submission.groups?.name}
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
                    {/* Team Members */}
                    <div className="bg-secondary/50 rounded-lg p-4">
                      <p className="text-sm font-medium mb-2">Team Members:</p>
                      <div className="flex flex-wrap gap-2">
                        {members.map((member) => (
                          <Badge key={member.user_id} variant="outline" className="flex items-center gap-1">
                            <User className="w-3 h-3" />
                            {member.profiles?.full_name}
                          </Badge>
                        ))}
                      </div>
                    </div>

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
                            placeholder="Provide feedback for the group..."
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
              );
            })}
          </div>
        ) : (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              <FolderGit2 className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p className="text-lg">No group submissions yet</p>
              <p className="text-sm">Students haven't submitted any group projects</p>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}