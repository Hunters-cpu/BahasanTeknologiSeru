// Membuat token unggahan Vercel Blob. Hanya admin (dicek ke Firestore memakai token Firebase pemanggil).
const PROJECT = "bisnis-portofolioku";
const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/admins/`;

async function isAdmin(tok){
  try{
    if(!tok || typeof tok !== "string") return false;
    const payload = JSON.parse(Buffer.from(tok.split(".")[1], "base64url").toString("utf8"));
    const uid = payload.user_id || payload.sub;
    if(!uid || !/^[A-Za-z0-9_-]{10,64}$/.test(uid)) return false;
    const r = await fetch(BASE + uid, { headers: { Authorization: "Bearer " + tok } });
    if(!r.ok) return false;
    const d = await r.json();
    return d.fields?.active?.booleanValue === true;
  }catch(_){ return false; }
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "private, no-store");
  try{
    if(req.method !== "POST") return res.status(405).json({ error: "metode salah" });
    const { handleUpload } = await import("@vercel/blob/client");
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    const json = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        if(!(await isAdmin(clientPayload))) throw new Error("Tidak diizinkan");
        if(!/^apk\/[A-Za-z0-9._-]{1,150}$/.test(pathname)) throw new Error("Nama file tidak valid");
        return {
          allowedContentTypes: ["application/vnd.android.package-archive", "application/octet-stream", "application/zip"],
          maximumSizeInBytes: 600 * 1024 * 1024,
          addRandomSuffix: true
        };
      },
      onUploadCompleted: async () => {}
    });
    res.status(200).json(json);
  }catch(e){
    res.status(400).json({ error: String(e && e.message || e) });
  }
};
