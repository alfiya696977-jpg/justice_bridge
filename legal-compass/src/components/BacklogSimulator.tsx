import { useState, useMemo } from "react";
import { Slider } from "@/components/ui/slider";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Legend,
  Cell
} from "recharts";
import { Clock, Zap, TrendingDown, Scale } from "lucide-react";
import { motion } from "framer-motion";

interface BacklogSimulatorProps {
  totalCases: number;
}

export default function BacklogSimulator({ totalCases }: BacklogSimulatorProps) {
  const [odrPercent, setOdrPercent] = useState([10]);
  const [mediationPercent, setMediationPercent] = useState([15]);

  const stats = useMemo(() => {
    const total = totalCases || 100; // Use 100 as fallback for demo
    const odr = Math.round((total * odrPercent[0]) / 100);
    const mediation = Math.round((total * mediationPercent[0]) / 100);
    const court = total - odr - mediation;
    
    // Time saving heuristics (days saved compared to traditional court)
    // Court: 360 days avg
    // Mediation: 60 days avg (saves 300)
    // ODR: 15 days avg (saves 345)
    const timeSaved = (odr * 345) + (mediation * 300);
    const monthsSaved = Math.round(timeSaved / 30);

    return { total, odr, mediation, court, timeSaved, monthsSaved };
  }, [totalCases, odrPercent, mediationPercent]);

  const chartData = [
    { name: "Current State", Court: stats.total, ODR: 0, Mediation: 0 },
    { name: "Simulated State", Court: stats.court, ODR: stats.odr, Mediation: stats.mediation }
  ];

  return (
    <Card className="border-[#E2DDD6] overflow-hidden rounded-lg transition-colors duration-300 bg-white shadow-sm">
      <CardHeader className="pb-2 p-8">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-xl font-sans font-bold flex items-center gap-2 text-[#1F2937]">
              <Zap className="h-5 w-5 text-[#B45309]" />
              Backlog Reduction Simulator
            </CardTitle>
            <CardDescription className="text-[#64748B] font-medium">
              Simulate the impact of diverting cases to Alternative Dispute Resolution (ADR)
            </CardDescription>
          </div>
          <div className="px-4 py-2 rounded-lg bg-[#B45309]/5 border border-[#B45309]/10">
             <div className="text-xs font-bold uppercase tracking-widest text-center text-[#B45309]">Efficiency Gain</div>
             <div className="text-lg font-bold tabular-nums text-center text-[#B45309]">{Math.round(((stats.odr + stats.mediation) / stats.total) * 100)}%</div>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="p-8 pt-0">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mt-6">
          {/* Controls */}
          <div className="space-y-10">
            <div className="space-y-6">
              <div className="flex justify-between items-end">
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-widest text-[#64748B]">Divert to ODR (Online)</label>
                  <p className="text-[10px] font-medium text-[#64748B]">Recommended for e-commerce & minor claims</p>
                </div>
                <span className="text-xl font-bold tabular-nums text-[#B45309]">{odrPercent[0]}%</span>
              </div>
              <Slider 
                value={odrPercent} 
                onValueChange={setOdrPercent} 
                max={50} 
                step={1}
                className="py-4"
              />
              <div className="flex justify-between text-[10px] font-bold uppercase tracking-tighter" style={{ color: '#B8B0A6' }}>
                <span>0% Safe</span>
                <span>25% Balanced</span>
                <span>50% Aggressive</span>
              </div>
            </div>

            <div className="space-y-6">
              <div className="flex justify-between items-end">
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-widest text-[#64748B]">Divert to Mediation</label>
                  <p className="text-[10px] font-medium text-[#64748B]">Recommended for family & community disputes</p>
                </div>
                <span className="text-xl font-bold tabular-nums text-[#B45309]">{mediationPercent[0]}%</span>
              </div>
              <Slider 
                value={mediationPercent} 
                onValueChange={setMediationPercent} 
                max={50} 
                step={1}
                className="py-4"
              />
              <div className="flex justify-between text-[10px] font-bold uppercase tracking-tighter" style={{ color: '#B8B0A6' }}>
                <span>0% Manual</span>
                <span>25% Standard</span>
                <span>50% Max Capacity</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4">
              <div className="p-5 rounded-lg transition-colors bg-emerald-500/5 border border-emerald-500/10">
                <div className="flex items-center gap-2 mb-2">
                  <Clock className="h-4 w-4 text-emerald-600" />
                  <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-600">Time Saved</span>
                </div>
                <div className="text-2xl font-bold tabular-nums text-[#1F2937]">
                  ~{stats.monthsSaved} <span className="text-sm font-bold">Months</span>
                </div>
                <p className="text-[9px] font-medium mt-1 uppercase tracking-tighter text-[#64748B]">Across current caseload</p>
              </div>
              
              <div className="p-5 rounded-lg transition-colors bg-[#1F2937]/5 border border-[#E2DDD6]">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingDown className="h-4 w-4 text-[#B45309]" />
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#64748B]">Backlog Drop</span>
                </div>
                <div className="text-2xl font-bold tabular-nums text-[#1F2937]">
                  {stats.total - stats.court} <span className="text-sm font-bold">Files</span>
                </div>
                <p className="text-[9px] font-medium mt-1 uppercase tracking-tighter text-[#64748B]">Transferred from Court</p>
              </div>
            </div>
          </div>

          {/* Visualization */}
          <div className="p-8 rounded-lg bg-[#1F2937]/2 border border-[#E2DDD6]">
            <h4 className="text-[10px] font-bold uppercase tracking-[0.3em] mb-8 flex items-center gap-2 text-[#64748B]">
               <Scale className="h-3 w-3" />
               Load Distribution Analysis
            </h4>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2DDD6" opacity={0.7} />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 10, fontWeight: 700, fill: "#64748B" }} 
                  />
                  <YAxis hide domain={[0, stats.total]} />
                  <Tooltip 
                    cursor={{ fill: "transparent" }}
                    contentStyle={{ borderRadius: "8px", border: "1px solid #E2DDD6", boxShadow: "0 1px 4px rgba(0,0,0,0.08)", background: "#FFFFFF" }}
                  />
                  <Legend verticalAlign="top" height={36} iconType="circle" wrapperStyle={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em' }} />
                  <Bar dataKey="Court" stackId="a" fill="#B45309" radius={[0, 0, 0, 0]} barSize={40}>
                    <Cell fill="#B45309" />
                    <Cell fill="#B45309" fillOpacity={0.8} />
                  </Bar>
                  <Bar dataKey="ODR" stackId="a" fill="#64748B" barSize={40} />
                  <Bar dataKey="Mediation" stackId="a" fill="#D97706" radius={[6, 6, 0, 0]} barSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            
            <div className="mt-8 flex items-center justify-center gap-6">
               <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-[#B45309]" />
                  <span className="text-[10px] font-bold uppercase tracking-tighter text-[#64748B]">Court</span>
               </div>
               <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-[#64748B]" />
                  <span className="text-[10px] font-bold uppercase tracking-tighter text-[#64748B]">ODR</span>
               </div>
               <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-[#D97706]" />
                  <span className="text-[10px] font-bold uppercase tracking-tighter text-[#64748B]">Mediation</span>
               </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
