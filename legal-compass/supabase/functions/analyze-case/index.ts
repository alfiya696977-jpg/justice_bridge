import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { id, text, fileName, filePath, fileType } = await req.json();
    if (!text || typeof text !== "string" || text.trim().length === 0) {
      return new Response(JSON.stringify({ error: "No text provided" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const truncatedText = text.slice(0, 15000);

    const aiResponse = await fetch(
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
            {
              role: "user",
              content: `You are an AI legal assistant specializing in Indian law. Analyze the following legal case text and return ONLY a valid JSON object (no markdown, no code fences) with this exact schema:
{
  "title": "Short descriptive title for the case",
  "summary": "2-3 sentence summary of the case",
  "case_type": "Civil/Criminal/Constitutional/Family/Corporate/Labour/Tax/Other",
  "priority": "Very High/High/Medium/Low",
  "priority_score": 85,
  "violence_score": 10,
  "fraud_score": 45,
  "financial_damage_score": 60,
  "urgency_level": 80,
  "confidence_score": 92,
  "risk_explanation": ["High financial impact detected", "Potential procedural fraud identified", "Low risk of physical violence"],
  "key_evidence": [{"description": "evidence description", "strength": "Strong/Medium/Weak"}],
  "legal_strategy": "Recommended legal strategy paragraph",
  "relevant_laws": ["Section X of IPC", "Article Y of Constitution"],
  "win_probability": 65,
  "timeline": [{"date": "YYYY-MM-DD", "event": "event description"}],
  "facts": ["The petitioner was driving a red car", "The accident occurred at 9 PM"],
  "highlights": ["High priority due to injury", "Conflicting witness statements"],
  "ipc_sections": ["Section 302", "Section 120B"],
  "case_category": "Murder/Attempt to Murder",
  "legal_description": "Detailed legal analysis of the case facts in the context of relevant statutes.",
  "suggested_punishment": "Life imprisonment or death penalty with fine of ₹50,000",
  "sentencing_reasoning": "Based on the premeditated nature of the crime and the use of a lethal weapon, the maximum penalty is justifiable under the rarest of rare doctrine."
}

Case text:
${truncatedText}`,
            },
          ],
          tools: [
            {
              type: "function",
              function: {
                name: "analyze_case",
                description: "Return structured case analysis",
                parameters: {
                  type: "object",
                  properties: {
                    title: { type: "string" },
                    summary: { type: "string" },
                    case_type: { type: "string", enum: ["Civil", "Criminal", "Constitutional", "Family", "Corporate", "Labour", "Tax", "Other"] },
                    priority: { type: "string", enum: ["Very High", "High", "Medium", "Low"] },
                    priority_score: { type: "number" },
                    violence_score: { type: "number", minimum: 0, maximum: 100 },
                    fraud_score: { type: "number", minimum: 0, maximum: 100 },
                    financial_damage_score: { type: "number", minimum: 0, maximum: 100 },
                    urgency_level: { type: "number", minimum: 0, maximum: 100 },
                    confidence_score: { type: "number", minimum: 0, maximum: 100 },
                    risk_explanation: { type: "array", items: { type: "string" } },
                    key_evidence: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          description: { type: "string" },
                          strength: { type: "string", enum: ["Strong", "Medium", "Weak"] },
                        },
                        required: ["description", "strength"],
                      },
                    },
                    legal_strategy: { type: "string" },
                    relevant_laws: { type: "array", items: { type: "string" } },
                    win_probability: { type: "number" },
                    timeline: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          date: { type: "string" },
                          event: { type: "string" },
                        },
                        required: ["date", "event"],
                      },
                    },
                    facts: { type: "array", items: { type: "string" } },
                    highlights: { type: "array", items: { type: "string" } },
                    ipc_sections: { type: "array", items: { type: "string" } },
                    case_category: { type: "string" },
                    legal_description: { type: "string" },
                    suggested_punishment: { type: "string" },
                    sentencing_reasoning: { type: "string" },
                  },
                  required: ["title", "summary", "case_type", "priority", "priority_score", "violence_score", "fraud_score", "financial_damage_score", "urgency_level", "confidence_score", "risk_explanation", "key_evidence", "legal_strategy", "relevant_laws", "win_probability", "timeline", "facts", "highlights", "ipc_sections", "case_category", "legal_description", "suggested_punishment", "sentencing_reasoning"],
                },
              },
            },
          ],
          tool_choice: { type: "function", function: { name: "analyze_case" } },
        }),
      }
    );

    if (!aiResponse.ok) {
      const errText = await aiResponse.text();
      console.error("AI gateway error:", aiResponse.status, errText);
      if (aiResponse.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again later." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (aiResponse.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add funds in Settings." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error(`AI gateway error: ${aiResponse.status}`);
    }

    const aiData = await aiResponse.json();
    
    let analysis;
    const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
    if (toolCall?.function?.arguments) {
      analysis = JSON.parse(toolCall.function.arguments);
    } else {
      const content = aiData.choices?.[0]?.message?.content;
      if (!content) throw new Error("No response from AI");
      analysis = JSON.parse(content);
    }

    if (!analysis.title && fileName) {
      analysis.title = fileName.replace(/\.[^/.]+$/, "");
    }

    // Save to database using service role
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data: caseData, error: caseError } = await supabase
      .from("cases")
      .insert({
        id: id || undefined,
        title: analysis.title || "Untitled Case",
        summary: analysis.summary,
        case_type: analysis.case_type,
        priority: analysis.priority,
        priority_score: analysis.priority_score,
        violence_score: analysis.violence_score,
        fraud_score: analysis.fraud_score,
        financial_damage_score: analysis.financial_damage_score,
        urgency_level: analysis.urgency_level,
        confidence_score: analysis.confidence_score,
        risk_explanation: analysis.risk_explanation || [],
        legal_strategy: analysis.legal_strategy,
        win_probability: typeof analysis.win_probability === "number" ? analysis.win_probability : parseInt(analysis.win_probability) || 50,
        relevant_laws: analysis.relevant_laws || [],
        timeline: analysis.timeline || [],
        facts: analysis.facts || [],
        highlights: analysis.highlights || [],
        ipc_sections: analysis.ipc_sections || [],
        case_category: analysis.case_category,
        legal_description: analysis.legal_description,
        suggested_punishment: analysis.suggested_punishment,
        sentencing_reasoning: analysis.sentencing_reasoning,
      })
      .select()
      .single();

    if (caseError) throw caseError;

    // Optional MongoDB Storage Integration
    const MONGODB_URI = Deno.env.get("MONGODB_URI");
    const MONGODB_DB_NAME = Deno.env.get("MONGODB_DB_NAME") || "justicebridge";

    if (MONGODB_URI) {
      try {
        console.log("Connecting to MongoDB...");
        const { MongoClient } = await import("npm:mongodb");
        const client = new MongoClient(MONGODB_URI);
        await client.connect();
        
        const db = client.db(MONGODB_DB_NAME);
        const collection = db.collection("cases");
        
        await collection.insertOne({
          supabase_id: caseData.id,
          ...analysis,
          stored_at: new Date().toISOString()
        });
        
        console.log("Analysis successfully archived to MongoDB");
        await client.close();
      } catch (mongoError) {
        console.error("MongoDB storage error (non-blocking):", mongoError);
        // We don't throw here to keep the existing flow working if MongoDB fails
      }
    } else {
      console.warn("MONGODB_URI not configured. Skipping MongoDB archival.");
    }

    if (analysis.key_evidence?.length > 0) {
      const evidenceRows = analysis.key_evidence.map((e: { description: string; strength: string }) => ({
        case_id: caseData.id,
        description: e.description,
        strength: e.strength,
        file_path: filePath,
        file_type: fileType
      }));
      await supabase.from("evidence").insert(evidenceRows);
    }

    return new Response(JSON.stringify({ success: true, case: caseData, analysis }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("analyze-case error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
