import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Gavel, 
  Handshake, 
  Globe, 
  CheckCircle, 
  AlertCircle,
  X,
  Loader2,
  ChevronUp
} from "lucide-react";
import { 
  updateCaseStatus, 
  generateLegalNotice, 
  triggerNoticeWebhook,
  fetchCaseById
} from "@/lib/api";
import { toast } from "react-hot-toast";
import { Send, Mail } from "lucide-react";

interface DecisionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (comment: string) => void;
  title: string;
  icon: any;
  color: string;
  isSubmitting: boolean;
}

const DecisionModal = ({ isOpen, onClose, onConfirm, title, icon: Icon, color, isSubmitting }: DecisionModalProps) => {
  const [comment, setComment] = useState("");

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#F8F1E3]/80 backdrop-blur-sm transition-colors"
          />
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden border border-[#E2DDD6] transition-colors"
          >
            <div className={`p-6 flex items-center gap-4 border-b border-[#E2DDD6] bg-[#B45309]/5 transition-colors`}>
              <div className={`p-3 rounded-2xl bg-white shadow-sm transition-colors ${color}`}>
                <Icon className="h-6 w-6" />
              </div>
              <h3 className="text-xl font-bold text-[#1F2937] font-sans">{title}</h3>
              <button onClick={onClose} className="ml-auto p-2 hover:bg-[#F8F1E3] rounded-full transition-colors">
                <X className="h-5 w-5 text-[#64748B]" />
              </button>
            </div>
            
            <div className="p-6 space-y-4">
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-[#64748B] uppercase tracking-widest pl-1">Decision Reasoning (Optional)</label>
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Provide context for this decision..."
                  className="w-full h-32 bg-[#F8F1E3]/50 border border-[#E2DDD6] rounded-2xl p-4 text-sm focus:outline-none focus:ring-2 focus:ring-[#B45309]/10 transition-all resize-none text-[#1F2937] placeholder:text-[#64748B]/60 font-sans"
                />
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={onClose}
                  disabled={isSubmitting}
                  className="flex-1 px-6 py-4 rounded-xl font-bold text-[#64748B] hover:bg-[#F8F1E3] transition-colors font-sans"
                >
                  Cancel
                </button>
                <button
                  onClick={() => onConfirm(comment)}
                  disabled={isSubmitting}
                  className={`flex-1 px-6 py-4 rounded-xl font-bold text-white shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2 bg-[#B45309] hover:bg-[#92400E] font-sans`}
                >
                  {isSubmitting ? <Loader2 className="h-5 w-5 animate-spin" /> : "Confirm Decision"}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

interface NoticeAutomationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (email: string) => void;
  isSubmitting: boolean;
}

const NoticeAutomationModal = ({ isOpen, onClose, onConfirm, isSubmitting }: NoticeAutomationModalProps) => {
  const [email, setEmail] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email) onConfirm(email);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#F8F1E3]/80 backdrop-blur-sm"
          />
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            className="relative w-full max-w-md bg-card rounded-3xl shadow-2xl overflow-hidden border border-border"
          >
            <div className="p-6 flex items-center gap-4 border-b border-[#E2DDD6] bg-[#1F2937] text-white">
              <div className="p-3 rounded-2xl bg-white/10 shadow-sm">
                <Mail className="h-6 w-6" />
              </div>
              <h3 className="text-xl font-bold font-sans">Send Legal Notice</h3>
              <button onClick={onClose} className="ml-auto p-2 hover:bg-white/10 rounded-full">
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-[#64748B] uppercase tracking-widest pl-1 font-sans">Recipient Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. defendant@example.com"
                  className="w-full bg-[#F8F1E3]/50 border border-[#E2DDD6] rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#B45309]/20 transition-all text-[#1F2937] placeholder:text-[#64748B]/60 font-sans"
                />
                <p className="text-[10px] text-[#64748B] pl-1 italic font-sans">Notice will be generated by AI and sent via n8n automation.</p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSubmitting}
                  className="flex-1 px-6 py-4 rounded-xl font-bold text-[#64748B] hover:bg-[#F8F1E3] transition-colors font-sans"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !email}
                  className="flex-1 px-6 py-4 rounded-xl font-bold text-white bg-[#B45309] hover:bg-[#92400E] shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2 font-sans"
                >
                  {isSubmitting ? <Loader2 className="h-5 w-5 animate-spin" /> : "Send Notice"}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

interface DecisionBarProps {
  caseId: string;
  currentStatus: string;
  onUpdate: () => void;
}

export default function DecisionBar({ caseId, currentStatus, onUpdate }: DecisionBarProps) {
  const [modalMode, setModalMode] = useState<{ type: string; title: string; icon: any; color: string } | null>(null);
  const [isNoticeModalOpen, setIsNoticeModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGeneratingNotice, setIsGeneratingNotice] = useState(false);

  const decisions = [
    { type: "Sent to Court", title: "Apply to Court", icon: Gavel, color: "text-[#B45309]", bg: "hover:bg-[#B45309]/5" },
    { type: "Sent to Mediation", title: "Mediation Path", icon: Handshake, color: "text-[#D97706]", bg: "hover:bg-[#D97706]/5" },
    { type: "Sent to ODR", title: "Digital ODR", icon: Globe, color: "text-[#B45309]", bg: "hover:bg-[#B45309]/5" },
    { type: "Reviewed", title: "Mark Reviewed", icon: CheckCircle, color: "text-emerald-700", bg: "hover:bg-emerald-50" },
  ];

  const handleDecision = async (comment: string) => {
    if (!modalMode) return;
    setIsSubmitting(true);
    try {
      await updateCaseStatus(caseId, modalMode.type, comment);
      toast.success(`Case transitioned to: ${modalMode.type}`);
      setModalMode(null);
      onUpdate();
    } catch (err) {
      toast.error("Failed to update case status");
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendNotice = async (email: string) => {
    setIsGeneratingNotice(true);
    try {
      // 1. Fetch case data for context
      const caseData = await fetchCaseById(caseId);
      
      // 2. Generate notice via AI
      const noticeText = await generateLegalNotice(caseId);
      
      // 3. Trigger webhook
      await triggerNoticeWebhook(caseData, noticeText, email);
      
      // 4. Update status
      await updateCaseStatus(caseId, "Notice Sent", `Legal notice generated by AI and sent to ${email} via automated workflow.`);
      
      toast.success("Legal Notice Sent Successfully");
      setIsNoticeModalOpen(false);
      onUpdate();
    } catch (err) {
      toast.error("Notice Automation Failed");
      console.error(err);
    } finally {
      setIsGeneratingNotice(false);
    }
  };

  return (
    <>
      <div className="fixed bottom-0 left-0 right-0 z-[40] px-6 pb-8 pointer-events-none">
        <motion.div
          initial={{ y: 100 }}
          animate={{ y: 0 }}
          className="max-w-4xl mx-auto bg-white/80 backdrop-blur-xl border border-[#E2DDD6]/50 shadow-xl rounded-3xl p-3 flex items-center justify-between pointer-events-auto transition-all"
        >
          <div className="px-4 border-r border-[#E2DDD6] hidden sm:block">
            <p className="text-[10px] font-bold text-[#64748B] uppercase tracking-[0.2em] mb-1 font-sans">Current State</p>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-[#B45309] animate-pulse" />
              <span className="text-sm font-bold text-[#1F2937] font-sans">{currentStatus || "Pending"}</span>
            </div>
          </div>

          <div className="flex flex-1 items-center justify-around sm:justify-end gap-2 px-2">
            {/* Send Legal Notice Action */}
            <button
               onClick={() => setIsNoticeModalOpen(true)}
               disabled={isGeneratingNotice || currentStatus === "Notice Sent"}
               className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#B45309] text-white transition-all active:scale-95 disabled:opacity-30 disabled:pointer-events-none group shadow-lg shadow-[#B45309]/10 font-sans"
            >
              {isGeneratingNotice ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              )}
              <span className="text-xs font-black uppercase tracking-widest">
                {isGeneratingNotice ? "Generating..." : "Send Legal Notice"}
              </span>
            </button>

            <div className="h-8 w-[1px] bg-[#E2DDD6] mx-2" />

            {decisions.map((d) => (
              <button
                key={d.type}
                disabled={currentStatus === d.type}
                onClick={() => setModalMode(d)}
                className={`flex items-center gap-2 px-4 py-3 rounded-2xl transition-all active:scale-95 disabled:opacity-30 disabled:pointer-events-none group ${d.color} ${d.bg}`}
              >
                <d.icon className="h-4 w-4 transition-transform group-hover:rotate-12" />
                <span className="text-xs font-bold hidden md:inline">{d.title}</span>
              </button>
            ))}
          </div>

          <div className="pl-4 pr-2 border-l border-[#E2DDD6]">
             <div className="w-10 h-10 rounded-2xl bg-[#1F2937] text-white flex items-center justify-center shadow-lg transition-colors">
                <ChevronUp className="h-5 w-5" />
             </div>
          </div>
        </motion.div>
      </div>

      <DecisionModal
        isOpen={!!modalMode}
        onClose={() => setModalMode(null)}
        onConfirm={handleDecision}
        title={modalMode?.title || ""}
        icon={modalMode?.icon || AlertCircle}
        color={modalMode?.color || "text-slate-600"}
        isSubmitting={isSubmitting}
      />
      <NoticeAutomationModal
        isOpen={isNoticeModalOpen}
        onClose={() => setIsNoticeModalOpen(false)}
        onConfirm={handleSendNotice}
        isSubmitting={isGeneratingNotice}
      />
    </>
  );
}
