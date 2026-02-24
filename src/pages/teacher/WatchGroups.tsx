import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  BookOpen, 
  ArrowLeft, 
  Users,
  LogOut,
  User
} from 'lucide-react';

interface Subject {
  id: string;
  name: string;
  code: string;
}

interface Group {
  id: string;
  name: string;
  max_members: number;
}

interface GroupMember {
  user_id: string;
  profiles: {
    full_name: string;
    email: string;
  };
}

export default function WatchGroups() {
  const { id: subjectId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, profile, userRole, loading, signOut } = useAuth();
  const [subject, setSubject] = useState<Subject | null>(null);
  const [groups, setGroups] = useState<Group[]>([]);
  const [groupMembers, setGroupMembers] = useState<Record<string, GroupMember[]>>({});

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
      setSubject(null);
      return;
    }

    if (subjectData) setSubject(subjectData);

    const { data: groupsData, error: groupsError } = await supabase
      .from('groups')
      .select('*')
      .eq('subject_id', subjectId)
      .order('name');

    if (groupsError || !groupsData) {
      setGroups([]);
      setGroupMembers({});
      return;
    }

    setGroups(groupsData);

    // Fetch all group members (no direct join to profiles; there is no FK)
    const { data: membersData } = await supabase
      .from('group_members')
      .select('group_id, user_id')
      .in('group_id', groupsData.map((g) => g.id));

    if (!membersData) {
      setGroupMembers({});
      return;
    }

    const memberUserIds = Array.from(new Set(membersData.map((m) => m.user_id).filter(Boolean)));

    let profilesByUserId: Record<string, { full_name: string; email: string }> = {};

    if (memberUserIds.length > 0) {
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('user_id, full_name, email')
        .in('user_id', memberUserIds);

      if (profilesData) {
        profilesByUserId = Object.fromEntries(
          profilesData.map((p) => [p.user_id, { full_name: p.full_name, email: p.email }])
        );
      }
    }

    const membersByGroup: Record<string, GroupMember[]> = {};

    membersData.forEach((member: any) => {
      if (!membersByGroup[member.group_id]) membersByGroup[member.group_id] = [];
      membersByGroup[member.group_id].push({
        user_id: member.user_id,
        profiles: profilesByUserId[member.user_id] ?? { full_name: 'Unknown', email: '' },
      });
    });

    setGroupMembers(membersByGroup);
  };

  useEffect(() => {
    fetchData();
  }, [subjectId, user]);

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
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center">
              <Users className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-3xl font-display font-bold">Watch Groups</h2>
              <p className="text-muted-foreground">{subject?.name}</p>
            </div>
          </div>
        </div>

        {/* Groups Grid */}
        {groups.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {groups.map((group, index) => {
              const members = groupMembers[group.id] || [];
              const isFull = members.length >= group.max_members;
              
              return (
                <Card 
                  key={group.id}
                  className="animate-fade-in"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="font-display text-xl flex items-center gap-2">
                        <Users className="w-5 h-5" />
                        {group.name}
                      </CardTitle>
                      <Badge variant={isFull ? 'default' : 'secondary'}>
                        {members.length}/{group.max_members}
                      </Badge>
                    </div>
                    <CardDescription>
                      {members.length === 0 
                        ? 'No members yet' 
                        : isFull 
                          ? 'Group is full' 
                          : `${group.max_members - members.length} spots available`}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {members.length > 0 ? (
                      <div className="space-y-2">
                        <p className="text-sm font-medium">Members:</p>
                        <div className="space-y-2">
                          {members.map((member) => (
                            <div key={member.user_id} className="flex items-center gap-2 p-2 bg-secondary/50 rounded-lg">
                              <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center">
                                <User className="w-4 h-4 text-muted-foreground" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">{member.profiles?.full_name}</p>
                                <p className="text-xs text-muted-foreground truncate">{member.profiles?.email}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground text-center py-4">
                        No students have joined this group yet
                      </p>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p className="text-lg">No groups created</p>
              <p className="text-sm">There are no groups for this subject yet</p>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}