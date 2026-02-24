import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  BookOpen, 
  LogOut, 
  User, 
  Brain, 
  Code2, 
  Cloud, 
  Monitor, 
  Network,
  GraduationCap,
  Plus
} from 'lucide-react';
import CreateSubjectDialog from '@/components/CreateSubjectDialog';

interface Subject {
  id: string;
  name: string;
  code: string;
  description: string;
}

const subjectIcons: Record<string, typeof Brain> = {
  'ML101': Brain,
  'FS201': Code2,
  'CI301': Cloud,
  'OS101': Monitor,
  'CN201': Network,
};

const subjectColors: Record<string, string> = {
  'ML101': 'from-violet-500 to-purple-600',
  'FS201': 'from-blue-500 to-cyan-600',
  'CI301': 'from-orange-500 to-amber-600',
  'OS101': 'from-emerald-500 to-green-600',
  'CN201': 'from-rose-500 to-pink-600',
};

export default function Dashboard() {
  const { user, profile, userRole, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [showCreateSubject, setShowCreateSubject] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  const fetchSubjects = async () => {
    const { data, error } = await supabase
      .from('subjects')
      .select('*')
      .order('name');
    
    if (!error && data) {
      setSubjects(data);
    }
  };

  useEffect(() => {
    if (user) {
      fetchSubjects();
    }
  }, [user]);

  const handleLogout = async () => {
    await signOut();
    navigate('/auth');
  };

  const handleSubjectClick = (subjectId: string) => {
    if (userRole === 'teacher') {
      navigate(`/teacher/subject/${subjectId}`);
    } else {
      navigate(`/subject/${subjectId}`);
    }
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
        <div className="mb-8 animate-fade-in flex items-start justify-between gap-4">
          <div>
            <h2 className="text-3xl font-display font-bold mb-2">
              Welcome back, {profile?.full_name?.split(' ')[0]}! 👋
            </h2>
            <p className="text-muted-foreground">
              {profile?.role === 'student' 
                ? 'Select a subject to view groups, submit assignments, and collaborate with peers.'
                : 'Monitor student progress, grade submissions, and manage subjects.'}
            </p>
          </div>
          
          {userRole === 'teacher' && (
            <Button 
              onClick={() => setShowCreateSubject(true)} 
              className="gap-2 gradient-primary flex-shrink-0"
            >
              <Plus className="w-4 h-4" />
              Create Subject
            </Button>
          )}
        </div>

        {/* Subjects Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {subjects.map((subject, index) => {
            const Icon = subjectIcons[subject.code] || GraduationCap;
            const colorClass = subjectColors[subject.code] || 'from-gray-500 to-slate-600';
            
            return (
              <Card 
                key={subject.id}
                className="group cursor-pointer hover:shadow-medium transition-all duration-300 hover:-translate-y-1 overflow-hidden animate-fade-in"
                style={{ animationDelay: `${index * 100}ms` }}
                onClick={() => handleSubjectClick(subject.id)}
              >
                <CardHeader className="pb-4">
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${colorClass} flex items-center justify-center mb-3 group-hover:scale-110 transition-transform duration-300`}>
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <CardTitle className="font-display text-lg group-hover:text-primary transition-colors">
                    {subject.name}
                  </CardTitle>
                  <CardDescription className="text-xs uppercase tracking-wide text-muted-foreground/70">
                    {subject.code}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {subject.description}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </main>

      {/* Create Subject Dialog */}
      <CreateSubjectDialog 
        open={showCreateSubject} 
        onOpenChange={setShowCreateSubject}
        onSubjectCreated={fetchSubjects}
      />
    </div>
  );
}
