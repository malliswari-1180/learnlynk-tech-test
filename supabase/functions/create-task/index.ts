// File: supabase/functions/create-task/index.ts
// Deploy: supabase functions deploy create-task

// Declare Deno for TypeScript support in editors without Deno extension
declare const Deno: { env: { get(key: string): string | undefined } };

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface TaskRequest {
  application_id: string;
  task_type: "call" | "email" | "review";
  due_at: string;
  title?: string;
  description?: string;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // Only accept POST requests
    if (req.method !== "POST") {
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: "Method not allowed. Use POST." 
        }),
        { 
          status: 405, 
          headers: { ...corsHeaders, "Content-Type": "application/json" } 
        }
      );
    }

    // Parse request body
    const body: TaskRequest = await req.json();
    const { application_id, task_type, due_at, title, description } = body;

    // =====================================================
    // VALIDATION
    // =====================================================
    const errors: string[] = [];

    // Validate application_id
    if (!application_id || typeof application_id !== "string") {
      errors.push("application_id is required and must be a valid string");
    }

    // Validate task_type
    const validTaskTypes = ["call", "email", "review"];
    if (!task_type || !validTaskTypes.includes(task_type)) {
      errors.push(`task_type must be one of: ${validTaskTypes.join(", ")}`);
    }

    // Validate due_at
    if (!due_at || typeof due_at !== "string") {
      errors.push("due_at is required and must be a valid ISO 8601 date string");
    } else {
      const dueDate = new Date(due_at);
      const now = new Date();

      // Check if date is valid
      if (isNaN(dueDate.getTime())) {
        errors.push("due_at must be a valid date");
      }
      // Check if date is in the future
      else if (dueDate <= now) {
        errors.push("due_at must be in the future");
      }
    }

    // Return validation errors if any
    if (errors.length > 0) {
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: "Validation failed", 
          details: errors 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, "Content-Type": "application/json" } 
        }
      );
    }

    // =====================================================
    // SUPABASE CLIENT (Service Role)
    // =====================================================
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // =====================================================
    // VERIFY APPLICATION EXISTS
    // =====================================================
    const { data: application, error: appError } = await supabase
      .from("applications")
      .select("id, tenant_id")
      .eq("id", application_id)
      .single();

    if (appError || !application) {
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: "Application not found" 
        }),
        { 
          status: 404, 
          headers: { ...corsHeaders, "Content-Type": "application/json" } 
        }
      );
    }

    // =====================================================
    // INSERT TASK
    // =====================================================
    const { data: task, error: insertError } = await supabase
      .from("tasks")
      .insert({
        related_id: application_id,
        tenant_id: application.tenant_id,
        type: task_type,
        title: title || `${task_type.charAt(0).toUpperCase() + task_type.slice(1)} task`,
        description: description || null,
        due_at: due_at,
        status: "pending",
      })
      .select()
      .single();

    if (insertError) {
      console.error("Insert error:", insertError);
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: "Failed to create task", 
          details: insertError.message 
        }),
        { 
          status: 500, 
          headers: { ...corsHeaders, "Content-Type": "application/json" } 
        }
      );
    }

    // =====================================================
    // EMIT REALTIME BROADCAST EVENT
    // =====================================================
    const channel = supabase.channel("tasks");
    await channel.send({
      type: "broadcast",
      event: "task.created",
      payload: {
        task_id: task.id,
        application_id: application_id,
        task_type: task_type,
        due_at: due_at,
        created_at: task.created_at,
      },
    });

    // =====================================================
    // SUCCESS RESPONSE
    // =====================================================
    return new Response(
      JSON.stringify({ 
        success: true, 
        task_id: task.id,
        task: task
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, "Content-Type": "application/json" } 
      }
    );

  } catch (error) {
    console.error("Unexpected error:", error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error"
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, "Content-Type": "application/json" } 
      }
    );
  }
});