import { getApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { collection, doc, onSnapshot, addDoc, updateDoc, deleteDoc, setDoc, serverTimestamp, getCountFromServer, writeBatch } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const CSS = `
  .admin-item{flex-wrap:wrap}
  .admin-item-info{flex:1 1 200px;min-width:0}
  .admin-actions{margin-left:auto}
  .btn-danger{background:#fee2e2;color:var(--danger);border-color:#fecaca}
  .btn-danger:hover{background:var(--danger);color:#fff}

  .btn-xs{padding:.38rem .72rem;font-size:.75rem}

  .admin-badge{
    display:inline-flex;align-items:center;gap:.3rem;
    padding:.16rem .5rem;border-radius:999px;
    background:rgba(255,77,28,.14);color:var(--accent);
    font-size:.68rem;font-weight:700;letter-spacing:.04em;text-transform:uppercase;
  }


  /* Dropzone APK */
  .apk-drop{
    border:1.5px dashed #c8bcaa;border-radius:16px;background:var(--card);
    padding:1rem;margin-bottom:.9rem;display:flex;align-items:center;gap:.9rem;
    cursor:pointer;transition:border-color .2s, background .2s;
  }
  .apk-drop:hover{border-color:var(--accent);background:var(--paper-2)}
  .apk-preview{
    width:52px;height:52px;border-radius:14px;background:var(--paper-2);border:1px solid var(--line);
    display:grid;place-items:center;flex:0 0 auto;overflow:hidden;color:var(--muted);
  }
  .apk-preview img{width:100%;height:100%;object-fit:cover}
  .apk-info{min-width:0;flex:1}
  .apk-info b{display:block;font-size:.86rem;color:var(--ink)}
  .apk-info span{display:block;font-size:.76rem;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}

  .stat-cards{display:grid;grid-template-columns:repeat(3,1fr);gap:.7rem;margin-bottom:1rem}
  @media(max-width:520px){ .stat-cards{grid-template-columns:1fr 1fr} }
  .stat-mini{
    background:var(--card);border:1px solid var(--line);border-radius:16px;padding:1rem;
  }
  .stat-mini span{font-size:.74rem;font-weight:600;color:var(--muted);display:block}
  .stat-mini b{font-size:1.45rem;font-weight:800;letter-spacing:-.03em;color:var(--ink)}

  .admin-list{display:flex;flex-direction:column;gap:.55rem;margin-top:.9rem}
  .admin-item{
    background:var(--card);border:1px solid var(--line);border-radius:14px;
    padding:.75rem .9rem;display:flex;align-items:center;justify-content:space-between;gap:.75rem;
  }
  .admin-item-info{display:flex;align-items:center;gap:.65rem;min-width:0}
  .admin-item-ico{
    width:36px;height:36px;border-radius:10px;background:var(--paper-2);
    display:grid;place-items:center;flex:0 0 auto;overflow:hidden;color:var(--ink);
  }
  .admin-item-ico img{width:100%;height:100%;object-fit:cover}
  .admin-item-title{font-weight:700;font-size:.87rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .admin-item-sub{font-size:.73rem;color:var(--muted)}
  .admin-actions{display:flex;gap:.35rem;flex:0 0 auto}


  .bars{display:flex;align-items:flex-end;gap:.5rem;height:130px;margin-top:.6rem}
  .bar{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;gap:.3rem;font-size:.68rem;color:var(--muted)}
  .bar i{display:block;width:100%;max-width:34px;background:var(--accent);border-radius:8px 8px 3px 3px;min-height:3px}
  .bar em{font-style:normal;font-weight:700;color:var(--ink);font-size:.72rem}
  .upbar{height:6px;border-radius:99px;background:var(--paper-2);overflow:hidden;margin-top:.5rem;display:none}
  .upbar i{display:block;height:100%;width:0;background:var(--accent);transition:width .15s}
`;
const HTML = `<div style="margin-bottom:.8rem"><span class="admin-badge">Admin</span></div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:.5rem;flex-wrap:wrap;margin-bottom:1rem">
        <span style="font-size:.82rem;color:var(--muted)">Login sebagai <strong id="adminEmailDisplay" style="color:var(--ink)"></strong></span>
        <button type="button" class="btn btn-line btn-xs" id="adminLogoutBtn">Logout</button>
      </div>

      <div class="tabs">
        <button type="button" class="tab-btn active" data-admin-tab="apps">Upload &amp; Aplikasi</button>
        <button type="button" class="tab-btn" data-admin-tab="links">Link &amp; Tombol</button>
        <button type="button" class="tab-btn" data-admin-tab="reports">Laporan <span id="rpCount"></span></button>
        <button type="button" class="tab-btn" data-admin-tab="more">Lainnya</button>
        <button type="button" class="tab-btn" data-admin-tab="stats">Statistik</button>
      </div>

      <!-- ADMIN TAB 1: UPLOAD APK (AUTO DETEKSI ICON) & KELOLA APLIKASI -->
      <div id="admin-tab-apps">
        <form id="appForm">
          <input type="hidden" id="editId">
          <input type="hidden" id="fIconDataUrl">

          <!-- UPLOAD APK DENGAN DETEKSI ICON OTOMATIS -->
          <label class="apk-drop" for="apkFileInput">
            <div class="apk-preview" id="apkIconPreview">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg>
            </div>
            <div class="apk-info">
              <b id="apkDropTitle">Pilih File APK untuk Upload &amp; Deteksi Ikon Otomatis</b>
              <span id="apkDropSub">Ikon aplikasi &amp; ukuran file otomatis terdeteksi tanpa perlu upload logo terpisah</span>
            </div>
            <input type="file" id="apkFileInput" accept=".apk,application/vnd.android.package-archive" style="display:none">
          </label>
          <label style="display:flex;gap:.55rem;align-items:flex-start;font-size:.8rem;color:var(--ink-soft);margin:.2rem 0 .9rem;cursor:pointer">
            <input type="checkbox" id="onlyIcon" checked style="margin-top:.2rem">
            <span>Pakai link resmi di kolom bawah. File APK yang dipilih hanya dibaca untuk ikon, nama dan versi, tidak diunggah. Hilangkan centang untuk mengunggah APK ke GitHub Releases dan link download terisi otomatis.</span>
          </label>
          <div class="upbar" id="upBar"><i id="upBarFill"></i></div>

          <div class="form-grid">
            <div class="field">
              <label for="fName">Nama Aplikasi *</label>
              <input type="text" id="fName" placeholder="Contoh: Auvalys" required>
            </div>
            <div class="field">
              <label for="fCategory">Kategori *</label>
              <input type="text" id="fCategory" list="catSuggestions" placeholder="Multimedia / Utility" required>
              <datalist id="catSuggestions">
                <option value="Multimedia">
                <option value="Developer">
                <option value="Browser">
                <option value="Utility">
                <option value="Keamanan">
                <option value="Produktivitas">
              </datalist>
            </div>
          </div>

          <div class="form-grid">
            <div class="field">
              <label for="fVersion">Versi</label>
              <input type="text" id="fVersion" placeholder="v1.0.0">
            </div>
            <div class="field">
              <label for="fSize">Ukuran File</label>
              <input type="text" id="fSize" placeholder="Otomatis terisi saat pilih APK">
            </div>
          </div>

          <div class="field">
            <label for="fLink">Link Download Resmi (website resmi developer atau rilis resminya; terisi otomatis jika APK diunggah sendiri) *</label>
            <input type="url" id="fLink" placeholder="https://..." required>
          </div>

          <div class="field">
            <label for="fDesc">Deskripsi Singkat *</label>
            <textarea id="fDesc" placeholder="Jelaskan kegunaan aplikasinya..." required></textarea>
          </div>
          <div class="field">
            <label for="fDetail">Deskripsi lengkap untuk halaman detail (opsional)</label>
            <textarea id="fDetail" rows="6" maxlength="2000" placeholder="Fitur utama, cara pakai, catatan pemasangan, dll. Enter untuk baris baru."></textarea>
          </div>

          <div style="display:flex;gap:.5rem;flex-wrap:wrap">
            <button type="submit" class="btn btn-accent btn-sm" id="saveAppBtn" style="flex:1">Simpan Aplikasi</button>
            <button type="button" class="btn btn-line btn-sm" id="cancelEditBtn" style="display:none">Batal Edit</button>
          </div>
        </form>

        <div style="margin-top:1.2rem;padding-top:1rem;border-top:1px dashed var(--line);display:flex;align-items:center;justify-content:space-between;gap:.5rem;flex-wrap:wrap">
          <span style="font-size:.8rem;font-weight:700;color:var(--muted)">Daftar Aplikasi (<span id="adminAppsCount">0</span>)</span>
          
        
          <span style="display:flex;gap:.6rem;align-items:center">
            <label style="font-size:.76rem;display:flex;gap:.3rem;align-items:center;cursor:pointer"><input type="checkbox" id="selAll"> Pilih semua</label>
            <button type="button" class="btn btn-danger btn-xs" id="bulkDelBtn">Hapus terpilih</button>
          </span>
        </div>

        <div class="admin-list" id="adminAppList"></div>
      </div>

      <!-- ADMIN TAB 2: GANTI LINK & TAMBAH TOMBOL BARU -->
      <div id="admin-tab-links" style="display:none">
        <form id="linksForm" style="margin-bottom:1.4rem;padding-bottom:1.2rem;border-bottom:1px dashed var(--line)">
          <div style="font-size:.85rem;font-weight:700;margin-bottom:.7rem">Pengaturan Tautan Utama</div>
          <div class="field">
            <label for="lChannel">Link Saluran (WhatsApp / Telegram)</label>
            <input type="url" id="lChannel" placeholder="https://whatsapp.com/channel/...">
          </div>
          <div class="field">
            <label for="lTiktok">Link TikTok</label>
            <input type="url" id="lTiktok" placeholder="https://www.tiktok.com/@...">
          </div>
          <div class="field">
            <label for="lTelegram">Link Grup Telegram</label>
            <input type="url" id="lTelegram" placeholder="https://t.me/...">
          </div>
          <div class="field">
            <label for="lDonate">Link Donasi</label>
            <input type="url" id="lDonate" placeholder="https://www.support-o51w.web.id/">
          </div>
          <div class="field">
            <label for="lRequest">Link Request Topik (boleh sama dengan donasi)</label>
            <input type="url" id="lRequest" placeholder="Boleh sama dengan link donasi">
          </div>
          <button type="submit" class="btn btn-ink btn-block btn-sm" id="saveLinksBtn">Simpan Tautan Utama</button>
        </form>

        <div>
          <div style="font-size:.85rem;font-weight:700;margin-bottom:.7rem">Tambahkan Tombol Baru di Halaman Utama</div>
          <form id="customBtnForm">
            <div class="form-grid">
              <div class="field">
                <label for="cbLabel">Teks Tombol *</label>
                <input type="text" id="cbLabel" placeholder="Contoh: Grup Diskusi" required>
              </div>
              <div class="field">
                <label for="cbStyle">Gaya Warna</label>
                <select id="cbStyle">
                  <option value="btn-line">Putih (Outline)</option>
                  <option value="btn-ink">Hitam (Ink)</option>
                  <option value="btn-accent">Oranye (Accent)</option>
                </select>
              </div>
            </div>
            <div class="field">
              <label for="cbUrl">URL Tujuan Tombol *</label>
              <input type="url" id="cbUrl" placeholder="https://..." required>
            </div>
            <input type="hidden" id="cbEditId">
            <div style="display:flex;gap:.5rem">
              <button type="submit" class="btn btn-accent btn-sm" id="saveCbBtn" style="flex:1">Tambah Tombol Baru</button>
              <button type="button" class="btn btn-line btn-sm" id="cancelCbBtn" style="display:none">Batal</button>
            </div>
          </form>

          <div class="admin-list" id="adminCustomBtnsList"></div>
        </div>
      </div>

      <!-- ADMIN TAB 3: STATISTIK PENGUNJUNG -->
      <div id="admin-tab-reports" style="display:none">
        <p style="font-size:.8rem;color:var(--muted);margin-bottom:.8rem">Laporan link rusak dari pengunjung, dikelompokkan per aplikasi. Perbaiki link lalu tekan Selesai.</p>
        <div class="admin-list" id="reportList"></div>
      </div>

      <div id="admin-tab-more" style="display:none">
        <form id="annForm" style="background:var(--card);border:1px solid var(--line);border-radius:16px;padding:1rem;margin-bottom:1rem">
          <div style="font-size:.86rem;font-weight:700;margin-bottom:.7rem">Pengumuman di atas halaman</div>
          <div class="field"><label for="annInText">Teks pengumuman</label><input type="text" id="annInText" maxlength="160" placeholder="Video baru: SmoothCam sudah tayang"></div>
          <div class="field"><label for="annInUrl">Link (opsional)</label><input type="url" id="annInUrl" placeholder="https://..."></div>
          <label style="display:flex;gap:.5rem;align-items:center;font-size:.82rem;margin-bottom:.9rem;cursor:pointer"><input type="checkbox" id="annInActive" checked> Tampilkan pengumuman</label>
          <button type="submit" class="btn btn-accent btn-sm btn-block">Simpan Pengumuman</button>
        </form>
        <div style="background:var(--card);border:1px solid var(--line);border-radius:16px;padding:1rem">
          <div style="font-size:.86rem;font-weight:700;margin-bottom:.3rem">Cadangan data</div>
          <p style="font-size:.78rem;color:var(--muted);margin-bottom:.8rem">Unduh semua aplikasi, tombol, link, dan pengumuman ke satu file. File itu bisa dipulihkan kapan saja.</p>
          <div style="display:flex;gap:.5rem;flex-wrap:wrap">
            <button type="button" class="btn btn-ink btn-sm" id="exportBtn">Unduh Cadangan</button>
            <label class="btn btn-line btn-sm" style="cursor:pointer">Pulihkan dari File<input type="file" id="importInput" accept="application/json,.json" style="display:none"></label>
          </div>
        </div>
      </div>

      <div id="admin-tab-stats" style="display:none">
        <div class="stat-cards">
          <div class="stat-mini"><span>Total Pengunjung (per perangkat)</span><b id="admTotalVisits">0</b></div>
          <div class="stat-mini"><span>Pengunjung Baru Hari Ini</span><b id="admTodayVisits">0</b></div>
          <div class="stat-mini"><span>Pengunjung Baru 7 Hari</span><b id="admWeekVisits">0</b></div>
          <div class="stat-mini"><span>Total Aplikasi</span><b id="admTotalApps">0</b></div>
          <div class="stat-mini"><span>Member Terdaftar</span><b id="admUsers">0</b></div>
          <div class="stat-mini"><span>Kunjungan Terakhir</span><b id="admLast" style="font-size:.9rem">-</b></div>
        </div>
        <div style="background:var(--card);border:1px solid var(--line);border-radius:16px;padding:1rem">
          <div style="font-size:.82rem;font-weight:700">Pengunjung baru per hari</div>
          <div class="bars" id="admBars"></div>
          <p style="font-size:.76rem;color:var(--muted);margin-top:.8rem">Satu perangkat dihitung satu pengunjung, sekali saja, baik sudah daftar maupun belum. Angka tidak pernah berkurang. Data tersimpan di Firebase.</p>
        </div>
        <div style="background:var(--card);border:1px solid var(--line);border-radius:16px;padding:1rem;margin-top:.8rem">
          <div style="font-size:.82rem;font-weight:700">Aplikasi paling banyak diunduh</div>
          <div id="admTop" style="margin-top:.6rem"></div>
        </div>
      </div>
    `;
const dayKey = d => d.toISOString().slice(0, 10);

function loadJsZip(){
  if(window.JSZip) return Promise.resolve();
  return new Promise((res, rej)=>{
    const s = document.createElement("script");
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js";
    s.onload = res; s.onerror = () => rej(new Error("JSZip gagal dimuat"));
    document.head.appendChild(s);
  });
}

export default function mount(ctx){
  const { db, user, $, esc, showToast, renderAppIconHtml, getApps, getButtons, getConfig } = ctx;
  let selectedApkFile = null;
  const unsubs = [];

  const style = document.createElement("style");
  style.id = "x-style";
  style.textContent = CSS;
  document.head.appendChild(style);

  const slot = $("#extraSlot");
  slot.innerHTML = HTML;
  slot.style.display = "block";
  $("#guestAuthView").style.display = "none";
  $("#userProfileView").style.display = "none";
  $("#accountBtnText").textContent = "Dashboard";
  $("#modalTitle").textContent = "Dashboard Admin";
  $("#adminEmailDisplay").textContent = user.email;
  $("#adminLogoutBtn").addEventListener("click", ctx.logout);

  // Switch Admin Tabs
document.querySelectorAll("[data-admin-tab]").forEach(btn=>{
  btn.addEventListener("click", ()=>{
    document.querySelectorAll("[data-admin-tab]").forEach(b=>b.classList.remove("active"));
    btn.classList.add("active");
    const target = btn.dataset.adminTab;
    ["apps", "links", "reports", "more", "stats"].forEach(t=>{
      $(`#admin-tab-${t}`).style.display = t === target ? "block" : "none";
    });
  });
});



  function formatBytes(bytes){
  if(!bytes) return "";
  const mb = bytes / (1024 * 1024);
  return mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;
}

/* ---------- Parser AndroidManifest.xml biner (AXML): package, versi, nama ---------- */
function parseAxml(ab){
  try{
    const dv = new DataView(ab), u8 = new Uint8Array(ab);
    if(dv.getUint16(0, true) !== 0x0003) return null;
    let off = dv.getUint16(2, true);
    const strings = [];
    const info = {};
    while(off + 8 <= ab.byteLength){
      const type = dv.getUint16(off, true);
      const size = dv.getUint32(off + 4, true);
      if(size < 8) break;
      if(type === 0x0001){
        const count = dv.getUint32(off + 8, true);
        const utf8 = (dv.getUint32(off + 16, true) & 0x100) !== 0;
        const strStart = off + dv.getUint32(off + 20, true);
        for(let i = 0; i < count; i++){
          let p = strStart + dv.getUint32(off + 28 + i * 4, true);
          if(utf8){
            let l = u8[p++]; if(l & 0x80) l = ((l & 0x7f) << 8) | u8[p++];
            let b = u8[p++]; if(b & 0x80) b = ((b & 0x7f) << 8) | u8[p++];
            strings.push(new TextDecoder("utf-8").decode(u8.subarray(p, p + b)));
          }else{
            let l = dv.getUint16(p, true); p += 2;
            if(l & 0x8000){ l = ((l & 0x7fff) << 16) | dv.getUint16(p, true); p += 2; }
            let s = ""; for(let k = 0; k < l; k++) s += String.fromCharCode(dv.getUint16(p + k * 2, true));
            strings.push(s);
          }
        }
      }else if(type === 0x0102){
        const name = strings[dv.getUint32(off + 20, true)];
        const aStart = dv.getUint16(off + 24, true);
        const aSize = dv.getUint16(off + 26, true) || 20;
        const aCount = dv.getUint16(off + 28, true);
        const attrs = {};
        for(let i = 0; i < aCount; i++){
          const b = off + 16 + aStart + i * aSize;
          const an = strings[dv.getUint32(b + 4, true)];
          const raw = dv.getUint32(b + 8, true);
          const dt = u8[b + 15];
          const data = dv.getUint32(b + 16, true);
          attrs[an] = dt === 0x03 ? (strings[raw] ?? strings[data]) : (dt === 0x10 ? data : null);
        }
        if(name === "manifest"){ info.package = attrs.package; info.versionName = attrs.versionName; info.versionCode = attrs.versionCode; }
        if(name === "application"){ info.label = typeof attrs.label === "string" ? attrs.label : null; break; }
      }
      off += size;
    }
    return info;
  }catch(e){ return null; }
}

function blobToImage(blob){
  return new Promise((res, rej)=>{
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = ()=>{ URL.revokeObjectURL(url); res(img); };
    img.onerror = ()=>{ URL.revokeObjectURL(url); rej(new Error("gambar rusak")); };
    img.src = url;
  });
}

/* Cari ikon peluncur di dalam APK. Urutan: nama ikon launcher yang jelas -> gambar persegi terbesar di res/ */
async function detectApkIcon(zip){
  const density = p => /xxxhdpi/.test(p) ? 6 : /xxhdpi/.test(p) ? 5 : /xhdpi/.test(p) ? 4 : /hdpi/.test(p) ? 3 : /mdpi/.test(p) ? 2 : /ldpi/.test(p) ? 0 : 1;
  const files = [];
  zip.forEach((path, entry)=>{
    if(entry.dir) return;
    const l = path.toLowerCase();
    if(!/^res\//.test(l) || !/\.(png|webp)$/.test(l)) return;
    if(!/\/(mipmap|drawable)/.test(l)) return;
    const base = l.split("/").pop();
    let score = density(l);
    if(/^ic_launcher(\.|$)/.test(base)) score += 40;
    else if(/launcher|app_icon|appicon/.test(base)) score += 30;
    else if(/^(icon|logo|ic_app)/.test(base)) score += 20;
    else if(/icon|logo/.test(base)) score += 8;
    if(/round/.test(base)) score -= 6;
    if(/foreground|background|monochrome|notification|stat_|badge|banner|splash|ic_menu/.test(base)) score -= 25;
    if(/mipmap/.test(l)) score += 6;
    files.push({ path, entry, score });
  });
  files.sort((a, b)=> b.score - a.score);

  let best = null;
  for(const f of files.slice(0, 14)){
    try{
      const blob = new Blob([await f.entry.async("uint8array")], { type: f.path.toLowerCase().endsWith(".webp") ? "image/webp" : "image/png" });
      const img = await blobToImage(blob);
      const w = img.naturalWidth, h = img.naturalHeight;
      if(w < 48 || Math.abs(w - h) > 2) continue;
      const rank = f.score + Math.min(w, 512) / 64;
      if(!best || rank > best.rank) best = { img, rank, path: f.path, w };
    }catch(_){}
  }
  if(!best) return null;

  const c = document.createElement("canvas");
  c.width = c.height = 192;
  c.getContext("2d").drawImage(best.img, 0, 0, 192, 192);
  return { dataUrl: c.toDataURL("image/png"), path: best.path };
}


  $("#apkFileInput").addEventListener("change", async (e)=>{
  const file = e.target.files?.[0];
  if(!file) return;

  selectedApkFile = file;
  $("#fSize").value = formatBytes(file.size);
  $("#fLink").required = $("#onlyIcon").checked;
  $("#fIconDataUrl").value = "";
  $("#apkDropTitle").textContent = file.name;
  $("#apkDropSub").textContent = "Membaca isi APK untuk mencari ikon & info aplikasi...";

  try{
    await loadJsZip();
    if(file.size > 400 * 1024 * 1024) throw new Error("APK terlalu besar untuk dibaca di browser");
    const zip = await JSZip.loadAsync(file);

    // Info dari AndroidManifest.xml
    const mf = zip.file("AndroidManifest.xml");
    const info = mf ? parseAxml(await mf.async("arraybuffer")) : null;
    if(info){
      if(info.versionName && !$("#fVersion").value.trim()) $("#fVersion").value = "v" + String(info.versionName).replace(/^v/i, "");
      if(info.label && !$("#fName").value.trim()) $("#fName").value = info.label;
    }
    if(!$("#fName").value.trim()){
      $("#fName").value = file.name.replace(/\.apk$/i, "").replace(/[-_]+/g, " ").trim();
    }

    const icon = await detectApkIcon(zip);
    if(icon){
      $("#fIconDataUrl").value = icon.dataUrl;
      $("#apkIconPreview").innerHTML = `<img src="${icon.dataUrl}" alt="Ikon terdeteksi">`;
      $("#apkDropSub").textContent = `Ikon terdeteksi (${icon.path.split("/").pop()})${info?.package ? " • " + info.package : ""} • ${formatBytes(file.size)}`;
      showToast("Ikon aplikasi terdeteksi dari APK");
    }else{
      $("#apkDropSub").textContent = `Ikon tidak ditemukan di APK (kemungkinan ikon vektor). Ikon kategori dipakai • ${formatBytes(file.size)}`;
    }
  }catch(err){
    console.warn("Baca APK:", err);
    if(!$("#fName").value.trim()) $("#fName").value = file.name.replace(/\.apk$/i, "").replace(/[-_]+/g, " ").trim();
    $("#apkDropSub").textContent = `APK siap diunggah (${formatBytes(file.size)}) • ikon tidak bisa dibaca`;
  }
});


  function resetAppForm(){
  $("#appForm").reset();
  $("#editId").value = "";
  $("#fIconDataUrl").value = "";
  selectedApkFile = null;
  $("#onlyIcon").checked = true;
  $("#fLink").required = true;
  $("#upBar").style.display = "none";
  $("#apkDropTitle").textContent = "Pilih File APK untuk Upload & Deteksi Ikon Otomatis";
  $("#apkDropSub").textContent = "Ikon aplikasi & ukuran file otomatis terdeteksi tanpa perlu upload logo terpisah";
  $("#apkIconPreview").innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg>`;
  $("#saveAppBtn").textContent = "Simpan Aplikasi";
  $("#cancelEditBtn").style.display = "none";
}
$("#cancelEditBtn").addEventListener("click", resetAppForm);
$("#onlyIcon").addEventListener("change", ()=>{ $("#fLink").required = $("#onlyIcon").checked || !selectedApkFile; });

$("#appForm").addEventListener("submit", async (e)=>{
  e.preventDefault();
  

  const btn = $("#saveAppBtn");
  btn.disabled = true;

  try{
    let downloadUrl = $("#fLink").value.trim();
    let iconUrl = $("#fIconDataUrl").value || "";

    // Jika ada file APK dipilih, unggah ke GitHub Releases (repo publik) dengan progres
    if(selectedApkFile && !$("#onlyIcon").checked){
      const bar = $("#upBar"), fill = $("#upBarFill");
      bar.style.display = "block"; fill.style.width = "0%";
      try{
        const idt = await user.getIdToken();
        const rel = await fetch("/api/ghrelease", {
          method: "POST",
          headers: { Authorization: "Bearer " + idt, "Content-Type": "application/json" },
          body: JSON.stringify({ file: selectedApkFile.name, title: $("#fName").value.trim(), version: $("#fVersion").value.trim() })
        });
        const info = await rel.json().catch(()=>({}));
        if(!rel.ok || !info.uploadUrl) throw new Error(info.error || ("server " + rel.status));
        const safeName = selectedApkFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const asset = await new Promise((res, rej)=>{
          const x = new XMLHttpRequest();
          x.open("POST", info.uploadUrl + "?name=" + encodeURIComponent(safeName));
          x.setRequestHeader("Authorization", "Bearer " + info.token);
          x.setRequestHeader("Accept", "application/vnd.github+json");
          x.setRequestHeader("Content-Type", "application/vnd.android.package-archive");
          x.upload.onprogress = ev=>{
            if(!ev.lengthComputable) return;
            const pct = Math.round(ev.loaded / ev.total * 100);
            fill.style.width = pct + "%";
            btn.textContent = `Mengunggah APK ${pct}%`;
          };
          x.onload = ()=>{ try{ const j = JSON.parse(x.responseText); (x.status < 300 && j.browser_download_url) ? res(j) : rej(new Error(j.message || ("GitHub " + x.status))); }catch(e){ rej(new Error("GitHub " + x.status)); } };
          x.onerror = ()=>rej(new Error("koneksi ke GitHub ditolak browser"));
          x.send(selectedApkFile);
        });
        downloadUrl = asset.browser_download_url;
        $("#fLink").value = downloadUrl;
      }catch(err){
        bar.style.display = "none";
        throw new Error("Upload APK gagal: " + (err.message || err) + ". Kamu tetap bisa mencentang 'Pakai link resmi' lalu tempel link download manual.");
      }
    }
    if(!downloadUrl) throw new Error("Isi link download atau pilih file APK");

    const payload = {
      name: $("#fName").value.trim(),
      category: $("#fCategory").value.trim(),
      version: $("#fVersion").value.trim(),
      size: $("#fSize").value.trim(),
      link: downloadUrl,
      desc: $("#fDesc").value.trim(),
      detail: $("#fDetail").value.trim().slice(0, 2000),
      iconUrl,
      updatedAt: serverTimestamp()
    };

    const editId = $("#editId").value;
    if(editId){
      await updateDoc(doc(db, "apps", editId), payload);
      showToast("Aplikasi berhasil diperbarui!");
    } else {
      payload.createdAt = serverTimestamp();
      const ords = getApps().map(x => x.order).filter(n => typeof n === "number");
      if(ords.length) payload.order = Math.min(...ords) - 1;
      await addDoc(collection(db, "apps"), payload);
      showToast("Aplikasi baru berhasil ditambahkan!");
    }
    resetAppForm();
  }catch(err){
    showToast("Gagal menyimpan: " + err.message);
  }finally{
    btn.disabled = false;
    btn.textContent = "Simpan Aplikasi";
  }
});

$("#linksForm").addEventListener("submit", async (e)=>{
  e.preventDefault();
  
  const btn = $("#saveLinksBtn");
  btn.disabled = true;
  try{
    for(const id of ["#lChannel","#lTiktok","#lTelegram","#lDonate","#lRequest"]){
      const v = $(id).value.trim();
      if(v && !/^https?:\/\//i.test(v)) throw new Error("Link harus diawali https://");
    }
    await setDoc(doc(db, "settings", "links"), {
      channel: $("#lChannel").value.trim(),
      tiktok: $("#lTiktok").value.trim(),
      telegram: $("#lTelegram").value.trim(),
      donate: $("#lDonate").value.trim(),
      request: $("#lRequest").value.trim(),
      updatedAt: serverTimestamp()
    }, { merge: true });
    showToast("Tautan utama berhasil disimpan!");
  }catch(e){
    showToast("Gagal menyimpan link: " + e.message);
  }finally{
    btn.disabled = false;
  }
});

function resetCbForm(){
  $("#customBtnForm").reset();
  $("#cbEditId").value = "";
  $("#saveCbBtn").textContent = "Tambah Tombol Baru";
  $("#cancelCbBtn").style.display = "none";
}
$("#cancelCbBtn").addEventListener("click", resetCbForm);

$("#customBtnForm").addEventListener("submit", async (e)=>{
  e.preventDefault();
  
  const data = {
    label: $("#cbLabel").value.trim(),
    style: $("#cbStyle").value,
    url: $("#cbUrl").value.trim()
  };
  if(!/^https?:\/\//i.test(data.url)) return showToast("URL harus diawali https://");
  try{
    const id = $("#cbEditId").value;
    if(id){
      await updateDoc(doc(db, "customButtons", id), { ...data, updatedAt: serverTimestamp() });
      showToast("Tombol diperbarui");
    }else{
      await addDoc(collection(db, "customButtons"), { ...data, createdAt: serverTimestamp() });
      showToast("Tombol baru ditambahkan ke halaman utama");
    }
    resetCbForm();
  }catch(e){
    showToast("Gagal menyimpan tombol: " + e.message);
  }
});



  const DLS = {};
  const sel = new Set();
  const UP = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>';
  const DOWN = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>';

  async function moveApp(idx, dir){
    const apps = getApps().slice();
    const j = idx + dir;
    if(j < 0 || j >= apps.length) return;
    [apps[idx], apps[j]] = [apps[j], apps[idx]];
    try{
      const batch = writeBatch(db);
      apps.forEach((x, i) => x.id && batch.update(doc(db, "apps", x.id), { order: i }));
      await batch.commit();
    }catch(e){ showToast("Gagal mengubah urutan: " + e.message); }
  }

  function renderAdminAppsList(){
    const listEl = $("#adminAppList");
    const apps = getApps();
    listEl.innerHTML = apps.length ? apps.map((a, idx) => `
      <div class="admin-item">
        <div class="admin-item-info">
          <input type="checkbox" data-sel="${esc(a.id)}" ${sel.has(a.id) ? "checked" : ""} aria-label="Pilih ${esc(a.name)}">
          <div class="admin-item-ico">${renderAppIconHtml(a)}</div>
          <div style="min-width:0">
            <div class="admin-item-title">${esc(a.name || "(tanpa nama)")}</div>
            <div class="admin-item-sub">${esc(a.category || "")} ${a.version ? "• " + esc(a.version) : ""} • ${(DLS[a.id] || 0).toLocaleString("id-ID")} unduhan</div>
          </div>
        </div>
        <div class="admin-actions">
          <button type="button" class="btn btn-line btn-xs" data-up="${idx}" aria-label="Naikkan">${UP}</button>
          <button type="button" class="btn btn-line btn-xs" data-down="${idx}" aria-label="Turunkan">${DOWN}</button>
          <button type="button" class="btn btn-line btn-xs" data-edit="${idx}">Edit</button>
          <button type="button" class="btn btn-danger btn-xs" data-del="${esc(a.id)}">Hapus</button>
        </div>
      </div>
    `).join("") : `<div style="font-size:.82rem;color:var(--muted);padding:.8rem 0">Belum ada aplikasi.</div>`;

    listEl.querySelectorAll("[data-sel]").forEach(c => c.addEventListener("change", ()=>{
      c.checked ? sel.add(c.dataset.sel) : sel.delete(c.dataset.sel);
    }));
    listEl.querySelectorAll("[data-up]").forEach(b => b.addEventListener("click", ()=> moveApp(Number(b.dataset.up), -1)));
    listEl.querySelectorAll("[data-down]").forEach(b => b.addEventListener("click", ()=> moveApp(Number(b.dataset.down), 1)));

    listEl.querySelectorAll("[data-edit]").forEach(btn=>{
      btn.addEventListener("click", ()=>{
        const item = getApps()[Number(btn.dataset.edit)];
        if(!item) return;
        $("#editId").value = item.id || "";
        $("#fName").value = item.name || "";
        $("#fCategory").value = item.category || "";
        $("#fVersion").value = item.version || "";
        $("#fSize").value = item.size || "";
        $("#fLink").value = item.link || "";
        $("#fDesc").value = item.desc || "";
        $("#fDetail").value = item.detail || "";
        $("#fIconDataUrl").value = item.iconUrl || "";
        if(item.iconUrl){ $("#apkIconPreview").innerHTML = `<img src="${esc(item.iconUrl)}" alt="Icon">`; }
        $("#saveAppBtn").textContent = "Update Aplikasi";
        $("#cancelEditBtn").style.display = "inline-flex";
        $("#appForm").scrollIntoView({ behavior:"smooth" });
      });
    });

    listEl.querySelectorAll("[data-del]").forEach(btn=>{
      btn.addEventListener("click", async ()=>{
        if(!confirm("Hapus aplikasi ini dari website?")) return;
        try{
          await deleteDoc(doc(db, "apps", btn.dataset.del));
          showToast("Aplikasi berhasil dihapus");
        }catch(e){ showToast("Gagal menghapus: " + e.message); }
      });
    });
  }

  $("#selAll").addEventListener("change", e=>{
    sel.clear();
    if(e.target.checked) getApps().forEach(x => x.id && sel.add(x.id));
    renderAdminAppsList();
  });
  $("#bulkDelBtn").addEventListener("click", async ()=>{
    if(!sel.size) return showToast("Pilih aplikasi dulu");
    if(!confirm(`Hapus ${sel.size} aplikasi terpilih?`)) return;
    try{
      const batch = writeBatch(db);
      sel.forEach(id => batch.delete(doc(db, "apps", id)));
      await batch.commit();
      sel.clear(); $("#selAll").checked = false;
      showToast("Aplikasi terpilih dihapus");
    }catch(e){ showToast("Gagal menghapus: " + e.message); }
  });

  /* ---------- Laporan link rusak ---------- */
  let REPORTS = [];
  function renderReports(){
    const g = {};
    REPORTS.forEach(r=>{
      const x = g[r.appId] || (g[r.appId] = { appId: r.appId, name: r.appName, ids: [], last: 0 });
      x.ids.push(r.id); x.last = Math.max(x.last, r.createdAt?.seconds || 0);
    });
    const rows = Object.values(g).sort((p, q) => q.ids.length - p.ids.length || q.last - p.last);
    $("#rpCount").textContent = REPORTS.length ? `(${REPORTS.length})` : "";
    $("#reportList").innerHTML = rows.length ? rows.map(r => `
      <div class="admin-item">
        <div class="admin-item-info"><div style="min-width:0">
          <div class="admin-item-title">${esc(r.name)}</div>
          <div class="admin-item-sub">${r.ids.length} laporan • terakhir ${r.last ? new Date(r.last * 1000).toLocaleDateString("id-ID") : "-"}</div>
        </div></div>
        <div class="admin-actions">
          <button type="button" class="btn btn-line btn-xs" data-rp-edit="${esc(r.appId)}">Edit</button>
          <button type="button" class="btn btn-accent btn-xs" data-rp-done="${esc(r.appId)}">Selesai</button>
        </div>
      </div>`).join("") : `<div style="font-size:.82rem;color:var(--muted);padding:.8rem 0">Belum ada laporan.</div>`;
    $("#reportList").querySelectorAll("[data-rp-edit]").forEach(b => b.addEventListener("click", ()=>{
      const idx = getApps().findIndex(x => x.id === b.dataset.rpEdit);
      if(idx < 0) return showToast("Aplikasi ini sudah dihapus");
      document.querySelector('[data-admin-tab="apps"]').click();
      setTimeout(()=> document.querySelector(`[data-edit="${idx}"]`)?.click(), 60);
    }));
    $("#reportList").querySelectorAll("[data-rp-done]").forEach(b => b.addEventListener("click", async ()=>{
      const ids = g[b.dataset.rpDone]?.ids || [];
      try{
        const batch = writeBatch(db);
        ids.forEach(id => batch.delete(doc(db, "reports", id)));
        await batch.commit();
        showToast("Laporan ditandai selesai");
      }catch(e){ showToast("Gagal: " + e.message); }
    }));
  }

  /* ---------- Pengumuman ---------- */
  function fillAnn(){
    if(document.activeElement?.closest?.("#annForm")) return;
    const n = ctx.getAnn() || {};
    $("#annInText").value = n.text || "";
    $("#annInUrl").value = n.url || "";
    $("#annInActive").checked = n.active !== false;
  }
  $("#annForm").addEventListener("submit", async e=>{
    e.preventDefault();
    const url = $("#annInUrl").value.trim();
    if(url && !/^https?:\/\//i.test(url)) return showToast("Link harus diawali https://");
    try{
      await setDoc(doc(db, "settings", "announcement"), {
        text: $("#annInText").value.trim(), url, active: $("#annInActive").checked, updatedAt: serverTimestamp()
      });
      showToast("Pengumuman disimpan");
    }catch(err){ showToast("Gagal menyimpan: " + err.message); }
  });

  /* ---------- Cadangan data ---------- */
  const strip = ({ id, createdAt, updatedAt, ...rest }) => rest;
  $("#exportBtn").addEventListener("click", ()=>{
    const data = {
      app: "bahasan-teknologi-seru", version: 1, exportedAt: new Date().toISOString(),
      config: getConfig(), announcement: ctx.getAnn(),
      apps: getApps().map(strip), buttons: getButtons().map(strip)
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    const el = document.createElement("a");
    el.href = url; el.download = `bahasan-teknologi-seru-cadangan-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(el); el.click(); el.remove();
    setTimeout(()=> URL.revokeObjectURL(url), 2000);
    showToast("Cadangan diunduh");
  });

  const okUrl = u => /^https?:\/\//i.test(String(u || ""));
  const okIcon = u => /^(https:\/\/|data:image\/(png|webp|jpeg);base64,)/i.test(String(u || ""));
  const str = (v, n) => String(v ?? "").slice(0, n);
  $("#importInput").addEventListener("change", async e=>{
    const file = e.target.files?.[0];
    e.target.value = "";
    if(!file) return;
    try{
      const d = JSON.parse(await file.text());
      if(d.app !== "bahasan-teknologi-seru") throw new Error("Bukan file cadangan website ini");
      const apps = (d.apps || []).filter(x => x && x.name && okUrl(x.link));
      const btns = (d.buttons || []).filter(x => x && x.label && okUrl(x.url));
      if(!confirm(`Pulihkan ${apps.length} aplikasi, ${btns.length} tombol, serta link dan pengumuman? Item yang sudah ada tidak diduplikasi.`)) return;
      const have = new Set(getApps().map(x => x.name + "|" + x.link));
      const haveB = new Set(getButtons().map(x => x.label + "|" + x.url));
      const batch = writeBatch(db);
      let n = 0;
      apps.forEach((x, i)=>{
        if(have.has(x.name + "|" + x.link)) return;
        batch.set(doc(collection(db, "apps")), {
          name: str(x.name, 80), category: str(x.category, 40), version: str(x.version, 30), size: str(x.size, 30),
          link: x.link, desc: str(x.desc, 600), detail: str(x.detail, 2000), iconUrl: okIcon(x.iconUrl) ? x.iconUrl : "",
          ...(typeof x.order === "number" ? { order: x.order } : {}), createdAt: serverTimestamp()
        }); n++;
      });
      btns.forEach(x=>{
        if(haveB.has(x.label + "|" + x.url)) return;
        batch.set(doc(collection(db, "customButtons")), {
          label: str(x.label, 40), style: ["btn-line", "btn-ink", "btn-accent"].includes(x.style) ? x.style : "btn-line",
          url: x.url, createdAt: serverTimestamp()
        });
      });
      if(d.config){
        const c = {};
        for(const k of ["channel", "tiktok", "telegram", "donate", "request"]) if(okUrl(d.config[k])) c[k] = d.config[k];
        if(Object.keys(c).length) batch.set(doc(db, "settings", "links"), c, { merge: true });
      }
      if(d.announcement && typeof d.announcement === "object"){
        batch.set(doc(db, "settings", "announcement"), {
          text: str(d.announcement.text, 160), url: okUrl(d.announcement.url) ? d.announcement.url : "", active: !!d.announcement.active
        });
      }
      await batch.commit();
      showToast(`Pemulihan selesai (${n} aplikasi baru)`);
    }catch(err){ showToast("Gagal memulihkan: " + err.message); }
  });

  /* ---------- Unduhan teratas ---------- */
  function renderTop(){
    const rows = getApps().map(x => ({ name: x.name, n: DLS[x.id] || 0 })).filter(x => x.n > 0).sort((p, q) => q.n - p.n).slice(0, 5);
    const max = Math.max(1, ...rows.map(r => r.n));
    $("#admTop").innerHTML = rows.length ? rows.map(r => `
      <div style="margin-bottom:.55rem"><div style="display:flex;justify-content:space-between;font-size:.78rem"><span>${esc(r.name)}</span><b>${r.n.toLocaleString("id-ID")}</b></div>
      <div style="height:6px;border-radius:99px;background:var(--paper-2);margin-top:.25rem"><i style="display:block;height:100%;border-radius:99px;background:var(--accent);width:${Math.round(r.n / max * 100)}%"></i></div></div>`).join("")
      : `<div style="font-size:.8rem;color:var(--muted)">Belum ada data unduhan.</div>`;
  }

  function renderAdminButtons(){
  const admList = $("#adminCustomBtnsList");
  admList.innerHTML = getButtons().map(b => `
    <div class="admin-item">
      <div class="admin-item-info">
        <div style="min-width:0">
          <div class="admin-item-title">${esc(b.label)}</div>
          <div class="admin-item-sub">${esc(b.url)}</div>
        </div>
      </div>
      <div class="admin-actions">
        <button type="button" class="btn btn-line btn-xs" data-edit-btn="${esc(b.id)}">Edit</button>
        <button type="button" class="btn btn-danger btn-xs" data-del-btn="${esc(b.id)}">Hapus</button>
      </div>
    </div>
  `).join("");

  admList.querySelectorAll("[data-edit-btn]").forEach(btn=>{
    btn.addEventListener("click", ()=>{
      const b = getButtons().find(x=>x.id === btn.dataset.editBtn);
      if(!b) return;
      $("#cbEditId").value = b.id;
      $("#cbLabel").value = b.label || "";
      $("#cbStyle").value = b.style || "btn-line";
      $("#cbUrl").value = b.url || "";
      $("#saveCbBtn").textContent = "Simpan Perubahan";
      $("#cancelCbBtn").style.display = "inline-flex";
      $("#customBtnForm").scrollIntoView({ behavior:"smooth", block:"center" });
    });
  });

  admList.querySelectorAll("[data-del-btn]").forEach(btn=>{
    btn.addEventListener("click", async ()=>{
      if(!confirm("Hapus tombol ini?")) return;
      try{
        await deleteDoc(doc(db, "customButtons", btn.dataset.delBtn));
        showToast("Tombol dihapus");
      }catch(e){
        showToast("Gagal menghapus tombol");
      }
    });
  });
  }

  function renderAdminStats(data){
  const now = new Date();
  const total = data?.total || 0;
  const daily = data?.daily || {};
  const today = daily[dayKey(now)] || 0;
  $("#admTotalVisits").textContent = total.toLocaleString("id-ID");
  $("#admTodayVisits").textContent = today.toLocaleString("id-ID");

  const days = [];
  for(let i = 6; i >= 0; i--){
    const d = new Date(now.getTime() - i * 86400000);
    days.push({ key: dayKey(d), label: d.toLocaleDateString("id-ID", { weekday:"short" }), n: daily[dayKey(d)] || 0 });
  }
  const max = Math.max(1, ...days.map(d => d.n));
  $("#admWeekVisits").textContent = days.reduce((s, d) => s + d.n, 0).toLocaleString("id-ID");
  $("#admBars").innerHTML = days.map(d => `
    <div class="bar"><em>${d.n}</em><i style="height:${Math.round(d.n / max * 82)}%"></i>${esc(d.label)}</div>
  `).join("");
  const ls = data?.lastVisitAt?.toDate?.();
  $("#admLast").textContent = ls ? ls.toLocaleString("id-ID", { dateStyle:"medium", timeStyle:"short" }) : "-";
}



  async function loadUserCount(){
  try{
    const c = await getCountFromServer(collection(db, "users"));
    $("#admUsers").textContent = c.data().count.toLocaleString("id-ID");
  }catch(_){ $("#admUsers").textContent = "-"; }
}



  function fillLinks(){
    if(document.activeElement?.closest?.("#linksForm")) return;
    const c = getConfig();
    $("#lChannel").value = c.channel || "";
    $("#lTiktok").value = c.tiktok || "";
    $("#lTelegram").value = c.telegram || "";
    $("#lDonate").value = c.donate || "";
    $("#lRequest").value = c.request || "";
  }

  function refresh(){
    fillLinks();
    $("#adminAppsCount").textContent = getApps().length;
    $("#admTotalApps").textContent = getApps().length;
    renderAdminAppsList();
    renderAdminButtons();
    fillAnn();
    renderTop();
  }
  document.addEventListener("bts:data", refresh);
  refresh();
  unsubs.push(onSnapshot(doc(db, "analytics", "visitors"), snap => renderAdminStats(snap.exists() ? snap.data() : null), ()=>{}));
  unsubs.push(onSnapshot(collection(db, "downloads"), snap => { snap.forEach(d => { DLS[d.id] = d.data().count || 0; }); renderAdminAppsList(); renderTop(); }, ()=>{}));
  unsubs.push(onSnapshot(collection(db, "reports"), snap => { REPORTS = snap.docs.map(d => ({ id: d.id, ...d.data() })); renderReports(); }, ()=>{}));
  loadUserCount();

  return () => { unsubs.forEach(u => u()); document.removeEventListener("bts:data", refresh); style.remove(); slot.innerHTML = ""; slot.style.display = "none"; };
}
