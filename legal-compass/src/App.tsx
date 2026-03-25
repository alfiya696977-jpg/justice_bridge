import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import Dashboard from "./pages/Dashboard";
import CaseDetail from "./pages/CaseDetail";
import Agent from "./pages/Agent";
import NotFound from "./pages/NotFound";
import CitizenDashboard from "./pages/CitizenDashboard";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";

import { FloatingAiAssistant } from "@/components/ui/glowing-ai-chat-assistant";

const queryClient = new QueryClient();

const RoleProtectedRoute = ({ children, allowedRoles }: { children: React.ReactNode, allowedRoles: string[] }) => {
  const { user, role, loading } = useAuth();

  if (loading) return (
    <div className="min-h-screen bg-[#F8F1E3] flex items-center justify-center">
      <div className="w-10 h-10 border-4 border-[#B45309]/20 border-t-[#B45309] rounded-full animate-spin" />
    </div>
  );
  
  if (!user) return <Navigate to="/login" replace />;
  if (role && !allowedRoles.includes(role)) {
    return <Navigate to={role === 'citizen' ? '/citizen' : '/'} replace />;
  }

  return <>{children}</>;
};

const AppContent = () => {
  const { user, role } = useAuth();
  
  return (
    <ThemeProvider defaultTheme="light" attribute="class">
      <TooltipProvider>
        <Sonner />
        <BrowserRouter>
          <Routes>
            {/* Public Routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />

            {/* Citizen Routes */}
            <Route 
              path="/citizen" 
              element={
                <RoleProtectedRoute allowedRoles={['citizen']}>
                  <CitizenDashboard />
                </RoleProtectedRoute>
              } 
            />

            {/* Judge Routes */}
            <Route 
              path="/" 
              element={
                <RoleProtectedRoute allowedRoles={['judge', 'admin']}>
                  <Dashboard />
                </RoleProtectedRoute>
              } 
            />
            <Route 
              path="/case/:id" 
              element={
                <RoleProtectedRoute allowedRoles={['judge', 'admin']}>
                  <CaseDetail />
                </RoleProtectedRoute>
              } 
            />
            <Route 
              path="/agent" 
              element={
                <RoleProtectedRoute allowedRoles={['judge', 'admin']}>
                  <Agent />
                </RoleProtectedRoute>
              } 
            />

            <Route path="*" element={<NotFound />} />
          </Routes>
          {user && (role === 'judge' || role === 'admin') && <FloatingAiAssistant />}
        </BrowserRouter>
      </TooltipProvider>
    </ThemeProvider>
  );
};

const App = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </QueryClientProvider>
  );
};

export default App;
