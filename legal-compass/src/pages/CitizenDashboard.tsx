import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Scale, LogOut, MessageSquare, UploadCloud, Info } from "lucide-react";
import CaseSubmission from "@/components/CaseSubmission";
import CitizenChat from "@/components/CitizenChat";
import { motion, AnimatePresence } from "framer-motion";

export default function CitizenDashboard() {
  const { user, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState<"submit" | "chat">("submit");

  return (
    <div className="min-h-screen bg-[#F8F1E3] font-sans selection:bg-[#B45309]/10">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 h-20 bg-white/80 backdrop-blur-md border-b border-[#E2DDD6] z-50 px-8 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-[#B45309] flex items-center justify-center shadow-lg shadow-[#B45309]/20">
            <Scale className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-black text-[#1F2937] tracking-tight">JusticeBridge</h1>
            <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-[#B45309]">Citizen Portal</p>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="flex bg-[#F8F1E3] p-1 rounded-xl border border-[#E2DDD6]">
            <button
              onClick={() => setActiveTab("submit")}
              className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${
                activeTab === "submit" 
                  ? "bg-white text-[#B45309] shadow-sm" 
                  : "text-[#64748B] hover:text-[#1F2937]"
              }`}
            >
              Submit Case
            </button>
            <button
              onClick={() => setActiveTab("chat")}
              className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${
                activeTab === "chat" 
                  ? "bg-white text-[#B45309] shadow-sm" 
                  : "text-[#64748B] hover:text-[#1F2937]"
              }`}
            >
              Legal Assistant
            </button>
          </div>
          
          <button 
            onClick={signOut}
            className="p-2.5 rounded-xl hover:bg-rose-50 text-[#64748B] hover:text-rose-500 transition-all border border-transparent hover:border-rose-100"
          >
            <LogOut className="h-5 w-5" />
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="pt-32 pb-20 px-4">
        <div className="max-w-4xl mx-auto">
          <AnimatePresence mode="wait">
            {activeTab === "submit" ? (
              <motion.div
                key="submit"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-8"
              >
                <div className="text-center space-y-4 mb-12">
                  <h2 className="text-4xl font-black text-[#1F2937] tracking-tighter">Submit Your Case</h2>
                  <p className="text-sm font-bold text-[#64748B] uppercase tracking-[0.2em] max-w-lg mx-auto leading-relaxed">
                    Provide the facts of your situation. Our judicial system will review it for priority and legal relevance.
                  </p>
                </div>
                
                <div className="bg-white rounded-[2.5rem] p-1 shadow-[0_30px_60px_rgba(180,83,9,0.05)] border border-[#E2DDD6]">
                  <CaseSubmission />
                </div>

                <div className="flex items-center justify-center gap-8 pt-8 opacity-40">
                  <div className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                    <span className="text-[10px] font-black uppercase tracking-widest text-[#64748B]">Secure Encryption</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                    <span className="text-[10px] font-black uppercase tracking-widest text-[#64748B]">Legal Privacy</span>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="chat"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-8"
              >
                <div className="text-center space-y-4 mb-12">
                  <h2 className="text-4xl font-black text-[#1F2937] tracking-tighter">Legal Help Assistant</h2>
                  <p className="text-sm font-bold text-[#64748B] uppercase tracking-[0.2em] max-w-lg mx-auto leading-relaxed">
                    Ask general legal questions or get guidance on how to prepare your case submission.
                  </p>
                </div>
                
                <div className="bg-white rounded-[2.5rem] h-[600px] shadow-[0_30px_60px_rgba(180,83,9,0.05)] border border-[#E2DDD6] overflow-hidden flex flex-col">
                  <CitizenChat />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Footer Info */}
      <footer className="fixed bottom-0 left-0 right-0 p-8 flex justify-center pointer-events-none">
        <div className="bg-white/50 backdrop-blur-sm border border-[#E2DDD6] px-6 py-3 rounded-2xl flex items-center gap-4">
          <Info className="h-4 w-4 text-[#B45309]" />
          <p className="text-[10px] font-bold text-[#64748B] uppercase tracking-widest">
            This system provides AI-assisted guidance. Consult a qualified professional for binding legal advice.
          </p>
        </div>
      </footer>
    </div>
  );
}
