export default async function handler(req, res) {
  const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_ANON_KEY;

  if (!SUPABASE_URL || !SUPABASE_KEY) {
    return res.status(500).json({ error: "Konfigurasi Supabase belum diatur di Vercel." });
  }

  const endpoint = `${SUPABASE_URL}/rest/v1/parking_status?id=eq.1`;
  const headers = {
    apikey: SUPABASE_KEY,
    Authorization: `Bearer ${SUPABASE_KEY}`,
    "Content-Type": "application/json",
  };

  try {
    // 1. Ambil status parkir terbaru
    if (req.method === "GET") {
      const response = await fetch(endpoint, { headers });
      const data = await response.json();
      return res.status(response.status).json(data);
    }

    // 2. Kirim perintah kontrol (hanya izinkan perintah tertentu)
    if (req.method === "PATCH") {
      const { command } = req.body || {};
      const allowedCommands = ["TOGGLE_GATE", "RESET"];

      if (!allowedCommands.includes(command)) {
        return res.status(400).json({ error: "Perintah tidak valid." });
      }

      const response = await fetch(endpoint, {
        method: "PATCH",
        headers: { ...headers, Prefer: "return=minimal" },
        body: JSON.stringify({ command }),
      });

      return res.status(response.status).json({ ok: response.ok });
    }

    return res.status(405).json({ error: "Method tidak diizinkan." });
  } catch (err) {
    return res.status(500).json({ error: "Gagal terhubung ke database." });
  }
}