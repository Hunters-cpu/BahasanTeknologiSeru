const PROJECT = "bisnis-portofolioku";
const KEY = "AIzaSyAJFzhiJg0Y1DfH_gRo98yqTtEfYaqwcUE";
const DOC = id => `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/apps/${id}?key=${KEY}`;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

module.exports = async (req, res) => {
  const id = String((req.query && req.query.id) || "").trim();
  if(!/^[A-Za-z0-9]{10,40}$/.test(id)){ res.statusCode = 302; res.setHeader("Location", "/"); return res.end(); }
  let name = "Bahasan Teknologi Seru", desc = "Download aplikasi yang dibahas, request topik, dan gabung saluran.", hasIcon = false;
  try{
    const r = await fetch(DOC(id));
    if(r.ok){
      const f = (await r.json()).fields || {};
      name = f.name?.stringValue || name;
      desc = f.desc?.stringValue || desc;
      hasIcon = /^data:image\/(png|webp|jpeg);base64,/.test(f.iconUrl?.stringValue || "");
    }
  }catch(e){}
  const origin = `https://${req.headers["x-forwarded-host"] || req.headers.host}`;
  const title = `${name} | Bahasan Teknologi Seru`;
  const d = desc.replace(/\s+/g, " ").slice(0, 160);
  const img = hasIcon ? `${origin}/api/icon?id=${id}` : `${origin}/og-image.png`;
  const card = hasIcon ? "summary" : "summary_large_image";
  res.statusCode = 200;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=3600");
  res.end(`<!doctype html><html lang="id"><head><meta charset="utf-8">
<title>${esc(title)}</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="${esc(d)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Bahasan Teknologi Seru">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(d)}">
<meta property="og:url" content="${origin}/app/${id}">
<meta property="og:image" content="${esc(img)}">
<meta name="twitter:card" content="${card}">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(d)}">
<meta name="twitter:image" content="${esc(img)}">
<meta http-equiv="refresh" content="0;url=/#app-${id}">
<script>location.replace("/#app-${id}")</script>
</head><body><a href="/#app-${id}">${esc(name)}</a></body></html>`);
};
