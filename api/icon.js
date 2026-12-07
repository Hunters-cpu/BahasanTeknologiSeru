const PROJECT = "bisnis-portofolioku";
const KEY = "AIzaSyAJFzhiJg0Y1DfH_gRo98yqTtEfYaqwcUE";

module.exports = async (req, res) => {
  const id = String((req.query && req.query.id) || "").trim();
  const fallback = () => { res.statusCode = 302; res.setHeader("Location", "/og-image.png"); res.end(); };
  if(!/^[A-Za-z0-9]{10,40}$/.test(id)) return fallback();
  try{
    const r = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/apps/${id}?key=${KEY}`);
    if(!r.ok) return fallback();
    const u = (await r.json()).fields?.iconUrl?.stringValue || "";
    const m = u.match(/^data:(image\/(?:png|webp|jpeg));base64,([A-Za-z0-9+/=]+)$/);
    if(!m) return fallback();
    res.statusCode = 200;
    res.setHeader("Content-Type", m[1]);
    res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
    res.end(Buffer.from(m[2], "base64"));
  }catch(e){ fallback(); }
};
