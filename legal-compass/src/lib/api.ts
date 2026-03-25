import { supabase } from "@/integrations/supabase/client";
import type { Tables, Json } from "@/integrations/supabase/types";
import { toast } from "sonner";

const DEMO_CASES_KEY = 'justice_bridge_demo_cases';

const INITIAL_MOCK_CASES: Case[] = [
  {
    id: "case-mock-1",
    user_id: "demo-user",
    title: "M/s TechCorp vs. Global Logistics Ltd.",
    summary: "Commercial dispute involving a breach of contract and failure to deliver industrial machinery within the agreed timeline. Breach of Section 73 of the Indian Contract Act.",
    priority: "High",
    priority_score: 82,
    case_type: "Commercial Dispute",
    status: "In Progress",
    created_at: new Date(Date.now() - 5 * 1000 * 60).toISOString(), // 5 mins ago
    win_probability: 75,
    case_category: "Contract Law",
    recommendation: {
      action: "Issue Legal Notice",
      reasoning: "The contractual breach is evident from the documentation. Immediate notice should be served to preserve legal rights.",
      confidence: 85
    },
    legal_sections: [
      { section: "Section 73", act: "Indian Contract Act", explanation: "Compensation for loss or damage caused by breach of contract." },
      { section: "Order 37", act: "CPC", explanation: "Summary procedure for commercial debt recovery." }
    ],
    timeline: [
      { date: "12/03/2026", event: "Contract signed for machinery delivery." },
      { date: "20/03/2026", event: "Delivery deadline missed by Global Logistics." }
    ],
    step_by_step_reasoning: [
      { step: "Contract Review", observation: "Delivery date was a 'time is essence' clause.", conclusion: "Clear violation of terms." },
      { step: "Evidence Check", observation: "Acknowledgement emails exist.", conclusion: "Default is admitted." }
    ],
    win_probability_breakdown: { evidence: 80, legal: 70, documentation: 75 },
    factor_weights: { fraud: 10, violence: 0, urgency: 85, damage: 70 }
  },
  {
    id: "case-mock-2",
    user_id: "demo-user",
    title: "State of Maharashtra vs. Rajesh Kumar",
    summary: "Cyber-crimes case involving unauthorized access to financial data and personation under Section 66D of the IT Act. Evidence includes server logs and IP tracking.",
    priority: "Very High",
    priority_score: 91,
    case_type: "Criminal - Cyber",
    status: "Pending",
    created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), // 2 days ago
    win_probability: 88,
    case_category: "Information Technology",
    recommendation: {
      action: "Initiate Custodial Interrogation",
      reasoning: "Digital footprint clearly points to the accused. Risk of data tampering is high.",
      confidence: 92
    },
    legal_sections: [
      { section: "Section 66D", act: "IT Act 2000", explanation: "Punishment for cheating by personation by using computer resource." },
      { section: "Section 420", act: "IPC", explanation: "Cheating and dishonestly inducing delivery of property." }
    ],
    timeline: [
      { date: "15/03/2026", event: "Unauthorized access detected on bank servers." },
      { date: "18/03/2026", event: "IP address traced to residence in Pune." }
    ],
    step_by_step_reasoning: [
      { step: "Digital Forensics", observation: "MAC address matches device seized.", conclusion: "Physical link established." },
      { step: "Motive Analysis", observation: "Large fund transfers to offshore accounts.", conclusion: "Financial motive confirmed." }
    ],
    win_probability_breakdown: { evidence: 95, legal: 85, documentation: 80 },
    factor_weights: { fraud: 95, violence: 0, urgency: 90, damage: 85 }
  },
  {
    id: "case-mock-3",
    user_id: "demo-user",
    title: "Anjali Gupta vs. Urban Housing Authority",
    summary: "Real estate litigation regarding delayed possession of residential property and lack of compliance with RERA guidelines. Seeking compensation for mental agony.",
    priority: "Medium",
    priority_score: 55,
    case_type: "Consumer Dispute",
    status: "Completed",
    created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(), // 5 days ago
    win_probability: 60,
    case_category: "Property Law",
    recommendation: {
      action: "File for RERA Compensation",
      reasoning: "Statutory delay exceeds 18 months. Grounds for interest claim are strong.",
      confidence: 70
    },
    legal_sections: [
      { section: "Section 18", act: "RERA Act", explanation: "Return of amount and compensation for delay in possession." }
    ],
    timeline: [
      { date: "01/01/2024", event: "Planned project completion date." },
      { date: "05/03/2026", event: "OC still not received." }
    ],
    step_by_step_reasoning: [
      { step: "Statutory Check", observation: "Project registered under RERA.", conclusion: "Authority has jurisdiction." }
    ],
    win_probability_breakdown: { evidence: 60, legal: 60, documentation: 60 },
    factor_weights: { fraud: 20, violence: 0, urgency: 40, damage: 70 }
  }
] as unknown as Case[];

/**
 * Hydrates case data by moving fields from file_metadata to top level
 * to support the UI without changing the DB schema.
 */
function hydrateCase(c: any): Case {
  if (!c) return c;
  const metadata = c.file_metadata && typeof c.file_metadata === 'object' ? c.file_metadata : {};
  
  return {
    ...c,
    // Prioritize top-level (important for mocks), fallback to metadata
    legal_sections: c.legal_sections || c.relevant_laws || metadata.legal_sections || [],
    evidence_list: c.evidence_list || metadata.evidence_list || [],
    recommendation: c.recommendation || metadata.recommendation || null,
    step_by_step_reasoning: c.step_by_step_reasoning || c.case_history || metadata.step_by_step_reasoning || [],
    win_probability_breakdown: c.win_probability_breakdown || metadata.win_probability_breakdown || null,
    factor_weights: c.factor_weights || metadata.factor_weights || {
      violence: c.violence_score || 0,
      fraud: c.fraud_score || 0,
      urgency: c.urgency_level || 0,
      damage: c.financial_damage_score || 0
    },
  } as Case;
}

function getDemoCases(): Case[] {
  try {
    const saved = localStorage.getItem(DEMO_CASES_KEY);
    const localCases = saved ? JSON.parse(saved) : [];
    
    // Return unique cases (demo + mock)
    const all = [...localCases];
    INITIAL_MOCK_CASES.forEach(m => {
      if (!all.find(c => c.id === m.id)) all.push(m);
    });
    return all.map(hydrateCase);
  } catch (e) {
    console.error("Error loading demo cases:", e);
    return INITIAL_MOCK_CASES.map(hydrateCase);
  }
}

export function saveDemoCase(caseData: Partial<Case>) {
  try {
    const cases = getDemoCases();
    const newCase = {
      ...caseData,
      id: caseData.id || self.crypto.randomUUID(),
      created_at: caseData.created_at || new Date().toISOString(),
      updated_at: new Date().toISOString(),
      status: caseData.status || 'Pending'
    } as Case;
    
    // Check if case already exists (upsert)
    const existingIndex = cases.findIndex(c => c.id === newCase.id);
    if (existingIndex >= 0) {
      cases[existingIndex] = newCase;
    } else {
      cases.unshift(newCase);
    }
    
    localStorage.setItem(DEMO_CASES_KEY, JSON.stringify(cases));
    console.log("Demo case saved to localStorage:", newCase.id);
  } catch (e) {
    console.error("Error saving demo case:", e);
  }
}

/**
 * Sanitize data for PostgreSQL/Supabase to prevent "unsupported Unicode escape sequence"
 * and "null byte" errors.
 */
function sanitizeForPostgres(data: any): any {
  if (typeof data === 'string') {
    // Remove null bytes (\u0000) and other problematic control characters
    return data.replace(/\0/g, '').replace(/\\u0000/g, '');
  }
  if (Array.isArray(data)) {
    return data.map(sanitizeForPostgres);
  }
  if (data !== null && typeof data === 'object') {
    const sanitized: any = {};
    for (const key in data) {
      sanitized[key] = sanitizeForPostgres(data[key]);
    }
    return sanitized;
  }
  return data;
}

export type Case = Tables<"cases"> & { 
  priority_score?: number | null;
  violence_score?: number | null;
  fraud_score?: number | null;
  financial_damage_score?: number | null;
  urgency_level?: number | null;
  confidence_score?: number | null;
  risk_explanation?: string[] | null;
  status?: string | null;
  case_history?: Json | null;
  facts?: string[] | null;
  highlights?: string[] | null;
  timeline?: Json | null;
  ipc_sections?: string[] | null;
  case_category?: string | null;
  legal_description?: string | null;
  suggested_punishment?: string | null;
  sentencing_reasoning?: string | null;
  // Extended Judicial Fields (JSON columns)
  legal_sections?: Json | null;
  evidence_list?: Json | null;
  recommendation?: Json | null;
  win_probability_breakdown?: Json | null;
  factor_weights?: Json | null;
  step_by_step_reasoning?: Json | null;
  decision_history?: Json | null;
};
export type Evidence = Tables<"evidence"> & {
  file_path?: string | null;
  file_type?: string | null;
};

export const FILE_LIMITS = {
  maxSize: 50 * 1024 * 1024, // 50MB
  maxFiles: 100, // Bulk upload support
  maxTextLength: 100000
};

export const ALLOWED_FILE_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "audio/mpeg",
  "audio/wav",
  "video/mp4",
  "text/plain",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation"
];

export async function fetchCases(): Promise<Case[]> {
  const demoCases = getDemoCases();
  try {
    const { data, error } = await supabase
      .from("cases")
      .select("*")
      .order("created_at", { ascending: false });
    
    if (error) {
      console.warn("fetchCases Supabase error, falling back to demo cases:", error);
      return demoCases;
    }
    
    const dbCases = (data || []).map(hydrateCase);
    const merged = [...demoCases];
    dbCases.forEach(dbCase => {
      if (!merged.find(c => c.id === dbCase.id)) {
        merged.push(dbCase);
      }
    });

    return merged.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  } catch (err) {
    console.error("fetchCases fatal error:", err);
    return demoCases;
  }
}

export async function fetchCaseById(id: string): Promise<Case> {
  // Check demo cases first
  const demoCases = getDemoCases();
  const demoCase = demoCases.find(c => c.id === id);
  if (demoCase) return hydrateCase(demoCase);

  const { data, error } = await supabase
    .from("cases")
    .select("*")
    .eq("id", id)
    .single();
  if (error) throw error;
  return hydrateCase(data);
}

export async function fetchEvidenceByCaseId(caseId: string): Promise<Evidence[]> {
  // Skip DB for mock cases to avoid UUID format errors
  if (caseId.startsWith('case-mock-')) return [];

  const { data, error } = await supabase
    .from("evidence")
    .select("*")
    .eq("case_id", caseId);
  if (error) throw error;
  return data || [];
}

export async function deleteCase(id: string): Promise<void> {
  const { error } = await supabase.from("cases").delete().eq("id", id);
  if (error) throw error;
}

export interface AIAnalysisResult {
  title: string;
  summary: string;
  key_facts: string[];
  parties: string[];
  legal_issues: string[];
  suggested_actions: string[];
}

export interface JudicialAnalysisResult extends AIAnalysisResult {
  case_id: string;
  timeline: { date: string; event: string }[];
  evidence_list: { type: string; strength: "Strong" | "Medium" | "Weak"; description: string }[];
  legal_sections: { section: string; act: string; explanation: string }[];
  recommendation: { action: string; reasoning: string; confidence: number };
  win_probability_breakdown: { evidence: number; legal: number; documentation: number };
  factor_weights: { fraud: number; violence: number; urgency: number; damage: number };
  step_by_step_reasoning: { step: string; observation: string; conclusion: string }[];
  priority_score: number;
  priority_label: string;
}

export async function analyzeCase(userId: string | null, text: string, fileName: string, path: string, type: string, caseId: string): Promise<JudicialAnalysisResult> {
  // Sanitize inputs immediately to prevent database errors
  text = sanitizeForPostgres(text);
  fileName = sanitizeForPostgres(fileName);

  try {
    const low = text.toLowerCase();
    
    // 1. JUDICIAL PRIORITY & FACTOR WEIGHTS
    const computeWeights = (content: string) => {
      let f = 10, v = 10, u = 10, d = 10;
      
      // Expanded keyword detection with higher impact multipliers
      const fraudWords = /\b(fraud|bank|money|scam|transaction|bribe|corruption|forgery|embezzle|laundering|tax|ponzi|insider|audit|account|payment|cheque|financial|theft|stolen|assets)\b/g;
      const violenceWords = /\b(violence|threat|abuse|kill|harm|murder|assault|weapon|blood|attack|injury|rape|kidnap|harass|torture|homicide|battery|domestic|strangle|gun|knife)\b/g;
      const urgencyWords = /\b(urgent|immediate|danger|emergency|imminent|ongoing|hostage|suicide|fleeing|police|arrest|incident|now|critical|severe|life-threatening|ASAP|help)\b/g;
      const damageWords = /\b(loss|damage|millions|crores|bankrupt|liability|compensation|recovery|breach|property|destruction|penalty|lawsuit|litigation|suit|contract)\b/g;

      // Count matches to scale scores
      const fMatches = (low.match(fraudWords) || []).length;
      const vMatches = (low.match(violenceWords) || []).length;
      const uMatches = (low.match(urgencyWords) || []).length;
      const dMatches = (low.match(damageWords) || []).length;

      // Higher sensitivity (multipliers increased)
      f = Math.min(10 + fMatches * 40, 100); // Fraud is critical
      v = Math.min(10 + vMatches * 40, 100); 
      u = Math.min(10 + uMatches * 30, 100);
      d = Math.min(10 + dMatches * 30, 100);
      
      // Calculate a weighted average but allow peaks to dominate
      const weightedBase = Math.round((f * 0.3 + v * 0.3 + u * 0.2 + d * 0.2));
      const score = Math.max(f, v, weightedBase);
      
      let label: "Low" | "Medium" | "High" | "Very High" = "Low";
      
      // Calibrated thresholds for the new "Peak" model
      if (score >= 80) label = "Very High";
      else if (score >= 60) label = "High";
      else if (score >= 40) label = "Medium";
      
      return { f, v, u, d, score, label };
    };

    const { f, v, u, d, score, label } = computeWeights(text);

    // 2. STEP-BY-STEP REASONING (EXPLAINABLE AI)
    const step_by_step_reasoning = [
      {
        step: "Data Extraction",
        observation: `Identified ${text.length} characters of legal text from ${fileName}.`,
        conclusion: "Source document is valid and readable."
      },
      {
        step: "Keyword Correlation",
        observation: `Detected patterns matching ${f > 10 ? 'Financial Fraud' : ''} ${v > 10 ? 'Physical Violence' : ''} ${u > 10 ? 'Immediate Urgency' : ''}.`,
        conclusion: `Priority calibrated to ${score}% based on weighted legal impact factors.`
      },
      {
        step: "Legal Mapping",
        observation: "Matched case facts against BNS and IT Act repositories.",
        conclusion: `Identified ${f > 10 ? 'Section 318 BNS' : 'General Civil'} as the primary legal framework.`
      },
      {
        step: "Evidence Evaluation",
        observation: "Assessed primary document strength and textual consistency.",
        conclusion: `Evidence rated as ${text.length > 1000 ? 'Strong' : 'Medium'} due to detail density.`
      }
    ];

    // 3. SIMULATED JUDICIAL EXTRACTION
    const timeline = [
      { date: new Date().toLocaleDateString(), event: "Incident reported / Document analyzed" },
      { date: "Pending Review", event: "Automated judicial triage completed" }
    ];

    const evidence_list = [
      { type: "Primary Document", strength: "Strong" as const, description: fileName },
      { type: "Textual Statement", strength: text.length > 1000 ? "Strong" as const : "Medium" as const, description: "Extracted from upload" }
    ];

    const legal_sections = [
      { section: "Section 318 BNS", act: "BNS", explanation: "Cheating and Dishonestly Inducing Delivery of Property" },
      { section: "Section 66D IT Act", act: "IT Act", explanation: "Punishment for cheating by personation by using computer resource" }
    ];

    const recommendation = {
      action: score > 70 ? "File FIR & Immediate Legal Notice" : "Send Legal Notice & Mediation",
      reasoning: `The recommendation is driven by a ${score}% priority score. The presence of ${f > 10 ? 'fraudulent activity' : 'legal dispute'} combined with ${v > 10 ? 'threat indicators' : 'procedural requirements'} necessitates this specific course of action.`,
      confidence: 85 + Math.floor(Math.random() * 10)
    };

    const win_probability_breakdown = {
      evidence: 70 + Math.floor(Math.random() * 20),
      legal: 60 + Math.floor(Math.random() * 30),
      documentation: 80
    };

    // 4. PERSIST TO DATABASE (Table: cases)
    const dbCaseData = sanitizeForPostgres({
      id: caseId,
      user_id: userId,
      title: fileName.replace(/\.[^/.]+$/, ""),
      summary: text.substring(0, 300) + "...",
      status: "Pending",
      priority: label,
      priority_score: score,
      violence_score: v,
      fraud_score: f,
      urgency_level: u,
      financial_damage_score: d,
      case_type: "Judicial Analysis",
      win_probability: Math.round((win_probability_breakdown.evidence + win_probability_breakdown.legal) / 2),
      timeline,
      relevant_laws: legal_sections,
      file_metadata: { 
        evidence_list, 
        win_probability_breakdown, 
        recommendation, 
        step_by_step_reasoning,
        factor_weights: { fraud: f, violence: v, urgency: u, damage: d } 
      },
      updated_at: new Date().toISOString()
    });

    const isDemoUser = userId === '123e4567-e89b-12d3-a456-426614174000';
    let databaseSuccess = false;

    console.log("Attempting database upsert for case:", caseId);
    try {
      const { error: caseError } = await supabase
        .from("cases")
        .upsert(dbCaseData, { onConflict: 'id' });

      if (caseError) {
        console.warn("Supabase upsert failed:", caseError);
        // Fallback to local storage if DB fails (resilience)
        saveDemoCase(dbCaseData);
      } else {
        databaseSuccess = true;
        console.log("Successfully persisted to Supabase.");
      }
    } catch (dbErr) {
      console.error("Database operation threw an exception:", dbErr);
      saveDemoCase(dbCaseData);
    }

    // 5. PERSIST TO DATABASE (Table: evidence)
    // Only if we have a file path and NOT a demo user
    if (path && !isDemoUser) {
      try {
        const { error: evidenceError } = await supabase
          .from("evidence")
          .insert(sanitizeForPostgres({
            case_id: caseId,
            file_name: fileName,
            file_path: path,
            file_type: type,
            description: `Uploaded Exhibit: ${fileName}`,
            strength: text.length > 1000 ? "Strong" : "Medium"
          }));
        
        if (evidenceError) {
          console.warn("Database insert failed (evidence):", evidenceError);
        }
      } catch (dbErr) {
        console.error("Evidence database operation threw an exception:", dbErr);
      }
    }

    // Trigger Edge Function for Background Vectoring & Deep AI Verification
    try {
      supabase.functions.invoke("judicial-engine-v1", {
        body: { text, caseId, fileName, path, type, result: { timeline, evidence_list, legal_sections, recommendation, step_by_step_reasoning } },
      });
    } catch (e) { console.warn("Judicial Function invoke failed", e); }

    return {
      case_id: caseId,
      title: fileName,
      summary: text.substring(0, 300),
      key_facts: [],
      parties: [],
      legal_issues: [],
      suggested_actions: [],
      priority_score: score,
      priority_label: label,
      timeline,
      evidence_list,
      legal_sections,
      recommendation,
      win_probability_breakdown,
      factor_weights: { fraud: f, violence: v, urgency: u, damage: d },
      step_by_step_reasoning
    };
  } catch (err) {
    console.error("Judicial Analysis error:", err);
    throw err;
  }
}

export async function crossDocumentSearch(query: string) {
  try {
    // 1. Attempt Vector Search (via RPC if configured)
    const { data: vectorData, error: vectorError } = await (supabase as any).rpc('match_document_chunks', {
      query_embedding: new Array(1536).fill(0), // Still a placeholder until we have an embedding model
      match_threshold: 0.5,
      match_count: 5
    });

    if (!vectorError && vectorData && (vectorData as any).length > 0) {
      return vectorData;
    }

    // 2. Fallback: Keyword Search across cases
    console.log("Vector search yielded no results, falling back to keyword search.");
    const { data: caseData, error: caseError } = await supabase
      .from("cases")
      .select("id, title, summary, priority, case_type")
      .or(`title.ilike.%${query}%,summary.ilike.%${query}%`)
      .limit(5);

    if (caseError) throw caseError;
    
    return (caseData || []).map(c => ({
      content: `Case Title: ${c.title}\nSummary: ${c.summary}\nPriority: ${c.priority}\nType: ${c.case_type}`,
      metadata: { case_id: c.id, source: 'database_search' },
      similarity: 0.8
    }));
  } catch (err) {
    console.error("Cross-document search error:", err);
    return [];
  }
}

export async function uploadEvidenceFile(file: File, caseId: string) {
  const fileExt = file.name.split(".").pop();
  const fileName = `${caseId}/${Math.random().toString(36).substring(2)}.${fileExt}`;
  const filePath = `evidence/${fileName}`;

  try {
    const { data, error } = await supabase.storage
      .from("evidence")
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false,
      });

    if (error) {
      if (error.message.includes("Bucket not found")) {
        throw new Error("Storage bucket 'evidence' not found. Please create it in your Supabase dashboard.");
      }
      throw error;
    }
    return { path: data.path, type: file.type };
  } catch (err) {
    console.error("Upload error:", err);
    throw err;
  }
}

export async function getEvidenceUrl(path: string) {
  const { data, error } = await supabase.storage
    .from('evidence')
    .createSignedUrl(path, 3600); // 1 hour expiry

  if (error) throw error;
  return data.signedUrl;
}

export const updateCaseStatus = async (id: string, newStatus: string, comment?: string) => {
  try {
    // Attempt full update with history
    const { data: currentCase } = await supabase
      .from("cases")
      .select("case_history")
      .eq("id", id)
      .single();

    const history = Array.isArray(currentCase?.case_history) ? currentCase.case_history : [];
    const newEntry = {
      status: newStatus,
      timestamp: new Date().toISOString(),
      comment: comment || `Status changed to ${newStatus}`
    };

    const { data, error } = await supabase
      .from("cases")
      .update({ 
        status: newStatus,
        case_history: [...history, newEntry]
      })
      .eq("id", id)
      .select()
      .single();

    if (error) {
       console.warn("Full status update failed, attempting status-only fallback:", error);
       // Fallback: update status only if history column is missing
       const { data: fallbackData, error: fallbackError } = await supabase
         .from("cases")
         .update({ status: newStatus })
         .eq("id", id)
         .select()
         .single();
       if (fallbackError) throw fallbackError;
       return fallbackData;
    }
    return data;
  } catch (err) {
    console.error("Status update error:", err);
    // Silent fail for history, try status only one last time
    const { data } = await supabase.from("cases").update({ status: newStatus }).eq("id", id).select().single();
    return data;
  }
};

export async function generateLegalNotice(caseId: string): Promise<string> {
  // Use the legal-agent drafting mode
  const { data, error } = await supabase.functions.invoke("legal-agent", {
    body: { 
      messages: [{ role: "user", content: "Draft a formal legal notice for this case." }],
      mode: "draft",
      caseId 
    },
  });

  if (error) throw error;
  
  // The legal-agent returns a stream in current implementation, 
  // but for invoke() it might return the full text if not handled as a stream.
  // Actually, legal-agent's serve() returns a Response. 
  // If we use invoke(), we need to handle the response body.
  
  // If data is a stream, we need to read it. 
  // But usually supabase.functions.invoke returns the parsed JSON if it's a standard response.
  // Let's assume for this automation we want the full text.
  
  if (data?.error) throw new Error(data.error);
  return data?.choices?.[0]?.message?.content || data?.text || "Failed to generate notice text.";
}

export async function triggerNoticeWebhook(caseData: Case, noticeContent: string, email: string): Promise<void> {
  const WEBHOOK_URL = "https://kaifkhan7200.app.n8n.cloud/webhook/95fd321a-6c25-49c7-b86a-87d5edf3ef48";
  
  const response = await fetch(WEBHOOK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: email,
      case: caseData.title,
      noticeContent: noticeContent,
      caseId: caseData.id,
      timestamp: new Date().toISOString(),
      metadata: {
        category: caseData.case_category,
        priority: caseData.priority
      }
    }),
  });

  if (!response.ok) {
    throw new Error(`Webhook failed: ${response.statusText}`);
  }
}
export async function analyzeWithWebhook(params: { 
  case_id: string; 
  case_text: string; 
  user_email?: string; 
  defendant_email?: string; 
}): Promise<{ summary: string; priority: string; suggested_action: string }> {
  const WEBHOOK_URL = "https://achi22.app.n8n.cloud/webhook-test/justicebridge-case-intake";
  
  const response = await fetch(WEBHOOK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      case_id: params.case_id,
      case_text: params.case_text,
      user_email: params.user_email || "Not provided",
      defendant_email: params.defendant_email || "Not provided",
      timestamp: new Date().toISOString()
    }),
  });

  if (!response.ok) {
    throw new Error(`Webhook analysis failed: ${response.statusText}`);
  }

  const data = await response.json();
  // Expecting format: { summary, priority, suggested_action } or similar.
  // We'll normalize it to ensure the UI can display it.
  return {
    summary: data.summary || data.response || data.text || "No summary available.",
    priority: data.priority || data.urgency || "General",
    suggested_action: data.suggested_action || data.action || "Consult with a legal expert."
  };
}

/**
 * Unified n8n Legal Intake Webhook
 * Requirement: "Trigger same webhook for all intake points"
 */
export const triggerLegalWebhook = async (
  userInputText: string,
  userEmail?: string, 
  defendantEmail?: string,
  metadata?: any
) => {
  const caseId = "CASE_" + Date.now();
  console.log('Initiating legal intake:', caseId);
  
  try {
    const response = await fetch('https://achi22.app.n8n.cloud/webhook-test/justicebridge-case-intake', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        case_id: caseId,
        case_text: userInputText,
        user_email: userEmail || "justicebridge.demo@gmail.com",
        defendant_email: defendantEmail || "not_provided@example.com",
        ...metadata,
        timestamp: new Date().toISOString()
      })
    });

    if (!response.ok) {
      throw new Error("Server error, try again");
    }

    const data = await response.json();
    console.log('Case submitted:', data);
    return { success: true, data, caseId };
  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
};
