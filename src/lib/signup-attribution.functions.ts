import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getSignupAttributions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: admin } = await context.supabase.rpc("is_admin");
    if (admin !== true) throw new Error("Forbidden");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows, error } = await supabaseAdmin
      .from("user_profiles")
      .select("user_id,signup_created_at,signup_utm_source,signup_utm_medium,signup_utm_campaign,signup_utm_content,signup_fbclid")
      .not("signup_created_at", "is", null)
      .order("signup_created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error("Unable to load signup attribution.");

    const { data: authUsers } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    const emails = new Map((authUsers?.users ?? []).map((user) => [user.id, user.email ?? null]));
    return {
      signups: rows.map((row) => ({
        userId: row.user_id,
        email: emails.get(row.user_id) ?? null,
        createdAt: row.signup_created_at!,
        source: row.signup_utm_source,
        medium: row.signup_utm_medium,
        campaign: row.signup_utm_campaign,
        content: row.signup_utm_content,
        fbclid: row.signup_fbclid,
      })),
    };
  });
