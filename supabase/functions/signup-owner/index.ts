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
    const {
      email,
      password,
      full_name,
      username,
      phone,
      position,
      role,
    } = await req.json();

    // --- Validation ---
    if (!email || !password || !full_name) {
      return new Response(
        JSON.stringify({ error: "Email, password, dan nama lengkap wajib diisi" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    if (password.length < 8) {
      return new Response(
        JSON.stringify({ error: "Password minimal 8 karakter" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const userRole = role || "employee";
    if (!["owner", "admin", "employee"].includes(userRole)) {
      return new Response(
        JSON.stringify({ error: "Role tidak valid. Gunakan: owner, admin, atau employee" }),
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

    // --- Check duplicate email in user_profiles ---
    const emailCheckRes = await fetch(
      `${supabaseUrl}/rest/v1/user_profiles?email=eq.${encodeURIComponent(email)}&select=id`,
      { headers: adminHeaders },
    );
    const emailCheckData = await emailCheckRes.json();
    if (emailCheckData && emailCheckData.length > 0) {
      return new Response(
        JSON.stringify({ error: "Email sudah digunakan" }),
        { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // --- Check duplicate username in user_profiles ---
    if (username) {
      const usernameCheckRes = await fetch(
        `${supabaseUrl}/rest/v1/user_profiles?username=eq.${encodeURIComponent(username)}&select=id`,
        { headers: adminHeaders },
      );
      const usernameCheckData = await usernameCheckRes.json();
      if (usernameCheckData && usernameCheckData.length > 0) {
        return new Response(
          JSON.stringify({ error: "Username sudah digunakan" }),
          { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
    }

    // --- Create auth user via admin API ---
    const createUserRes = await fetch(`${supabaseUrl}/auth/v1/admin/users`, {
      method: "POST",
      headers: adminHeaders,
      body: JSON.stringify({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name },
      }),
    });

    if (!createUserRes.ok) {
      const errBody = await createUserRes.json();
      const msg = errBody?.msg || errBody?.message || "Gagal membuat akun Authentication";
      // Detect duplicate email at auth level
      if (msg.toLowerCase().includes("already") || msg.toLowerCase().includes("been taken")) {
        return new Response(
          JSON.stringify({ error: "Email sudah terdaftar di Authentication" }),
          { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
      return new Response(
        JSON.stringify({ error: `Gagal membuat akun Authentication: ${msg}` }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const userData = await createUserRes.json();
    const userId = userData.id;

    // --- Create user_profiles row with same id ---
    const profileRes = await fetch(`${supabaseUrl}/rest/v1/user_profiles`, {
      method: "POST",
      headers: { ...adminHeaders, "Prefer": "return=representation" },
      body: JSON.stringify({
        id: userId,
        full_name,
        username: username || email.split("@")[0],
        email,
        phone: phone || null,
        position: position || null,
        role: userRole,
        status: "active",
      }),
    });

    if (!profileRes.ok) {
      const profileError = await profileRes.text();
      console.error("Profile creation error:", profileError);

      // Rollback: delete the auth user
      await fetch(`${supabaseUrl}/auth/v1/admin/users/${userId}`, {
        method: "DELETE",
        headers: adminHeaders,
      });

      return new Response(
        JSON.stringify({ error: "Gagal membuat profil user: " + profileError }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const roleLabel = userRole === "owner" ? "Owner" : userRole === "admin" ? "Admin Gudang" : "Karyawan";

    return new Response(
      JSON.stringify({
        success: true,
        message: `Akun ${roleLabel} berhasil dibuat`,
        user: { id: userId, email, full_name, role: userRole },
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    console.error("Error:", err);
    return new Response(
      JSON.stringify({ error: err.message || "Terjadi kesalahan saat membuat user" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
