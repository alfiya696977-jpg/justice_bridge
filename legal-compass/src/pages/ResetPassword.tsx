import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Scale, KeyRound } from "lucide-react";
import { toast } from "react-hot-toast";

export default function ResetPassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Check for recovery event
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setReady(true);
      }
    });
    // Also check hash for type=recovery
    if (window.location.hash.includes("type=recovery")) {
      setReady(true);
    }
    return () => subscription.unsubscribe();
  }, []);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Password updated successfully!");
      navigate("/");
    }
    setLoading(false);
  };

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F1E3] font-sans">
        <p className="text-xs font-bold uppercase tracking-widest text-[#64748B] animate-pulse">Verifying reset link...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8F1E3] px-4 font-sans">
      <div className="mb-8 flex flex-col items-center">
        <div className="w-14 h-14 rounded-2xl bg-[#B45309] flex items-center justify-center shadow-xl shadow-[#B45309]/20 mb-4">
          <Scale className="h-7 w-7 text-white" />
        </div>
        <h1 className="text-3xl font-black text-[#1F2937] tracking-tight">JusticeBridge</h1>
        <p className="text-[10px] uppercase tracking-[0.3em] font-bold text-[#B45309] mt-1">Judge Portal</p>
      </div>

      <Card className="w-full max-w-md bg-white border-[#E2DDD6] shadow-[0_20px_50px_rgba(180,83,9,0.05)] rounded-[2rem] overflow-hidden">
        <CardHeader className="text-center pt-10 pb-6">
          <CardTitle className="text-2xl font-black text-[#1F2937] tracking-tight">Set New Password</CardTitle>
          <CardDescription className="text-xs font-bold text-[#64748B] uppercase tracking-wider mt-1">
            Enter your new password below
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleUpdate}>
          <CardContent className="space-y-4 px-10">
            <div className="space-y-2">
              <Label htmlFor="password" className="text-[10px] font-black uppercase tracking-widest text-[#1F2937]/70 ml-1">New Password</Label>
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
          <CardFooter className="px-10 pb-10 pt-6">
            <Button 
              type="submit" 
              className="w-full h-12 bg-[#B45309] hover:bg-[#92400E] text-white rounded-xl shadow-lg shadow-[#B45309]/20 transition-all font-black uppercase tracking-widest text-xs" 
              disabled={loading}
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Updating...
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <KeyRound className="h-4 w-4" />
                  Update Password
                </div>
              )}
            </Button>
          </CardFooter>
        </form>
      </Card>
      <p className="mt-8 text-[10px] font-bold uppercase tracking-[0.2em] text-[#64748B] opacity-40">
        JusticeBridge Judicial Network • v6.0
      </p>
    </div>
  );
}
