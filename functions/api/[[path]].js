const DEFAULTS = {
  settings: { name: "AM TECH", logo: "", tagline: "Një hap afër zgjidhjes së problemit tuaj", whatsapp: "0693721237", phone: "0693721237", email: "am.service@gmail.com", tiktok: "am.service.al", instagram: "amservice.al" },
  categories: ["Motherboard", "CPU", "Paste termike", "CPU Cooler", "RAM", "SSD/HDD", "Case", "Fans", "Graphics Card", "Power Supply", "DVD Writer", "Kabllo"],
  services: [
    { id: "s1", title: "Servis", text: "Diagnozë dhe riparim për kompjuterë, laptopë dhe pajisje." },
    { id: "s2", title: "Instalim Office", text: "Instalim dhe aktivizim i paketës Office." },
    { id: "s3", title: "Instalim Windows", text: "Instalim i pastër i Windows me drajverat e duhur." },
    { id: "s4", title: "Instalim lojërash", text: "Instalojmë lojërat dhe i përgatisim për performancë të mirë." }
  ],
  products: [
    { id: "p1", title: "DVD Writer Hitachi-LG GSA-H31N", text: "DVD/CD-RW drive për kompjuter desktop, i testuar.", price: "", image: "/dvd-1.jpg", category: "DVD Writer" }
  ]
};
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const enc = new TextEncoder();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
async function sign(exp, secret) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", key, enc.encode(String(exp))));
}
function safeEqual(a, b) { if (a.length !== b.length) return false; let v = 0; for (let i = 0; i < a.length; i++) v |= a.charCodeAt(i) ^ b.charCodeAt(i); return v === 0; }
async function authed(req, secret) {
  if (!secret) return false;
  const [exp, sig] = (req.headers.get("authorization") || "").replace(/^Bearer /, "").split(".");
  if (!exp || !sig || !/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  return safeEqual(sig, await sign(exp, secret));
}
const clean = (v, max) => String(v ?? "").trim().slice(0, max);
const newId = p => p + crypto.randomUUID().replace(/-/g, "").slice(0, 12);
const bad = user => { throw { user }; };
async function load(env) {
  const row = await env.DB.prepare("SELECT json FROM site_data WHERE id = 'data'").first();
  if (!row) return structuredClone(DEFAULTS);
  const d = JSON.parse(row.json);
  return { settings: { ...DEFAULTS.settings, ...d.settings }, categories: d.categories || DEFAULTS.categories, services: d.services || [], products: d.products || [] };
}
async function save(env, d) { await env.DB.prepare("INSERT INTO site_data (id, json) VALUES ('data', ?) ON CONFLICT(id) DO UPDATE SET json = excluded.json").bind(JSON.stringify(d)).run(); }
async function drop(env, u) { if (u?.startsWith("/api/img/")) await env.IMAGES.delete(u.slice(9)).catch(() => {}); }
async function saveImg(env, dataUrl) {
  const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl));
  if (!m) bad("Foto duhet të jetë JPG, PNG ose WEBP.");
  const raw = atob(m[2]);
  if (raw.length > 2 * 1024 * 1024) bad("Foto është shumë e madhe (maksimumi 2 MB).");
  const bytes = Uint8Array.from(raw, c => c.charCodeAt(0));
  const id = newId("i");
  await env.IMAGES.put(id, bytes, { httpMetadata: { contentType: `image/${m[1]}` } });
  return `/api/img/${id}`;
}
export async function onRequest({ request, env }) {
  const path = new URL(request.url).pathname.replace(/^\/api\/?/, "");
  try {
    if (request.method === "GET" && path === "data") return json(await load(env));
    if (request.method === "GET" && path.startsWith("img/")) {
      const id = path.slice(4);
      if (!/^[a-z0-9]+$/i.test(id)) return new Response("Not found", { status: 404 });
      const obj = await env.IMAGES.get(id);
      if (!obj) return new Response("Not found", { status: 404 });
      const headers = new Headers(); obj.writeHttpMetadata(headers); headers.set("cache-control", "public, max-age=31536000, immutable");
      return new Response(obj.body, { headers });
    }
    if (request.method !== "POST") return json({ error: "Metodë e pavlefshme" }, 405);
    const b = await request.json().catch(() => ({}));
    if (path === "login") {
      const pw = env.ADMIN_PASSWORD || "";
      if (!pw || !safeEqual(String(b.password ?? ""), pw)) { await new Promise(r => setTimeout(r, 700)); return json({ error: "Fjalëkalimi nuk është i saktë." }, 401); }
      const exp = Date.now() + 12 * 3600 * 1000;
      return json({ token: `${exp}.${await sign(exp, pw)}` });
    }
    if (path !== "admin") return json({ error: "Nuk u gjet" }, 404);
    if (!await authed(request, env.ADMIN_PASSWORD || "")) return json({ error: "Duhet të hysh përsëri." }, 401);
    const d = await load(env);
    const find = arr => arr.find(x => x.id === b.id) || bad("Nuk u gjet.");
    const cat = c => d.categories.includes(c) ? c : "";
    switch (b.op) {
      case "addService": { const title = clean(b.title, 80) || bad("Shkruaj emrin."); d.services.push({ id: newId("s"), title, text: clean(b.text, 300) }); break; }
      case "updateService": { const s = find(d.services); s.title = clean(b.title, 80) || s.title; s.text = clean(b.text, 300); break; }
      case "delService": d.services = d.services.filter(x => x.id !== b.id); break;
      case "addProduct": { const title = clean(b.title, 80) || bad("Shkruaj emrin."); d.products.push({ id: newId("p"), title, text: clean(b.text, 400), price: clean(b.price, 40), category: cat(b.category), image: b.image ? await saveImg(env, b.image) : "" }); break; }
      case "updateProduct": { const p = find(d.products); p.title = clean(b.title, 80) || p.title; p.text = clean(b.text ?? p.text, 400); p.price = clean(b.price, 40); p.category = cat(b.category); if (b.image) { await drop(env, p.image); p.image = await saveImg(env, b.image); } break; }
      case "delProduct": { const p = d.products.find(x => x.id === b.id); if (p) await drop(env, p.image); d.products = d.products.filter(x => x.id !== b.id); break; }
      case "addCategory": { const n = clean(b.name, 40) || bad("Shkruaj emrin."); if (!d.categories.includes(n)) d.categories.push(n); break; }
      case "delCategory": d.categories = d.categories.filter(c => c !== b.name); d.products.forEach(p => { if (p.category === b.name) p.category = ""; }); break;
      case "settings": { const s = d.settings; for (const [k, n] of [["name",40],["tagline",120],["whatsapp",30],["phone",30],["email",80],["tiktok",60],["instagram",60]]) if (k in b) s[k] = clean(b[k], n); if (b.removeLogo) { await drop(env, s.logo); s.logo = ""; } if (b.logo) { await drop(env, s.logo); s.logo = await saveImg(env, b.logo); } break; }
      default: bad("Veprim i panjohur.");
    }
    await save(env, d);
    return json(d);
  } catch (err) { if (err?.user) return json({ error: err.user }, 400); console.error(err); return json({ error: "Gabim në server." }, 500); }
}
