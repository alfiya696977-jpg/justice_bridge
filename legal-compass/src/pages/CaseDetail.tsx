import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { 
  ArrowLeft, 
  Shield, 
  TrendingUp, 
  Calendar, 
  Trash2, 
  Bot, 
  FileEdit,
  FileText,
  Gavel,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  Scale
} from "lucide-react";
import { motion } from "framer-motion";
import { fetchCaseById, fetchEvidenceByCaseId, deleteCase } from "@/lib/api";
import { supabase } from "@/integrations/supabase/client";
import DecisionBar from "@/components/DecisionBar";
import { toast } from "react-hot-toast";
import { 
  ResponsiveContainer, 
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis
} from "recharts";
import EvidenceViewer from "@/components/EvidenceViewer";
import type { Evidence } from "@/lib/api";

export default function CaseDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [selectedEvidence, setSelectedEvidence] = useState<Evidence | null>(null);

  const { data: caseData, isLoading: caseLoading, refetch } = useQuery({
    queryKey: ["case", id],
    queryFn: () => fetchCaseById(id!),
    enabled: !!id,
  });

  const { data: evidence = [] } = useQuery({
    queryKey: ["evidence", id],
    queryFn: () => fetchEvidenceByCaseId(id!),
    enabled: !!id,
  });

  const handleDelete = async () => {
    if (!id) return;
    try {
      await deleteCase(id);
      toast.success("Case deleted");
      navigate("/");
    } catch {
      toast.error("Failed to delete case");
    }
  };

      <div className="min-h-screen flex items-center justify-center bg-[#F8F1E3]">
        <div className="shimmer w-64 h-8 rounded-xl" />
      </div>

  if (!caseData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F1E3]">
        <p className="text-[#64748B]">Case not found</p>
      </div>
    );
  }

  const history = Array.isArray(caseData.decision_history) ? (caseData.decision_history as any[]) : [];
  const legalSections = Array.isArray(caseData.legal_sections) ? (caseData.legal_sections as any[]) : [];
  const evidenceList = Array.isArray(caseData.evidence_list) ? (caseData.evidence_list as any[]) : [];
  const timeline = Array.isArray(caseData.timeline) ? (caseData.timeline as any[]) : [];
  const reasoningSteps = Array.isArray(caseData.step_by_step_reasoning) ? (caseData.step_by_step_reasoning as any[]) : [];
  const recommendation = caseData.recommendation as any;
  const factorWeights = caseData.factor_weights as any;
  const winBreakdown = caseData.win_probability_breakdown as any;

  const handleStatusUpdate = async (newStatus: string, comment: string) => {
    if (!id || !caseData) return;
    const newHistory = [...history, { status: newStatus, timestamp: new Date().toISOString(), comment }];
    try {
      const { error } = await supabase
        .from("cases")
        .update({ status: newStatus, decision_history: newHistory as any })
        .eq("id", id);
      if (error) throw error;
      toast.success(`Case marked as ${newStatus}`);
      refetch();
    } catch (err) {
      toast.error("Failed to update status");
    }
  };

  const generateDoc = (type: string) => {
    toast(`Generating ${type} draft...`, { icon: '📄', duration: 2000 });
    setTimeout(() => {
      navigate(`/agent?caseId=${id}&mode=draft&type=${type.toLowerCase()}`);
    }, 1000);
  };

  return (
    <div className="min-h-screen relative pb-24 bg-[#F8F1E3]">

      {/* Header */}
      <header className="sticky top-0 z-20 bg-white border-b border-[#E2DDD6]/50">
        <div className="max-w-7xl mx-auto px-8 py-5 flex items-center justify-between">
          <button onClick={() => navigate("/")} className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.3em] transition-colors group text-[#64748B] hover:text-[#B45309]">
            <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" />
            Archive
          </button>

          <div className="flex items-center gap-6">
             <div className="px-4 py-1.5 rounded-full text-[9px] font-bold uppercase tracking-[0.2em] bg-[#B45309]/10 text-[#B45309] border border-[#B45309]/20">
               {caseData.status || "Evaluating"}
             </div>
             <div className="flex items-center gap-4">
              <button
                onClick={() => navigate(`/agent?caseId=${id}&mode=draft`)}
                className="btn-glass flex items-center gap-2"
              >
                <FileEdit className="h-3 w-3" />
                Draft
              </button>
              <button
                onClick={() => navigate(`/agent?caseId=${id}`)}
                className="btn-premium flex items-center gap-2"
              >
                <Bot className="h-3 w-3" />
                Intelligence
              </button>
              <button onClick={handleDelete} className="p-2 rounded-lg transition-colors text-[#64748B] hover:text-[#C0392B]">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <motion.main
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="max-w-7xl mx-auto px-8 py-14 space-y-16 relative z-10"
      >
        {/* Title Hero Section */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-12">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 max-w-4xl">
            <div className="flex flex-wrap items-center gap-4">
              <span className="text-[9px] font-bold uppercase tracking-[0.3em] px-3 py-1.5 rounded-full bg-[#1F2937]/5 text-[#64748B] border border-[#E2DDD6]">
                {caseData.priority || "Normal"} Priority
              </span>
              <span className="text-[9px] font-bold uppercase tracking-[0.3em] px-3 py-1.5 rounded-full bg-[#1F2937]/5 text-[#64748B] border border-[#E2DDD6]">
                {caseData.case_type || "General"}
              </span>
              <div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.3em] px-3 py-1.5 rounded-full bg-[#1F2937]/5 text-[#64748B] border border-[#E2DDD6]">
                <Calendar className="h-3 w-3 opacity-50" />
                {new Date(caseData.created_at || "").toLocaleDateString()}
              </div>
            </div>
            <h1 className="text-5xl md:text-6xl font-sans font-bold tracking-tight leading-[1.05] text-[#1F2937]">
              {caseData.title}
            </h1>
            <div className="gold-line w-20 mt-2" />
          </motion.div>
          
          {/* Key Metrics */}
          <div className="flex gap-4">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }} className="glass-card p-8 min-w-[160px] text-center">
               <div className="text-[9px] font-bold uppercase tracking-[0.3em] mb-3 text-[#64748B]">Criticality</div>
               <div className="text-4xl font-sans font-bold tabular-nums text-[#B45309]">{caseData.priority_score || 0}%</div>
            </motion.div>
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.15 }} className="glass-card p-8 min-w-[160px] text-center">
               <div className="text-[9px] font-bold uppercase tracking-[0.3em] mb-3 text-[#64748B]">Veracity</div>
               <div className="text-4xl font-sans font-bold tabular-nums text-[#1F2937]">{caseData.win_probability || 0}%</div>
            </motion.div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
           {/* Primary Content */}
           <div className="lg:col-span-2 space-y-10">
              {/* AI Strategic Recommendation */}
              {recommendation && (
                <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="space-y-6">
                  <div className="flex items-center gap-4">
                    <Sparkles className="h-4 w-4 text-[#B45309]" />
                    <h2 className="text-[10px] font-bold uppercase tracking-[0.5em] text-[#64748B]">Strategic Determination</h2>
                    <div className="flex-1 h-px bg-[#E2DDD6]" />
                  </div>
                  <div className="glass-card p-10 relative overflow-hidden border-[#B45309]/20">
                    <div className="absolute top-0 right-0 p-10 opacity-[0.03] pointer-events-none">
                       <Gavel className="w-48 h-48 text-[#B45309]" />
                    </div>
                    
                    <div className="relative z-10 space-y-10">
                        <div className="flex flex-col md:flex-row md:items-start justify-between gap-8">
                          <div className="space-y-3">
                             <span className="text-[9px] font-bold uppercase tracking-[0.3em] block text-[#64748B]">Proposed Protocol</span>
                             <h3 className="text-3xl font-sans font-bold tracking-tight text-[#1F2937]">{recommendation.action}</h3>
                          </div>
                          <div className="glass-card p-6 min-w-[140px] text-center">
                             <div className="text-3xl font-sans font-bold tabular-nums text-[#B45309]">{recommendation.confidence || 0}%</div>
                             <div className="text-[9px] font-bold uppercase tracking-[0.3em] mt-2 text-[#64748B]">Precision</div>
                          </div>
                       </div>

                       <div className="p-8 rounded-lg bg-[#B45309]/5 border border-[#B45309]/10">
                          <p className="text-base font-light leading-relaxed italic pl-6 text-[#64748B] border-l-2 border-[#B45309]">
                            "{recommendation.reasoning}"
                          </p>
                       </div>

                       <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                          <button onClick={() => generateDoc("Notice")} className="btn-glass flex flex-col items-center gap-3 py-5">
                             <FileText className="h-4 w-4 opacity-60" />
                             Notice
                          </button>
                          <button onClick={() => generateDoc("FIR")} className="btn-glass flex flex-col items-center gap-3 py-5">
                             <Shield className="h-4 w-4 opacity-60" />
                             FIR
                          </button>
                          <button onClick={() => handleStatusUpdate("Sent to Mediation", "Mediation recommendation.")} className="btn-glass flex flex-col items-center gap-3 py-5">
                             <TrendingUp className="h-4 w-4 opacity-60" />
                             Mediate
                          </button>
                          <button onClick={() => handleStatusUpdate("Action Taken", "Finalized.")} className="btn-premium flex flex-col items-center gap-3 py-5">
                             <CheckCircle2 className="h-4 w-4" />
                             Execute
                          </button>
                       </div>
                    </div>
                  </div>
                </motion.section>
              )}

              {/* Legal Sections */}
              {legalSections.length > 0 && (
                <section className="space-y-6">
                  <div className="flex items-center gap-4">
                    <Scale className="h-4 w-4 text-[#B45309]" />
                    <h2 className="text-[10px] font-bold uppercase tracking-[0.5em] text-[#64748B]">Statutory Mapping</h2>
                    <div className="flex-1 h-px bg-[#E2DDD6]" />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {legalSections.map((law: any, i: number) => (
                      <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="glass-card p-8">
                        <div className="flex items-center justify-between mb-5">
                           <span className="px-3 py-1 rounded-full text-[9px] font-bold uppercase tracking-[0.2em] bg-[#B45309]/10 text-[#B45309] border border-[#B45309]/15">{law.section}</span>
                           <span className="text-[9px] font-bold uppercase tracking-[0.3em] text-[#64748B]">{law.act}</span>
                        </div>
                        <p className="text-xs font-light leading-relaxed text-[#64748B] font-sans">{law.explanation}</p>
                      </motion.div>
                    ))}
                  </div>
                </section>
              )}

              {/* Timeline */}
              {timeline.length > 0 && (
                <section className="space-y-6">
                  <div className="flex items-center gap-4">
                    <Calendar className="h-4 w-4 text-[#B45309]" />
                    <h2 className="text-[10px] font-bold uppercase tracking-[0.5em] text-[#64748B]">Temporal Audit</h2>
                    <div className="flex-1 h-px bg-[#E2DDD6]" />
                  </div>
                   <div className="relative pl-10 space-y-0">
                    <div className="absolute left-0 top-4 bottom-4 w-px bg-gradient-to-b from-[#B45309] to-transparent" />
                    {timeline.map((item: any, i: number) => (
                      <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }} className="relative pb-12 last:pb-0">
                        <div className="absolute -left-[13.5px] top-3 w-3 h-3 rounded-full bg-[#F8F1E3] border-2 border-[#B45309]" />
                        <div className="glass-card p-6 ml-4">
                           <span className="text-[9px] font-bold uppercase tracking-[0.3em] tabular-nums text-[#B45309]">{item.date}</span>
                           <p className="text-sm font-light leading-relaxed mt-2 text-[#64748B] font-sans">{item.event}</p>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </section>
              )}

              {/* Reasoning Steps */}
              {reasoningSteps.length > 0 && (
                <section className="space-y-6">
                  <div className="flex items-center gap-4">
                    <Bot className="h-4 w-4 text-[#B45309]" />
                    <h2 className="text-[10px] font-bold uppercase tracking-[0.5em] text-[#64748B]">Logic Trace</h2>
                    <div className="flex-1 h-px bg-[#E2DDD6]" />
                  </div>
                   <div className="space-y-4">
                    {reasoningSteps.map((step: any, i: number) => (
                      <motion.div key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.05 }} className="glass-card flex flex-col md:flex-row overflow-hidden font-sans">
                         <div className="p-8 md:w-1/3 flex flex-col justify-start border-r border-[#E2DDD6]">
                            <span className="text-[9px] font-bold uppercase tracking-[0.3em] mb-3 text-[#B45309]">Phase {i + 1}</span>
                            <h4 className="text-sm font-bold uppercase tracking-wider text-[#1F2937]">{step.step}</h4>
                         </div>
                         <div className="p-8 md:w-2/3 space-y-6">
                            <div className="space-y-2">
                               <span className="text-[9px] font-bold uppercase tracking-[0.3em] text-[#64748B]">Observation</span>
                               <p className="text-xs font-light leading-relaxed text-[#64748B]">{step.observation}</p>
                            </div>
                            <div className="pt-5 space-y-2 border-t border-[#E2DDD6]">
                               <span className="text-[9px] font-bold uppercase tracking-[0.3em] text-[#B45309]">Inference</span>
                               <p className="text-sm font-light leading-relaxed text-[#1F2937]">{step.conclusion}</p>
                            </div>
                         </div>
                      </motion.div>
                    ))}
                  </div>
                </section>
              )}
           </div>

           {/* Sidebar */}
           <div className="space-y-8">
               {/* Risk Radar */}
               {factorWeights && (
                 <section className="space-y-4 font-sans">
                   <h3 className="text-[9px] font-bold uppercase tracking-[0.3em] pl-1 text-[#64748B]">Risk Architecture</h3>
                   <div className="glass-card p-6 overflow-hidden">
                      <div className="h-[200px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <RadarChart cx="50%" cy="50%" outerRadius="70%" data={[
                            { subject: 'Violence', A: factorWeights.violence || 0 },
                            { subject: 'Fraud', A: factorWeights.fraud || 0 },
                            { subject: 'Damage', A: factorWeights.damage || 0 },
                            { subject: 'Urgency', A: factorWeights.urgency || 0 },
                          ]}>
                            <PolarGrid stroke="rgba(31,41,55,0.08)" />
                            <PolarAngleAxis dataKey="subject" tick={{ fill: '#64748B', fontSize: 9, fontWeight: 700 }} />
                            <Radar name="Risk" dataKey="A" stroke="#B45309" fill="#B45309" fillOpacity={0.1} />
                          </RadarChart>
                        </ResponsiveContainer>
                      </div>
                      {/* Factor Grid */}
                      <div className="grid grid-cols-2 gap-2 mt-6">
                        {Object.entries(factorWeights || {}).map(([key, val]: [string, any], i) => (
                          <div key={i} className="p-4 rounded-lg text-center bg-[#1F2937]/2">
                            <div className="text-[8px] font-bold uppercase tracking-[0.2em] mb-1 text-[#64748B]">{key}</div>
                            <div className="text-xl font-sans font-bold tabular-nums text-[#1F2937]">{val}%</div>
                          </div>
                        ))}
                      </div>
                   </div>
                 </section>
               )}

              {/* Win Probability */}
              <section className="space-y-4 font-sans">
                 <h3 className="text-[9px] font-bold uppercase tracking-[0.3em] pl-1 text-[#64748B]">Veracity Audit</h3>
                 <div className="glass-card p-8 flex flex-col items-center">
                    <div className="relative w-36 h-36 flex items-center justify-center my-4">
                       <svg className="w-full h-full transform -rotate-90">
                          <circle cx="72" cy="72" r="68" stroke="rgba(31,41,55,0.06)" strokeWidth="2" fill="transparent" />
                          <motion.circle 
                            cx="72" cy="72" r="68" strokeWidth="2" fill="transparent"
                            stroke="#B45309"
                            strokeDasharray={427}
                            initial={{ strokeDashoffset: 427 }}
                            animate={{ strokeDashoffset: 427 - (427 * (caseData.win_probability || 0)) / 100 }}
                            transition={{ duration: 1.5, ease: "easeOut" }}
                          />
                       </svg>
                       <div className="absolute inset-0 flex flex-col items-center justify-center">
                          <span className="text-3xl font-sans font-bold tabular-nums text-[#B45309]">{caseData.win_probability || 0}%</span>
                          <span className="text-[8px] font-bold uppercase tracking-[0.3em] mt-1 text-[#64748B]">Correlation</span>
                       </div>
                    </div>
                    
                    {winBreakdown && (
                      <div className="w-full space-y-5 pt-6 mt-4 border-t border-[#E2DDD6]">
                        {[
                          { label: "Evidence", val: winBreakdown.evidence || 0 },
                          { label: "Legal", val: winBreakdown.legal || 0 },
                          { label: "Docs", val: winBreakdown.documentation || 0 }
                        ].map((item, i) => (
                          <div key={i} className="space-y-2">
                             <div className="flex justify-between text-[8px] font-bold uppercase tracking-[0.2em] text-[#64748B]">
                                <span>{item.label}</span>
                                <span>{item.val}%</span>
                             </div>
                              <div className="h-[3px] rounded-full overflow-hidden bg-[#1F2937]/6">
                                <motion.div 
                                  initial={{ width: 0 }}
                                  animate={{ width: `${item.val}%` }}
                                  className="h-full rounded-full bg-[#B45309]"
                                />
                             </div>
                          </div>
                        ))}
                      </div>
                    )}
                 </div>
               </section>

               {/* Exhibits */}
               {evidence.length > 0 && (
                 <section className="space-y-4 font-sans">
                   <h3 className="text-[9px] font-bold uppercase tracking-[0.3em] pl-1 text-[#64748B]">Exhibits ({evidence.length})</h3>
                   <div className="space-y-2">
                     {evidence.map((item) => (
                       <button key={item.id} onClick={() => setSelectedEvidence(item)} className="glass-card w-full p-5 text-left group flex items-center gap-4">
                         <div className="w-9 h-9 rounded-lg flex items-center justify-center transition-colors bg-[#B45309]/6 border border-[#E2DDD6]">
                           <FileText className="h-4 w-4 text-[#B45309]" />
                         </div>
                         <div className="flex-1 min-w-0">
                           <p className="text-[10px] font-bold uppercase tracking-wider truncate text-[#1F2937]">{item.description}</p>
                           <p className="text-[8px] font-bold uppercase tracking-[0.15em] mt-0.5 text-[#64748B]">DOC • {new Date(item.created_at).toLocaleDateString()}</p>
                         </div>
                       </button>
                     ))}
                   </div>
                 </section>
               )}
            </div>
        </div>
      </motion.main>

      <DecisionBar 
        caseId={id || ""} 
        currentStatus={caseData.status || "Pending"} 
        onUpdate={() => refetch()} 
      />

      <EvidenceViewer 
        isOpen={!!selectedEvidence}
        onClose={() => setSelectedEvidence(null)}
        filePath={selectedEvidence?.file_path || ""}
        fileType={selectedEvidence?.file_type || ""}
        fileName={selectedEvidence?.description || "Exhibit"}
      />
    </div>
  );
}
