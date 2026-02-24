import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { BookOpen, GraduationCap, Users, MessageSquare, ArrowRight } from 'lucide-react';

const Index = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen gradient-hero">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <header className="flex items-center justify-between mb-16">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center animate-glow">
              <BookOpen className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-display font-bold text-xl text-primary-foreground">PeerReview</span>
          </div>
          <Button 
            variant="outline" 
            onClick={() => navigate('/auth')}
            className="border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10"
          >
            Sign In
          </Button>
        </header>

        {/* Hero Section */}
        <div className="max-w-4xl mx-auto text-center py-16">
          <h1 className="text-4xl md:text-6xl font-display font-bold text-primary-foreground mb-6 animate-fade-in">
            Collaborate, Review,<br />
            <span className="bg-gradient-to-r from-cyan-400 to-emerald-400 bg-clip-text text-transparent">
              Excel Together
            </span>
          </h1>
          <p className="text-xl text-primary-foreground/70 mb-8 max-w-2xl mx-auto animate-fade-in" style={{ animationDelay: '100ms' }}>
            A peer review platform where students collaborate on projects, 
            review each other's work, and grow together through constructive feedback.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center animate-fade-in" style={{ animationDelay: '200ms' }}>
            <Button 
              size="lg" 
              onClick={() => navigate('/auth?tab=signup')}
              className="gradient-primary text-lg gap-2"
            >
              Get Started <ArrowRight className="w-5 h-5" />
            </Button>
            <Button 
              size="lg" 
              variant="outline"
              onClick={() => navigate('/auth')}
              className="border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10 text-lg"
            >
              Sign In
            </Button>
          </div>
        </div>

        {/* Features */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto mt-8">
          {[
            { icon: Users, title: 'Group Collaboration', desc: 'Join study groups and work on projects together' },
            { icon: MessageSquare, title: 'Peer Reviews', desc: 'Give and receive constructive feedback' },
            { icon: GraduationCap, title: '5 Subjects', desc: 'ML, Full Stack, Cloud, OS & Networks' },
          ].map((feature, i) => (
            <div 
              key={feature.title}
              className="glass-card rounded-2xl p-6 text-center animate-fade-in"
              style={{ animationDelay: `${300 + i * 100}ms` }}
            >
              <div className="w-12 h-12 rounded-xl gradient-primary mx-auto mb-4 flex items-center justify-center">
                <feature.icon className="w-6 h-6 text-primary-foreground" />
              </div>
              <h3 className="font-display font-bold text-primary-foreground mb-2">{feature.title}</h3>
              <p className="text-primary-foreground/60 text-sm">{feature.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Index;
