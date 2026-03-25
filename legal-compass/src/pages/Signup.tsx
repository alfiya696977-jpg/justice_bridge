import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Scale, UserPlus } from "lucide-react";
import { toast } from "sonner";

export default function Signup() {
  const { user, role, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  if (user && !authLoading && role) {
    return <Navigate to={role === "citizen" ? "/citizen" : "/"} replace />;
  }

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    setLoading(true);
    console.log("Signup: Attempting signup for", email);
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
          emailRedirectTo: window.location.origin,
        },
      });

      if (error) {
        console.error("Signup: Error:", error.message, error.status);
        toast.error(error.message);
      } else {
        console.log("Signup: Success!", data.user?.id, "Session:", !!data.session);
        if (data.session) {
          toast.success("Account created and logged in!");
        } else {
          toast.success("Verification email sent! Please check your inbox.");
          // Optional: redirect to login after a delay
          setTimeout(() => navigate("/login"), 3000);
        }
      }
    } catch (err: any) {
      console.error("Signup: Exception:", err);
      toast.error(err.message || "An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8F1E3] px-4 font-sans">
      <div className="mb-8 flex flex-col items-center">
        <div className="w-14 h-14 rounded-2xl bg-[#B45309] flex items-center justify-center shadow-xl shadow-[#B45309]/20 mb-4">
          <Scale className="h-7 w-7 text-white" />
        </div>
        <h1 className="text-3xl font-black text-[#1F2937] tracking-tight">JusticeBridge</h1>
        <p className="text-[10px] uppercase tracking-[0.3em] font-bold text-[#B45309] mt-1">Citizen Portal</p>
      </div>

      <Card className="w-full max-w-md bg-white border-[#E2DDD6] shadow-[0_20px_50px_rgba(180,83,9,0.05)] rounded-[2rem] overflow-hidden">
        <CardHeader className="text-center pt-10 pb-6">
          <CardTitle className="text-2xl font-black text-[#1F2937] tracking-tight">Create Account</CardTitle>
          <CardDescription className="text-xs font-bold text-[#64748B] uppercase tracking-wider mt-1">Public Dispute Resolution Registry</CardDescription>
        </CardHeader>
        <form onSubmit={handleSignup}>
          <CardContent className="space-y-5 px-10">
            <div className="space-y-2">
              <Label htmlFor="fullName" className="text-[10px] font-black uppercase tracking-widest text-[#1F2937]/70 ml-1">Full Name</Label>
              <Input
                id="fullName"
                placeholder="Your Full Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="bg-[#F8F1E3]/50 border-[#E2DDD6] h-12 rounded-xl focus:ring-[#B45309]/10 focus:border-[#B45309] font-bold text-[#1F2937] placeholder:text-[#64748B]/40"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email" className="text-[10px] font-black uppercase tracking-widest text-[#1F2937]/70 ml-1">Email Address</Label>
              <Input
                id="email"
                type="email"
                placeholder="citizen@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="bg-[#F8F1E3]/50 border-[#E2DDD6] h-12 rounded-xl focus:ring-[#B45309]/10 focus:border-[#B45309] font-bold text-[#1F2937] placeholder:text-[#64748B]/40"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-[10px] font-black uppercase tracking-widest text-[#1F2937]/70 ml-1">Secure Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="Min. 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="bg-[#F8F1E3]/50 border-[#E2DDD6] h-12 rounded-xl focus:ring-[#B45309]/10 focus:border-[#B45309] font-bold text-[#1F2937] placeholder:text-[#64748B]/40"
              />
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-6 px-10 pb-10 pt-6">
            <Button 
              type="submit" 
              className="w-full h-12 bg-[#B45309] hover:bg-[#92400E] text-white rounded-xl shadow-lg shadow-[#B45309]/20 transition-all font-black uppercase tracking-widest text-xs" 
              disabled={loading}
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Creating...
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <UserPlus className="h-4 w-4" />
                  Sign Up
                </div>
              )}
            </Button>
            <p className="text-[11px] font-bold text-[#64748B] text-center">
              Already have an account?{" "}
              <Link to="/login" className="text-[#B45309] hover:underline">
                Sign in
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
      
      {/* Help Note */}
      <div className="mt-8 max-w-md text-center">
        <p className="text-xs text-[#64748B] leading-relaxed">
          <span className="font-bold text-[#B45309]">Not getting verify email?</span> Go to the <Link to="/login" className="text-[#B45309] underline">Login page</Link> and use the <strong>Demo Access</strong> bypass.
        </p>
      </div>

      <p className="mt-8 text-[10px] font-bold uppercase tracking-[0.2em] text-[#64748B] opacity-40">
        JusticeBridge Judicial Network • v6.0
      </p>
    </div>
  );
}
