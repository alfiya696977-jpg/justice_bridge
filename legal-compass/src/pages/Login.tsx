import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Scale, LogIn } from "lucide-react";
import { toast } from "sonner";

export default function Login() {
  const { user, role, loading: authLoading, signInAsDemo } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  if (user && !authLoading && role) {
    return <Navigate to={role === "citizen" ? "/citizen" : "/"} replace />;
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    console.log("Login: Attempting login for", email);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        console.error("Login: Error:", error.message, error.status);
        toast.error(error.message || "Invalid login credentials");
      } else {
        console.log("Login: Success!", data.user?.id);
        toast.success("Successfully logged in!");
      }
    } catch (err: any) {
      console.error("Login: Exception:", err);
      toast.error(err.message || "An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 font-sans">
      <Card className="w-full max-w-md border-none shadow-lg">
        <CardHeader className="text-center space-y-4 pt-8">
          <div className="mx-auto w-16 h-16 rounded-2xl bg-[#B45309] flex items-center justify-center shadow-md">
            <Scale className="h-8 w-8 text-white" />
          </div>
          <div className="space-y-1">
            <CardTitle className="text-3xl font-semibold text-[#1F2937]">JusticeBridge Portal</CardTitle>
            <CardDescription className="text-[#64748B]">Secure access to judicial resources and services</CardDescription>
          </div>
        </CardHeader>
        <form onSubmit={handleLogin}>
          <CardContent className="space-y-6 px-8">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm font-medium text-[#1F2937]">Email Address</Label>
              <Input
                id="email"
                type="email"
                placeholder="user@example.com"
                className="h-12 border-[#E2DDD6] focus-visible:ring-[#B45309]"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" senior-medium className="text-sm font-medium text-[#1F2937]">Password</Label>
                <Link to="/forgot-password" size-xs className="text-xs text-[#B45309] hover:text-[#92400E] font-medium transition-colors">
                  Forgot password?
                </Link>
              </div>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                className="h-12 border-[#E2DDD6] focus-visible:ring-[#B45309]"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            
            <Button 
              type="submit" 
              className="w-full h-12 bg-[#B45309] hover:bg-[#92400E] text-white font-semibold text-base shadow-md transition-all rounded-lg"
              disabled={loading}
            >
              {loading ? "Verifying..." : "Login"}
            </Button>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-[#E2DDD6]"></span>
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-2 text-[#64748B]">Bypass for Testing</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Button 
                type="button"
                variant="outline"
                className="h-10 border-[#B45309]/30 text-[#B45309] hover:bg-[#F8F1E3] text-xs font-semibold rounded-lg transition-colors"
                onClick={() => signInAsDemo('citizen')}
              >
                Demo Citizen
              </Button>
              <Button 
                type="button"
                variant="outline"
                className="h-10 border-[#1F2937]/30 text-[#1F2937] hover:bg-slate-50 text-xs font-semibold rounded-lg transition-colors"
                onClick={() => signInAsDemo('judge')}
              >
                Demo Judge
              </Button>
            </div>
          </CardContent>
          <CardFooter className="pb-8 text-center justify-center">
            <p className="text-sm text-[#64748B]">
              Don't have an account?{" "}
              <Link to="/signup" className="text-[#B45309] hover:underline font-semibold">
                Sign up
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
      {/* Help Note */}
      <div className="mt-8 max-w-md text-center">
        <p className="text-xs text-[#64748B] leading-relaxed">
          <span className="font-bold text-[#B45309]">Tip:</span> If you are not receiving the verification email on Gmail, please use the <strong>Demo Access</strong> buttons above to enter the portals immediately.
        </p>
      </div>
    </div>
  );
}
