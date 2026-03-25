import React, { useState, useEffect } from "react";
import { Search, Filter, Calendar, X, ChevronDown } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export interface FilterState {
  search: string;
  priority: string;
  type: string;
  dateRange: { from: Date | null; to: Date | null };
}

interface CaseFiltersProps {
  onFilterChange: (filters: FilterState) => void;
  caseTypes: string[];
}

export default function CaseFilters({ onFilterChange, caseTypes }: CaseFiltersProps) {
  const [filters, setFilters] = useState<FilterState>({
    search: "",
    priority: "All",
    type: "All",
    dateRange: { from: null, to: null },
  });

  const [isFilterExpanded, setIsFilterExpanded] = useState(false);

  useEffect(() => {
    const handler = setTimeout(() => {
      onFilterChange(filters);
    }, 300);
    return () => clearTimeout(handler);
  }, [filters]);

  const priorities = ["All", "Very High", "High", "Medium", "Low"];

  const clearFilters = () => {
    setFilters({
      search: "",
      priority: "All",
      type: "All",
      dateRange: { from: null, to: null },
    });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row gap-0 items-stretch">
        {/* Search Bar */}
        <div className="relative flex-1 group w-full font-sans">
          <Search className="absolute left-6 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#64748B]/40 group-focus-within:text-[#B45309] transition-colors" />
          <input
            type="text"
            placeholder="Search Global Index..."
             value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            className="w-full bg-white border border-[#E2DDD6] py-4 pl-14 pr-6 text-xs font-medium focus:outline-none focus:border-[#B45309]/50 transition-all text-[#1F2937] placeholder:text-[#64748B]/40 uppercase tracking-[0.1em] rounded-l-2xl md:rounded-l-3xl"
          />
        </div>

        {/* Quick Filters Toggle */}
        <div className="flex items-stretch gap-0 w-full md:w-auto">
           <button
            onClick={() => setIsFilterExpanded(!isFilterExpanded)}
            className={`flex items-center gap-4 px-8 py-4 border border-l-0 border-[#E2DDD6] font-bold text-[9px] uppercase tracking-[0.2em] transition-all font-sans ${
              isFilterExpanded
                ? "bg-[#B45309] text-white border-[#B45309] rounded-r-2xl md:rounded-r-3xl"
                : "bg-white text-[#64748B] hover:text-[#B45309] hover:bg-[#F8F1E3] rounded-r-2xl md:rounded-r-3xl"
            }`}
          >
            <Filter className="h-3 w-3 opacity-40" />
            Parametric Controls
            <ChevronDown className={`h-3 w-3 transition-transform ${isFilterExpanded ? "rotate-180" : ""}`} />
          </button>
                    {(filters.search || filters.priority !== "All" || filters.type !== "All") && (
            <button
              onClick={clearFilters}
              className="ml-2 px-6 py-4 bg-white border border-[#E2DDD6] text-[#64748B] hover:text-rose-500 transition-all rounded-2xl"
              title="Reset System"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <AnimatePresence>
        {isFilterExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
             exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="bg-white border border-[#E2DDD6] p-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-12 transition-colors rounded-3xl mt-4 shadow-xl shadow-black/5 font-sans">
               {/* Priority Select */}
              <div className="space-y-4">
                <label className="text-[9px] font-bold text-[#64748B] uppercase tracking-[0.3em]">Vertical Priority</label>
                <div className="flex flex-wrap gap-0 border-t border-l border-[#E2DDD6]">
                  {priorities.map((p) => (
                     <button
                      key={p}
                      onClick={() => setFilters({ ...filters, priority: p })}
                      className={`px-5 py-3 text-[9px] font-bold uppercase tracking-widest border-r border-b border-[#E2DDD6] transition-all ${
                        filters.priority === p
                          ? "bg-[#B45309] text-white border-[#B45309]"
                          : "bg-transparent text-[#64748B] hover:bg-[#F8F1E3] hover:text-[#B45309]"
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

               {/* Case Type Select */}
              <div className="space-y-4">
                <label className="text-[9px] font-bold text-[#64748B] uppercase tracking-[0.3em]">Categorical Schema</label>
                <select
                  value={filters.type}
                  onChange={(e) => setFilters({ ...filters, type: e.target.value })}
                  className="w-full bg-[#F8F1E3]/30 border border-[#E2DDD6] px-6 py-3 text-[10px] uppercase font-bold tracking-widest focus:outline-none focus:border-[#B45309]/50 transition-all appearance-none cursor-pointer text-[#1F2937] rounded-xl"
                >
                  <option value="All">All Classifications</option>
                  {caseTypes.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

               {/* Date Simulation (placeholder for full picker) */}
              <div className="space-y-4">
                <label className="text-[9px] font-bold text-[#64748B] uppercase tracking-[0.3em]">Temporal Scope</label>
                <div className="flex items-center gap-4 bg-[#F8F1E3]/30 border border-[#E2DDD6] px-6 py-3 rounded-xl">
                  <Calendar className="h-3.5 w-3.5 text-[#B45309]/40" />
                  <span className="text-[10px] uppercase font-bold tracking-widest text-[#64748B] italic">Universal Timeline</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
