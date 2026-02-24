import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Subject from "./pages/Subject";
import Groups from "./pages/Groups";
import SubmitAssignment from "./pages/SubmitAssignment";
import ReviewOthers from "./pages/ReviewOthers";
import GroupProject from "./pages/GroupProject";
import TeacherSubject from "./pages/teacher/TeacherSubject";
import ReviewIndividual from "./pages/teacher/ReviewIndividual";
import ReviewGroupProjects from "./pages/teacher/ReviewGroupProjects";
import WatchGroups from "./pages/teacher/WatchGroups";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/subject/:id" element={<Subject />} />
            <Route path="/subject/:id/groups" element={<Groups />} />
            <Route path="/subject/:id/submit" element={<SubmitAssignment />} />
            <Route path="/subject/:id/review" element={<ReviewOthers />} />
            <Route path="/subject/:id/project" element={<GroupProject />} />
            {/* Teacher Routes */}
            <Route path="/teacher/subject/:id" element={<TeacherSubject />} />
            <Route path="/teacher/subject/:id/individual-reviews" element={<ReviewIndividual />} />
            <Route path="/teacher/subject/:id/group-reviews" element={<ReviewGroupProjects />} />
            <Route path="/teacher/subject/:id/watch-groups" element={<WatchGroups />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
