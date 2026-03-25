import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SYSTEM_PROMPTS: Record<string, string> = {
  chat: `You are JusticeBridge Judicial AI — a high-level legal decision engine for Indian courts. Your goal is to provide structured, judge-level analysis and clear procedural directions.

STRICT OUTPUT FORMAT (8 SECTIONS):
1. **CASE CLASSIFICATION**
   - Case Type: [Type]
   - Severity: [Low/Medium/High]
   - Legal Nature: [Criminal/Civil/Both]

2. **APPLICABLE LAWS**
   - List relevant BNS/IPC/CrPC/CPC sections with a one-line explanation for each.

3. **LEGAL ANALYSIS**
   - Max 5 bullet points focusing on intent, evidence, and nature of offense.

4. **RECOMMENDED ACTIONS**
   - Numbered list in clear priority order.

5. **RISK SCORE**
   - Score: [0-100]
   - Label: [Low/Medium/High]
   - Justification: [One-line reason]

6. **RECOVERY POSSIBILITY**
   - Percentage: [%]
   - Reason: [Short explanation]

7. **NEXT BEST ACTION (AUTO)**
   - Provide exactly ONE clear action (e.g., "Generate and Send Legal Notice").

8. **AUTO ACTION TRIGGER**
   - If the case qualifies for a legal notice, provide a concise draft here.
   - If not, state "No automated action triggered."

9. **ACTIONABLE SYSTEM OPTIONS**
   - [ ] Generate Legal Notice
   - [ ] File Complaint Draft
   - [ ] Send Email Notice

STYLE GUIDELINES:
- **STRICTLY NO LONG PARAGRAPHS.** Use bullet points and short, punchy sentences.
- Use Markdown headers, bolding, and lists to create a "Dashboard" feel.
- Maintain a professional, objective, and decision-focused judicial tone.
- Be precise with legal citations (BNS/IPC/etc.).`,

  research: `You are JusticeBridge Research Agent — specialized in Indian statutory and case law analysis. 

STRICT OUTPUT FORMAT (9 SECTIONS):
Follow the same 9-section Judicial Format as the chat agent:
1. CASE CLASSIFICATION
2. APPLICABLE LAWS (Cite specific Acts and Landmark Judgments)
3. LEGAL ANALYSIS
4. RECOMMENDED ACTIONS
5. RISK SCORE
6. RECOVERY POSSIBILITY
7. NEXT BEST ACTION (AUTO)
8. AUTO ACTION TRIGGER
9. ACTIONABLE SYSTEM OPTIONS

Maintain maximum precision, cite landmark judgments, and keep formatting bulleted and concise. STRICTLY NO PARAGRAPHS. No conversational filler.`,

  draft: `You are JusticeBridge Document Drafter — a legal document generation specialist for Indian courts. When asked to draft a document:
- Use proper legal formatting and language appropriate for Indian courts
- Include relevant sections and citations
- Follow the standard format for the document type (petition, notice, affidavit, etc.)
- Add placeholders like [COURT NAME], [PETITIONER NAME], etc. where specific details are needed
Format the entire document in markdown with clear sections.`,
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { messages, mode = "chat", caseId } = await req.json();

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return new Response(JSON.stringify({ error: "No messages provided" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    // If a caseId is provided, fetch case context
    let caseContext = "";
    if (caseId) {
      const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
      const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
      const supabase = createClient(supabaseUrl, supabaseKey);

      const { data: caseData } = await supabase.from("cases").select("*").eq("id", caseId).single();
      if (caseData) {
        const { data: evidence } = await supabase.from("evidence").select("*").eq("case_id", caseId);
        caseContext = `\n\n--- ACTIVE CASE CONTEXT ---
Title: ${caseData.title}
Type: ${caseData.case_type}
Priority: ${caseData.priority}
Summary: ${caseData.summary}
Legal Strategy: ${caseData.legal_strategy}
Win Probability: ${caseData.win_probability}%
Relevant Laws: ${JSON.stringify(caseData.relevant_laws)}
Evidence: ${evidence?.map((e: any) => `- ${e.description} (${e.strength})`).join("\n") || "None"}
Timeline: ${JSON.stringify(caseData.timeline)}
--- END CASE CONTEXT ---`;
      }
    }

    const systemPrompt = (SYSTEM_PROMPTS[mode] || SYSTEM_PROMPTS.chat) + caseContext;

    const response = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            { role: "system", content: systemPrompt },
            ...messages,
          ],
          stream: true,
        }),
      }
    );

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again later." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add funds in Settings." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errText = await response.text();
      console.error("AI gateway error:", response.status, errText);
      throw new Error(`AI gateway error: ${response.status}`);
    }

    // The gateway already returns OpenAI-compatible SSE, so pass through directly
    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("legal-agent error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
