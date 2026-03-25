import { useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Scale, Mail } from "lucide-react";
import { toast } from "react-hot-toast";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) {
      toast.error(error.message);
    } else {
      setSent(true);
      toast.success("Password reset link sent to your email.");
    }
    setLoading(false);
  };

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
          <CardTitle className="text-2xl font-black text-[#1F2937] tracking-tight">Reset Password</CardTitle>
          <CardDescription className="text-xs font-bold text-[#64748B] uppercase tracking-wider mt-1">
            {sent ? "Check your email for the reset link" : "Enter your email to receive a reset link"}
          </CardDescription>
        </CardHeader>
        {!sent && (
          <form onSubmit={handleReset}>
            <CardContent className="space-y-4 px-10">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-[10px] font-black uppercase tracking-widest text-[#1F2937]/70 ml-1">Official Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="judge@court.gov.in"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="bg-[#F8F1E3]/50 border-[#E2DDD6] h-12 rounded-xl focus:ring-[#B45309]/10 focus:border-[#B45309] font-bold text-[#1F2937] placeholder:text-[#64748B]/40"
                />
              </div>
            </CardContent>
            <CardFooter className="flex flex-col gap-3 px-10 pb-6">
              <Button 
                type="submit" 
                className="w-full h-12 bg-[#B45309] hover:bg-[#92400E] text-white rounded-xl shadow-lg shadow-[#B45309]/20 transition-all font-black uppercase tracking-widest text-xs" 
                disabled={loading}
              >
                {loading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Sending...
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4" />
                    Send Reset Link
                  </div>
                )}
              </Button>
            </CardFooter>
          </form>
        )}
        <CardFooter className="justify-center pb-10">
          <Link to="/login" className="text-[11px] font-bold text-[#64748B] hover:text-[#B45309] hover:underline transition-colors uppercase tracking-widest">
            Back to login
          </Link>
        </CardFooter>
      </Card>
      <p className="mt-8 text-[10px] font-bold uppercase tracking-[0.2em] text-[#64748B] opacity-40">
        JusticeBridge Judicial Network • v6.0
      </p>
    </div>
  );
}
