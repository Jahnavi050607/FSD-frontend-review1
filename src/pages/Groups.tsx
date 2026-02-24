import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { 
  BookOpen, 
  ArrowLeft, 
  Users,
  LogOut,
  User,
  UserPlus,
  UserMinus,
  CheckCircle
} from 'lucide-react';

interface Group {
  id: string;
  name: string;
  max_members: number;
  subject_id: string;
}

interface GroupMember {
  id: string;
  group_id: string;
  user_id: string;
  profile?: {
    full_name: string;
    email: string;
  };
}

interface Profile {
  user_id: string;
  full_name: string;
  email: string;
}

interface Subject {
  id: string;
  name: string;
  code: string;
}

export default function Groups() {
  const { id: subjectId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, profile, loading, signOut } = useAuth();
  const { toast } = useToast();
  const [groups, setGroups] = useState<Group[]>([]);
  const [groupMembers, setGroupMembers] = useState<Record<string, GroupMember[]>>({});
  const [subject, setSubject] = useState<Subject | null>(null);
  const [userGroup, setUserGroup] = useState<string | null>(null);
  const [isJoining, setIsJoining] = useState<string | null>(null);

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

    // Fetch groups
    const { data: groupsData } = await supabase
      .from('groups')
      .select('*')
      .eq('subject_id', subjectId)
      .order('name');
    
    if (groupsData) setGroups(groupsData);

    // Fetch all group members (without profile join - no FK relationship)
    const { data: membersData } = await supabase
      .from('group_members')
      .select('id, group_id, user_id')
      .in('group_id', groupsData?.map(g => g.id) || []);

    if (membersData && membersData.length > 0) {
      // Get unique user IDs and fetch profiles separately
      const uniqueUserIds = [...new Set(membersData.map(m => m.user_id))];
      
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('user_id, full_name, email')
        .in('user_id', uniqueUserIds);
      
      // Create a map of profiles by user_id
      const profilesMap: Record<string, Profile> = {};
      profilesData?.forEach(p => {
        profilesMap[p.user_id] = p;
      });

      // Organize members by group with profile data
      const membersByGroup: Record<string, GroupMember[]> = {};
      let foundUserGroup: string | null = null;
      
      membersData.forEach((member) => {
        if (!membersByGroup[member.group_id]) {
          membersByGroup[member.group_id] = [];
        }
        membersByGroup[member.group_id].push({
          ...member,
          profile: profilesMap[member.user_id]
        });
        
        if (member.user_id === user.id) {
          foundUserGroup = member.group_id;
        }
      });
      
      setGroupMembers(membersByGroup);
      setUserGroup(foundUserGroup);
    } else {
      setGroupMembers({});
      setUserGroup(null);
    }
  };

  useEffect(() => {
    fetchData();
  }, [subjectId, user]);

  const handleJoinGroup = async (groupId: string) => {
    if (!user) return;
    
    setIsJoining(groupId);
    
    // Check if group is full
    const currentMembers = groupMembers[groupId]?.length || 0;
    const group = groups.find(g => g.id === groupId);
    
    if (group && currentMembers >= group.max_members) {
      toast({
        variant: 'destructive',
        title: 'Group Full',
        description: 'This group has reached its maximum capacity.',
      });
      setIsJoining(null);
      return;
    }

    // If already in a group for this subject, leave it first
    if (userGroup) {
      await supabase
        .from('group_members')
        .delete()
        .eq('user_id', user.id)
        .eq('group_id', userGroup);
    }

    const { error } = await supabase
      .from('group_members')
      .insert({
        group_id: groupId,
        user_id: user.id,
      });

    if (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to join group. Please try again.',
      });
    } else {
      toast({
        title: 'Joined Group!',
        description: 'You have successfully joined the group.',
      });
      setUserGroup(groupId);
      fetchData();
    }
    
    setIsJoining(null);
  };

  const handleLeaveGroup = async () => {
    if (!user || !userGroup) return;

    const { error } = await supabase
      .from('group_members')
      .delete()
      .eq('user_id', user.id)
      .eq('group_id', userGroup);

    if (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to leave group. Please try again.',
      });
    } else {
      toast({
        title: 'Left Group',
        description: 'You have left the group.',
      });
      setUserGroup(null);
      fetchData();
    }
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
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center">
              <Users className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-3xl font-display font-bold">Join Groups</h2>
              <p className="text-muted-foreground">{subject?.name}</p>
            </div>
          </div>
        </div>

        {/* Groups Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {groups.map((group, index) => {
            const members = groupMembers[group.id] || [];
            const isFull = members.length >= group.max_members;
            const isUserInGroup = userGroup === group.id;
            
            return (
              <Card 
                key={group.id}
                className={`transition-all duration-300 animate-fade-in ${isUserInGroup ? 'ring-2 ring-primary shadow-medium' : ''}`}
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="font-display text-xl flex items-center gap-2">
                      {group.name}
                      {isUserInGroup && (
                        <Badge variant="default" className="gradient-primary text-xs">
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Your Group
                        </Badge>
                      )}
                    </CardTitle>
                    <Badge variant={isFull ? 'destructive' : 'secondary'}>
                      {members.length}/{group.max_members}
                    </Badge>
                  </div>
                  <CardDescription>
                    {isFull ? 'This group is full' : `${group.max_members - members.length} spots available`}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {/* Members section with progress bar */}
                  <div className="mb-4">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm font-medium">Members:</p>
                      <span className="text-sm text-muted-foreground">
                        {group.max_members - members.length} slots left
                      </span>
                    </div>
                    
                    {/* Progress bar */}
                    <div className="w-full bg-secondary rounded-full h-2 mb-3">
                      <div 
                        className="bg-green-500 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${(members.length / group.max_members) * 100}%` }}
                      />
                    </div>
                    
                    {/* Member list */}
                    {members.length > 0 ? (
                      <div className="space-y-1">
                        {members.map((member) => (
                          <div key={member.id} className="flex items-center gap-2 text-sm">
                            <span className="w-2 h-2 rounded-full bg-green-500" />
                            <span>{member.profile?.full_name || 'Unknown'}</span>
                            {member.user_id === user?.id && (
                              <span className="text-green-600 font-medium">(You)</span>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">No members yet</p>
                    )}
                  </div>
                  
                  {isUserInGroup ? (
                    <Button 
                      variant="destructive" 
                      className="w-full gap-2"
                      onClick={handleLeaveGroup}
                    >
                      <UserMinus className="w-4 h-4" />
                      Leave Group
                    </Button>
                  ) : (
                    <Button 
                      className="w-full gap-2 gradient-primary"
                      disabled={isFull || isJoining === group.id}
                      onClick={() => handleJoinGroup(group.id)}
                    >
                      <UserPlus className="w-4 h-4" />
                      {isJoining === group.id ? 'Joining...' : 'Join Group'}
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </main>
    </div>
  );
}
