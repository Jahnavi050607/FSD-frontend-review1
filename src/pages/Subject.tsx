import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  BookOpen, 
  ArrowLeft, 
  Users, 
  Upload, 
  MessageSquare, 
  FolderGit2,
  LogOut,
  User
} from 'lucide-react';

interface Subject {
  id: string;
  name: string;
  code: string;
  description: string;
}

const options = [
  { 
    id: 'groups', 
    title: 'Join Groups', 
    description: 'Join a study group and collaborate with classmates',
    icon: Users,
    color: 'from-blue-500 to-cyan-600'
  },
  { 
    id: 'submit', 
    title: 'Submit Assignment', 
    description: 'Upload your project files or share links',
    icon: Upload,
    color: 'from-emerald-500 to-green-600'
  },
  { 
    id: 'review', 
    title: 'Review Others', 
    description: 'View peer submissions and provide feedback',
    icon: MessageSquare,
    color: 'from-orange-500 to-amber-600'
  },
  { 
    id: 'project', 
    title: 'Group Project', 
    description: 'Submit your team project with all members',
    icon: FolderGit2,
    color: 'from-violet-500 to-purple-600'
  },
];

export default function Subject() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, profile, loading, signOut } = useAuth();
  const [subject, setSubject] = useState<Subject | null>(null);

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    const fetchSubject = async () => {
      if (!id) return;
      
      const { data, error } = await supabase
        .from('subjects')
        .select('*')
        .eq('id', id)
        .single();
      
      if (!error && data) {
        setSubject(data);
      }
    };

    fetchSubject();
  }, [id]);

  const handleLogout = async () => {
    await signOut();
    navigate('/auth');
  };

  if (loading || !subject) {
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
          onClick={() => navigate('/dashboard')}
          className="gap-2 mb-6 hover:bg-secondary"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Subjects
        </Button>

        <div className="mb-8 animate-fade-in">
          <p className="text-sm text-muted-foreground uppercase tracking-wide mb-1">{subject.code}</p>
          <h2 className="text-3xl font-display font-bold mb-2">{subject.name}</h2>
          <p className="text-muted-foreground max-w-2xl">{subject.description}</p>
        </div>

        {/* Options Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {options.map((option, index) => (
            <Card 
              key={option.id}
              className="group cursor-pointer hover:shadow-medium transition-all duration-300 hover:-translate-y-1 overflow-hidden animate-fade-in"
              style={{ animationDelay: `${index * 100}ms` }}
              onClick={() => navigate(`/subject/${id}/${option.id}`)}
            >
              <CardHeader>
                <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${option.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}>
                  <option.icon className="w-7 h-7 text-white" />
                </div>
                <CardTitle className="font-display text-xl group-hover:text-primary transition-colors">
                  {option.title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-base">
                  {option.description}
                </CardDescription>
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
    </div>
  );
}
