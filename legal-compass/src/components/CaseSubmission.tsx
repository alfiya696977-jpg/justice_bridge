import { useState, useCallback, useRef } from "react";
import { Upload, FileText, Clipboard, Type, X, CheckCircle2, AlertCircle, UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import { analyzeCase, uploadEvidenceFile, analyzeWithWebhook, ALLOWED_FILE_TYPES, FILE_LIMITS } from "@/lib/api";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { Sparkles, Brain, Zap, ShieldCheck } from "lucide-react";

interface UploadingFile {
  id: string;
  file?: File;
  text?: string;
  name: string;
  progress: number;
  status: "pending" | "uploading" | "completed" | "error";
  error?: string;
  type: string;
}

export default function CaseSubmission() {
  const { user } = useAuth();
  const [isDragging, setIsDragging] = useState(false);
  const [uploadingFiles, setUploadingFiles] = useState<UploadingFile[]>([]);
  const [isPasting, setIsPasting] = useState(false);
  const [pastedText, setPastedText] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [webhookResult, setWebhookResult] = useState<{ summary: string; priority: string; suggested_action: string } | null>(null);
  const [pendingAnalysis, setPendingAnalysis] = useState<{ id: string; text: string; caseId: string } | null>(null);

  const triggerAnalysis = async (caseId: string, text: string) => {
    setIsAnalyzing(true);
    try {
      console.log("Manual trigger: n8n Webhook for case:", caseId);
      const result = await analyzeWithWebhook({
        case_id: caseId,
        case_text: text,
        user_email: user?.email || "Not provided",
        defendant_email: "Not provided" 
      });
      setWebhookResult(result);
      toast.success("Case sent for review");
      setPendingAnalysis(null);
    } catch (webhookErr) {
      console.error("Webhook error:", webhookErr);
      toast.error("AI analysis failed. Please check connection.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const processFile = useCallback(async (uploadFile: UploadingFile) => {
    const { id, file, text, name, type } = uploadFile;
    setUploadingFiles(prev => prev.map(f => f.id === id ? { ...f, status: "uploading", progress: 10 } : f));

    try {
      const caseId = self.crypto.randomUUID();
      let path = "";
      let analysisText = text || "";

      if (file) {
        setUploadingFiles(prev => prev.map(f => f.id === id ? { ...f, progress: 30 } : f));
        try {
          const result = await uploadEvidenceFile(file, caseId);
          path = result.path;
          analysisText = await file.text();
        } catch (e) {
          console.warn("Storage upload failed, using basic analysis", e);
        }
      }

      setUploadingFiles(prev => prev.map(f => f.id === id ? { ...f, progress: 60 } : f));
      await analyzeCase(user?.id || null, analysisText, name, path, type, caseId);
      
      setUploadingFiles(prev => prev.map(f => f.id === id ? { ...f, status: "completed", progress: 100 } : f));
      setPendingAnalysis({ id, text: analysisText, caseId });
      toast.success("Case successfully submitted to the judicial queue.");
    } catch (err) {
      setUploadingFiles(prev => prev.map(f => f.id === id ? { ...f, status: "error", error: "Submission failed" } : f));
      toast.error("Error submitting case. Please try again.");
    }
  }, [user]);

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    const newFiles = Array.from(files).map(file => ({
      id: Math.random().toString(36).substring(7),
      file,
      name: file.name,
      type: file.type,
      progress: 0,
      status: "pending" as const
    }));
    setUploadingFiles(prev => [...prev, ...newFiles]);
    newFiles.forEach(processFile);
  };

  const handlePasteSubmit = () => {
    if (!pastedText.trim()) return;
    const newFile: UploadingFile = {
      id: Math.random().toString(36).substring(7),
      name: "Text Submission",
      text: pastedText,
      type: "text/plain",
      progress: 0,
      status: "pending" as const
    };
    setUploadingFiles(prev => [...prev, newFile]);
    processFile(newFile);
    setPastedText("");
    setIsPasting(false);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 min-h-[400px]">
      {/* File Upload Area */}
      <div 
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => { e.preventDefault(); setIsDragging(false); handleFiles(e.dataTransfer.files); }}
        className={`flex flex-col items-center justify-center p-12 border-b md:border-b-0 md:border-r border-[#E2DDD6] transition-colors ${
          isDragging ? "bg-[#B45309]/5" : ""
        }`}
      >
        <label className="flex flex-col items-center cursor-pointer group">
          <div className="w-20 h-20 rounded-3xl bg-[#F8F1E3] flex items-center justify-center border-2 border-dashed border-[#E2DDD6] group-hover:border-[#B45309] group-hover:bg-white transition-all text-[#64748B] group-hover:text-[#B45309] mb-6">
            <UploadCloud className="h-10 w-10" />
          </div>
          <div className="text-center space-y-2">
            <h3 className="text-sm font-black text-[#1F2937] uppercase tracking-widest">Upload Documents</h3>
            <p className="text-[10px] font-bold text-[#64748B] uppercase tracking-[0.2em]">PDF, Word, or TXT (Max 20MB)</p>
          </div>
          <input type="file" className="hidden" multiple onChange={(e) => handleFiles(e.target.files)} />
        </label>
      </div>

      {/* Paste Area */}
      <div className="flex flex-col p-12 bg-[#FBFBFB]">
        {!isPasting ? (
          <button 
            onClick={() => setIsPasting(true)}
            className="flex flex-col items-center justify-center flex-1 space-y-6 group"
          >
            <div className="w-20 h-20 rounded-3xl bg-[#F8F1E3] flex items-center justify-center border-2 border-dashed border-[#E2DDD6] group-hover:border-[#B45309] group-hover:bg-white transition-all text-[#64748B] group-hover:text-[#B45309]">
              <Clipboard className="h-10 w-10" />
            </div>
            <div className="text-center space-y-2">
              <h3 className="text-sm font-black text-[#1F2937] uppercase tracking-widest">Paste Case Facts</h3>
              <p className="text-[10px] font-bold text-[#64748B] uppercase tracking-[0.2em]">Directly enter your case details</p>
            </div>
          </button>
        ) : (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col h-full space-y-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-widest text-[#B45309]">New Submission</span>
              <button onClick={() => setIsPasting(false)} className="text-[#64748B] hover:text-[#1F2937]">
                <X className="h-4 w-4" />
              </button>
            </div>
            <textarea
              autoFocus
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              placeholder="Describe your case here..."
              className="flex-1 min-h-[200px] bg-white border border-[#E2DDD6] rounded-2xl p-6 text-sm font-medium focus:ring-1 focus:ring-[#B45309] focus:border-[#B45309] outline-none transition-all placeholder:text-[#64748B]/30"
            />
            <Button 
              onClick={handlePasteSubmit}
              disabled={!pastedText.trim()}
              className="w-full h-12 bg-[#B45309] hover:bg-[#92400E] text-white rounded-xl font-black uppercase tracking-widest text-[10px] shadow-lg shadow-[#B45309]/20"
            >
              Submit Case Facts
            </Button>
          </motion.div>
        )}
      </div>

      {/* Status Overlay & Real-time Results */}
      <AnimatePresence>
        {(uploadingFiles.length > 0 || isAnalyzing || webhookResult) && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="md:col-span-2 border-t border-[#E2DDD6] p-8 space-y-8 bg-white/50 backdrop-blur-md"
          >
            {/* AI Results Section */}
            { (isAnalyzing || webhookResult) && (
              <div className="space-y-6">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#B45309]/10 flex items-center justify-center text-[#B45309]">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <h4 className="text-xs font-black uppercase tracking-[0.2em] text-[#1F2937]">Real-time AI Intelligence</h4>
                  {isAnalyzing && (
                    <div className="flex items-center gap-2 ml-auto">
                      <div className="w-4 h-4 border-2 border-[#B45309]/20 border-t-[#B45309] rounded-full animate-spin" />
                      <span className="text-[10px] font-bold text-[#B45309] uppercase tracking-widest animate-pulse">Analyzing Case...</span>
                    </div>
                  )}
                </div>

                {webhookResult ? (
                  <motion.div 
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="grid grid-cols-1 lg:grid-cols-3 gap-6"
                  >
                    <div className="lg:col-span-2 bg-[#F8F1E3]/30 p-6 rounded-3xl border border-[#E2DDD6] space-y-3">
                      <div className="flex items-center gap-2 text-[#64748B] mb-2">
                        <Brain className="h-4 w-4" />
                        <span className="text-[10px] font-black uppercase tracking-widest">Case Summary</span>
                      </div>
                      <p className="text-sm font-medium text-[#1F2937] leading-relaxed">
                        {webhookResult.summary}
                      </p>
                    </div>

                    <div className="space-y-4">
                      <div className="bg-white p-6 rounded-3xl border border-[#E2DDD6] shadow-sm space-y-3">
                        <div className="flex items-center gap-2 text-[#64748B]">
                          <Zap className="h-4 w-4" />
                          <span className="text-[10px] font-black uppercase tracking-widest">Priority Assessment</span>
                        </div>
                        <div className={`px-4 py-2 rounded-xl text-center text-xs font-black uppercase tracking-widest border ${
                          webhookResult.priority.toLowerCase().includes('high') 
                            ? "bg-rose-50 text-rose-600 border-rose-100" 
                            : "bg-emerald-50 text-emerald-600 border-emerald-100"
                        }`}>
                          {webhookResult.priority}
                        </div>
                      </div>

                      <div className="bg-[#1F2937] p-6 rounded-3xl border border-[#1F2937] text-white space-y-3 shadow-xl shadow-slate-900/10">
                        <div className="flex items-center gap-2 opacity-50">
                          <ShieldCheck className="h-4 w-4" />
                          <span className="text-[10px] font-black uppercase tracking-widest">Suggested Action</span>
                        </div>
                        <p className="text-xs font-bold leading-relaxed">
                          {webhookResult.suggested_action}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <div className="p-12 border-2 border-dashed border-[#E2DDD6] rounded-[2rem] flex flex-col items-center justify-center text-center opacity-40">
                    <div className="w-12 h-12 border-2 border-[#E2DDD6] border-t-[#B45309] rounded-full animate-spin mb-4" />
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#64748B]">Establishing Secure AI Connection...</p>
                  </div>
                )}
              </div>
            )}

              {pendingAnalysis && !isAnalyzing && !webhookResult && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="p-6 bg-[#B45309]/5 border border-[#B45309]/20 rounded-[2rem] flex flex-col items-center gap-4 text-center"
                >
                  <div className="w-12 h-12 rounded-2xl bg-[#B45309] flex items-center justify-center text-white shadow-lg shadow-[#B45309]/20">
                    <Sparkles className="h-6 w-6" />
                  </div>
                  <div className="space-y-1">
                    <h5 className="text-sm font-black text-[#1F2937] uppercase tracking-wider">Case Registered Successfully</h5>
                    <p className="text-[10px] font-bold text-[#64748B] uppercase tracking-widest">Your case is now in the judicial queue. Ready for real-time AI analysis?</p>
                  </div>
                  <Button 
                    onClick={() => triggerAnalysis(pendingAnalysis.caseId, pendingAnalysis.text)}
                    className="bg-[#B45309] hover:bg-[#92400E] text-white rounded-xl px-8 py-6 h-auto text-xs font-black uppercase tracking-[0.2em] shadow-xl shadow-[#B45309]/20 group transition-all"
                  >
                    Analyze Case
                    <Zap className="ml-2 h-4 w-4 group-hover:scale-110 transition-transform" />
                  </Button>
                </motion.div>
              )}

            <div className="space-y-4">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-[10px] font-black uppercase tracking-widest text-[#64748B]">Active Submissions</h4>
                <div className="flex gap-4">
                  {webhookResult && (
                    <button onClick={() => setWebhookResult(null)} className="text-[10px] font-black uppercase tracking-widest text-emerald-600 hover:text-emerald-700 transition-colors">Confirm Result</button>
                  )}
                  <button onClick={() => { setUploadingFiles([]); setPendingAnalysis(null); }} className="text-[10px] font-black uppercase tracking-widest text-[#64748B] hover:text-rose-500 transition-colors">Clear All</button>
                </div>
              </div>
              {uploadingFiles.map(f => (
                <div key={f.id} className="flex items-center gap-4 bg-white p-4 rounded-xl border border-[#E2DDD6] shadow-sm">
                  <div className="w-10 h-10 rounded-lg bg-[#F8F1E3] flex items-center justify-center text-[#B45309]">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <p className="text-[11px] font-bold text-[#1F2937] uppercase tracking-widest truncate">{f.name}</p>
                    <div className="w-full bg-[#F8F1E3] h-1.5 rounded-full mt-2 overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${f.progress}%` }}
                        className={`h-full ${f.status === 'completed' ? 'bg-emerald-500' : f.status === 'error' ? 'bg-rose-500' : 'bg-[#B45309]'}`}
                      />
                    </div>
                  </div>
                  {f.status === 'completed' ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                  ) : f.status === 'error' ? (
                    <AlertCircle className="h-5 w-5 text-rose-500" />
                  ) : (
                    <span className="text-[10px] font-black text-[#B45309]">{f.progress}%</span>
                  )}
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
