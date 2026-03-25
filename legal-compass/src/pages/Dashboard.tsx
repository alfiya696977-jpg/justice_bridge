import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { 
  Scale, 
  FileText, 
  AlertCircle, 
  Globe, 
  Handshake, 
  Clock,
  Plus,
  Bot,
  Sparkles
} from "lucide-react";
import { fetchCases } from "@/lib/api";
import FileUpload from "@/components/FileUpload";
import CaseTable from "@/components/CaseTable";
import StatsCard from "@/components/StatsCard";
import CaseDrawer from "@/components/CaseDrawer";
import CaseFilters, { FilterState } from "@/components/CaseFilters";
import BacklogSimulator from "@/components/BacklogSimulator";
import { motion } from "framer-motion";
import { useState, useMemo } from "react";

export default function Dashboard() {
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [filters, setFilters] = useState<FilterState>({
    search: "",
    priority: "All",
    type: "All",
    dateRange: { from: null, to: null },
  });

  const { data: cases = [], isLoading, refetch } = useQuery({
    queryKey: ["cases"],
    queryFn: fetchCases,
  });

  const filteredCases = useMemo(() => {
    return cases
      .filter((c) => {
        const matchesSearch = 
          !filters.search || 
          c.title.toLowerCase().includes(filters.search.toLowerCase()) || 
          c.id.toLowerCase().includes(filters.search.toLowerCase()) ||
          (c.summary && c.summary.toLowerCase().includes(filters.search.toLowerCase()));
        
        const matchesPriority = filters.priority === "All" || c.priority === filters.priority;
        const matchesType = filters.type === "All" || c.case_type === filters.type;
        
        let matchesDate = true;
        if (filters.dateRange.from && filters.dateRange.to) {
          const date = new Date(c.created_at);
          matchesDate = date >= filters.dateRange.from && date <= filters.dateRange.to;
        }

        return matchesSearch && matchesPriority && matchesType && matchesDate;
      })
      .sort((a, b) => (b.priority_score || 0) - (a.priority_score || 0));
  }, [cases, filters]);

  const selectedCase = cases.find(c => c.id === selectedCaseId) || null;
  const caseTypes = Array.from(new Set(cases.map((c) => c.case_type).filter(Boolean))) as string[];

  const vHighCases = cases.filter((c) => c.priority === "Very High");
  const highCases = cases.filter((c) => c.priority === "High");
  const odrCases = cases.filter((c) => 
    c.case_type?.toLowerCase().includes("odr") || 
    c.case_type?.toLowerCase().includes("online")
  );
  const mediationCases = cases.filter((c) => 
    c.case_type?.toLowerCase().includes("mediation")
  );
  const lowCases = cases.filter((c) => c.priority === "Low");
  const backlogPercent = cases.length > 0
    ? Math.round((lowCases.length / cases.length) * 100)
    : 0;
  const avgWin = cases.length > 0
    ? Math.round(cases.reduce((s, c) => s + (c.win_probability ?? 0), 0) / cases.length)
    : 0;

  return (
    <div className="min-h-screen relative bg-[#F8F1E3]">

      {/* Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#E2DDD6]/50">
        <div className="max-w-7xl mx-auto px-8 py-5 flex items-center justify-between">
          <div className="flex items-center gap-10">
            <h1 className="text-lg font-sans font-bold tracking-tight flex items-center gap-3 text-[#1F2937]">
              <Scale className="h-5 w-5 text-[#B45309]" />
              JUSTICE BRIDGE
              <span className="text-[9px] font-bold px-2 py-0.5 rounded-full ml-1 text-[#B45309] bg-[#B45309]/10 border border-[#B45309]/20">4.0</span>
            </h1>
          </div>
          <div className="flex items-center gap-8">
            <div className="hidden md:flex items-center gap-6 text-[10px] tracking-widest uppercase">
              <div className="flex flex-col items-end text-[#64748B]">
                <span>Success Rate</span>
                <span className="font-bold text-[#B45309]">{avgWin}% Avg</span>
              </div>
              <div className="h-6 w-px bg-[#E2DDD6]" />
            </div>
            <Link
              to="/agent"
              className="btn-premium group flex items-center gap-2.5"
            >
              <Sparkles className="h-3.5 w-3.5 group-hover:rotate-12 transition-transform" />
              <span>AI Analyst</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-8 py-14 space-y-16 relative z-10">
        {/* Hero Section */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-3"
        >
          <h2 className="text-5xl font-sans font-bold tracking-tight text-[#1F2937]">
            Case Intelligence
          </h2>
          <div className="gold-line w-24 mt-4 bg-[#B45309]" />
          <p className="text-sm uppercase tracking-[0.15em] mt-4 text-[#64748B]">
            Strategic monitoring & legal proceeding management
          </p>
        </motion.div>

        {/* Stats Grid */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4"
        >
          <StatsCard 
            label="Total Cases" 
            value={cases.length} 
            icon={FileText} 
            isGold={true}
          />
          <StatsCard
            label="Urgent Priority"
            value={vHighCases.length + highCases.length}
            icon={AlertCircle}
            trend={{ value: 12, isPositive: true }}
            description="High Priority"
            isGold={true}
          />
          <StatsCard
            label="ODR Cases"
            value={odrCases.length}
            icon={Globe}
          />
          <StatsCard
            label="Mediation"
            value={mediationCases.length}
            icon={Handshake}
          />
          <StatsCard
            label="Backlog"
            value={`${backlogPercent}%`}
            icon={Clock}
            description="Low Priority"
          />
        </motion.div>

        {/* Import Section */}
        <motion.section 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="glass-card p-10"
        >
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-[10px] font-bold uppercase tracking-[0.4em] flex items-center gap-4 text-[#64748B]">
              <Plus className="h-3 w-3 text-[#B45309]" />
              Import System
            </h3>
          </div>
          <FileUpload onAnalysisComplete={() => refetch()} />
        </motion.section>

        {/* Backlog */}
        <motion.section
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          <BacklogSimulator totalCases={cases.length} />
        </motion.section>

        {/* Cases */}
        {isLoading ? (
          <div className="space-y-8">
            <div className="h-12 w-full shimmer rounded-xl" />
            <div className="h-96 w-full shimmer rounded-xl" />
          </div>
        ) : cases.length === 0 ? (
          <div className="text-center py-32 glass-card">
            <div className="mx-auto w-16 h-16 rounded-xl flex items-center justify-center mb-6 bg-[#B45309]/5 border border-[#E2DDD6]">
              <FileText className="h-6 w-6 text-[#B45309]" />
            </div>
            <h3 className="text-sm font-sans font-bold uppercase tracking-widest mb-2 text-[#4A453E]">No active cases</h3>
            <p className="text-xs max-w-xs mx-auto tracking-wide text-[#64748B]">
              Initiate by uploading legal documentation for AI-augmented discovery.
            </p>
          </div>
        ) : (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="space-y-8"
          >
             <div className="flex items-center justify-between pb-4 border-b border-[#E2DDD6]">
                <h3 className="text-[10px] font-bold uppercase tracking-[0.5em] text-[#64748B]">
                   Case Archive
                </h3>
                <div className="text-[10px] font-medium tracking-tighter text-[#64748B]">
                   <span className="text-[#B45309]">{filteredCases.length}</span> Items
                </div>
             </div>
             
             <div className="mb-8">
               <CaseFilters onFilterChange={setFilters} caseTypes={caseTypes} />
             </div>

             <CaseTable 
               cases={filteredCases} 
               onSelectCase={(id) => setSelectedCaseId(id)} 
             />
          </motion.div>
        )}
      </main>

      <CaseDrawer 
        isOpen={!!selectedCaseId} 
        onClose={() => setSelectedCaseId(null)} 
        caseData={selectedCase} 
      />
    </div>
  );
}
