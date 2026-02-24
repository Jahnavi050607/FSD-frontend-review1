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
import { validateUrl, getSafeUrl } from '@/lib/validation';
import { 
  BookOpen, 
  ArrowLeft, 
  FolderGit2,
  LogOut,
  User,
  Link,
  FileText,
  Send,
  CheckCircle,
  Users,
  AlertCircle
} from 'lucide-react';

interface Subject {
  id: string;
  name: string;
  code: string;
}

interface Group {
  id: string;
  name: string;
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
  description: string;
  file_url: string | null;
  link_url: string | null;
  created_at: string;
  group_id: string;
  grade: number | null;
  teacher_feedback: string | null;
}

export default function GroupProject() {
  const { id: subjectId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, profile, loading, signOut } = useAuth();
  const { toast } = useToast();
  const [subject, setSubject] = useState<Subject | null>(null);
  const [userGroup, setUserGroup] = useState<Group | null>(null);
  const [groupMembers, setGroupMembers] = useState<GroupMember[]>([]);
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

    // Find user's group for this subject
    const { data: membershipData } = await supabase
      .from('group_members')
      .select(`
        group_id,
        groups!inner (
          id,
          name,
          subject_id
        )
      `)
      .eq('user_id', user.id);

    const userGroupData = membershipData?.find(
      (m: any) => m.groups.subject_id === subjectId
    );

    if (userGroupData) {
      setUserGroup(userGroupData.groups as any);

      // Fetch group members
      const { data: membersData } = await supabase
        .from('group_members')
        .select(`
          user_id,
          profiles:user_id (full_name)
        `)
        .eq('group_id', userGroupData.group_id);

      if (membersData) setGroupMembers(membersData as any);

      // Fetch group submissions
      const { data: submissionsData } = await supabase
        .from('submissions')
        .select('*')
        .eq('group_id', userGroupData.group_id)
        .eq('submission_type', 'group')
        .order('created_at', { ascending: false });
      
      if (submissionsData) setSubmissions(submissionsData);
    }
  };

  useEffect(() => {
    fetchData();
  }, [subjectId, user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !subjectId || !userGroup) return;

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
        group_id: userGroup.id,
        title: title.trim(),
        description: description.trim() || null,
        link_url: linkUrl.trim() || null,
        submission_type: 'group',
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
        description: 'Your group project has been submitted successfully.',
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
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
              <FolderGit2 className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-3xl font-display font-bold">Group Project</h2>
              <p className="text-muted-foreground">{subject?.name}</p>
            </div>
          </div>
        </div>

        {userGroup ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Team Members Card */}
            <Card className="animate-fade-in lg:col-span-1">
              <CardHeader>
                <CardTitle className="font-display flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  {userGroup.name}
                </CardTitle>
                <CardDescription>Team Members</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {groupMembers.map((member) => (
                    <div key={member.user_id} className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center">
                        <User className="w-4 h-4 text-muted-foreground" />
                      </div>
                      <span className="text-sm font-medium">
                        {member.profiles?.full_name}
                        {member.user_id === user?.id && (
                          <Badge variant="outline" className="ml-2 text-xs">You</Badge>
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Submission Form */}
            <Card className="animate-fade-in lg:col-span-2" style={{ animationDelay: '100ms' }}>
              <CardHeader>
                <CardTitle className="font-display flex items-center gap-2">
                  <Send className="w-5 h-5" />
                  Submit Group Project
                </CardTitle>
                <CardDescription>
                  Submit on behalf of your team
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="title">Project Title *</Label>
                    <Input
                      id="title"
                      placeholder="Project title"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="link">Project Link (GitHub, Drive, etc.)</Label>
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
                      placeholder="Describe your group project, contributions, and methodology..."
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      rows={5}
                    />
                  </div>
                  <Button type="submit" className="w-full gradient-primary gap-2" disabled={isSubmitting}>
                    <Send className="w-4 h-4" />
                    {isSubmitting ? 'Submitting...' : 'Submit Group Project'}
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Previous Submissions */}
            <div className="lg:col-span-3 animate-fade-in" style={{ animationDelay: '200ms' }}>
              <h3 className="text-xl font-display font-bold mb-4 flex items-center gap-2">
                <FileText className="w-5 h-5" />
                Group Submissions
              </h3>
              
              {submissions.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                                View Project
                              </a>
                            )}
                            <div className="flex items-center gap-2 mt-2">
                              <Badge variant="outline" className="text-xs">
                                <Users className="w-3 h-3 mr-1" />
                                {userGroup.name}
                              </Badge>
                              <span className="text-xs text-muted-foreground">
                                {new Date(submission.created_at).toLocaleDateString()}
                              </span>
                            </div>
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
                    <p>No group submissions yet</p>
                    <p className="text-sm">Submit your first group project above</p>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        ) : (
          <Card className="animate-fade-in">
            <CardContent className="py-12 text-center">
              <AlertCircle className="w-12 h-12 mx-auto mb-3 text-amber-500" />
              <h3 className="text-lg font-display font-bold mb-2">No Group Yet</h3>
              <p className="text-muted-foreground mb-4">
                You need to join a group before you can submit group projects.
              </p>
              <Button onClick={() => navigate(`/subject/${subjectId}/groups`)} className="gap-2">
                <Users className="w-4 h-4" />
                Join a Group
              </Button>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
