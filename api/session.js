const code = Buffer.from(require("./_adminCode.js"), "base64").toString("utf8");
const PROJECT = "bisnis-portofolioku";
const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/admins/`;

// Semua pemanggil non-admin mendapat jawaban biasa yang sama persis
function notFound(res){
  res.statusCode = 200;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "private, no-store");
  res.end('{"ok":true}');
}

module.exports = async (req, res) => {
  try{
    const h = req.headers.authorization || "";
    if(!h.startsWith("Bearer ")) return notFound(res);
    const tok = h.slice(7);
    const payload = JSON.parse(Buffer.from(tok.split(".")[1], "base64url").toString("utf8"));
    const uid = payload.user_id || payload.sub;
    if(!uid || !/^[A-Za-z0-9_-]{10,64}$/.test(uid)) return notFound(res);
    // Token tidak diverifikasi di sini: Firestore memverifikasinya, dan aturan hanya mengizinkan membaca dokumen milik uid sendiri.
    const auth = { Authorization: "Bearer " + tok };
    let r = await fetch(BASE + uid, { headers: auth });
    if(r.status === 404 && payload.email){
      // Dokumen belum ada: coba buat. Aturan database hanya menerima email pemilik yang sudah terverifikasi.
      r = await fetch(BASE.slice(0, -1) + "?documentId=" + uid, {
        method: "POST",
        headers: { ...auth, "Content-Type": "application/json" },
        body: JSON.stringify({ fields: { email: { stringValue: String(payload.email) }, active: { booleanValue: true } } })
      });
    }
    if(!r.ok) return notFound(res);
    const d = await r.json();
    if(d.fields?.active?.booleanValue !== true) return notFound(res);
    res.statusCode = 200;
    res.setHeader("Content-Type", "text/javascript; charset=utf-8");
    res.setHeader("Cache-Control", "private, no-store");
    res.end(code);
  }catch(e){
    notFound(res);
  }
};
