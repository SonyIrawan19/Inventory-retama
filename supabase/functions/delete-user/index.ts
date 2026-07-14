import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { user_id } = await req.json();

    if (!user_id) {
      return new Response(
        JSON.stringify({ error: "User ID wajib diisi" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const adminHeaders = {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${supabaseServiceKey}`,
      "apikey": supabaseServiceKey,
    };

    // Delete from user_profiles first (FK constraint)
    const profileDeleteRes = await fetch(
      `${supabaseUrl}/rest/v1/user_profiles?id=eq.${user_id}`,
      { method: "DELETE", headers: adminHeaders },
    );

    if (!profileDeleteRes.ok) {
      const errText = await profileDeleteRes.text();
      return new Response(
        JSON.stringify({ error: `Gagal menghapus profil user: ${errText}` }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Delete from auth.users via admin API
    const authDeleteRes = await fetch(`${supabaseUrl}/auth/v1/admin/users/${user_id}`, {
      method: "DELETE",
      headers: adminHeaders,
    });

    if (!authDeleteRes.ok) {
      const errBody = await authDeleteRes.json();
      const msg = errBody?.msg || errBody?.message || "Gagal menghapus akun Authentication";
      return new Response(
        JSON.stringify({ error: `Gagal menghapus akun Authentication: ${msg}` }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    return new Response(
      JSON.stringify({ success: true, message: "User berhasil dihapus" }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    console.error("Error:", err);
    return new Response(
      JSON.stringify({ error: err.message || "Terjadi kesalahan saat menghapus user" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
