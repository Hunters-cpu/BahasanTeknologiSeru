// Membuat rilis GitHub untuk unggahan APK. Hanya admin (dicek ke Firestore dengan token pemanggil).
const PROJECT = "bisnis-portofolioku";
const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/admins/`;

function send(res, code, obj){
  res.statusCode = code;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "private, no-store");
  res.end(JSON.stringify(obj));
}
async function readBody(req){
  if(req.body && typeof req.body === "object") return req.body;
  let s = ""; for await (const c of req) s += c;
  try{ return JSON.parse(s || "{}"); }catch(_){ return {}; }
}

module.exports = async (req, res) => {
  try{
    if(req.method !== "POST") return send(res, 405, { error: "metode salah" });
    const h = req.headers.authorization || "";
    if(!h.startsWith("Bearer ")) return send(res, 404, { error: "tidak ditemukan" });
    const tok = h.slice(7);
    const payload = JSON.parse(Buffer.from(tok.split(".")[1], "base64url").toString("utf8"));
    const uid = payload.user_id || payload.sub;
    if(!uid || !/^[A-Za-z0-9_-]{10,64}$/.test(uid)) return send(res, 404, { error: "tidak ditemukan" });
    const r = await fetch(BASE + uid, { headers: { Authorization: "Bearer " + tok } });
    if(!r.ok) return send(res, 404, { error: "tidak ditemukan" });
    const d = await r.json();
    if(d.fields?.active?.booleanValue !== true) return send(res, 404, { error: "tidak ditemukan" });

    const GH_TOKEN = (process.env.GH_TOKEN || "").trim();
    // Terima "user/repo" maupun URL penuh https://github.com/user/repo(.git)
    const GH_REPO = (process.env.GH_REPO || "").trim().replace(/^https?:\/\/(www\.)?github\.com\//i, "").replace(/\.git$/i, "").replace(/\/+$/, "");
    if(!GH_TOKEN || !GH_REPO || !/^[\w.-]+\/[\w.-]+$/.test(GH_REPO))
      return send(res, 500, { error: "GH_TOKEN / GH_REPO belum diisi di Vercel (Settings > Environment Variables)" });

    const b = await readBody(req);
    const title = String(b.title || "APK").slice(0, 80);
    const version = String(b.version || "").slice(0, 40);
    const tag = "apk-" + Date.now();
    const cr = await fetch(`https://api.github.com/repos/${GH_REPO}/releases`, {
      method: "POST",
      headers: { Authorization: "Bearer " + GH_TOKEN, Accept: "application/vnd.github+json", "Content-Type": "application/json", "User-Agent": "bts-site" },
      body: JSON.stringify({ tag_name: tag, name: `${title} ${version}`.trim(), body: "Diunggah dari panel Bahasan Teknologi Seru", draft: false, prerelease: false })
    });
    const rel = await cr.json();
    if(!cr.ok || !rel.upload_url) return send(res, 502, { error: "GitHub: " + (rel.message || cr.status) });
    send(res, 200, { uploadUrl: String(rel.upload_url).replace(/\{.*$/, ""), token: GH_TOKEN, releaseId: rel.id });
  }catch(e){
    send(res, 500, { error: "gagal: " + (e.message || e) });
  }
};
