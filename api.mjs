import { getStore } from "@netlify/blobs";
import { createHash, timingSafeEqual } from "node:crypto";

export const config = { path: "/api/*" };

// প্রথমবার সাইট খুললে এই তালিকা দেখাবে। পরে অ্যাডমিন প্যানেল থেকে বদলানো যাবে।
const SEED = { delivery: null, products: [
 {id:"cook",n:"Prestige মাল্টিফাংশনাল ইলেকট্রিক কুকার",c:"রান্নাঘর",p:null,soldout:false,im:["/images/cook1.jpg","/images/cook2.jpg"],d:["৪.৫ লিটার, ২০০০ ওয়াট","স্মার্ট ইনভার্টার, বিদ্যুৎ সাশ্রয় ৫০% পর্যন্ত","ভাত, মাংস, স্যুপ ও সবজি – একটি কুকারেই সব রান্না","স্টিমারসহ"]},
 {id:"oil",n:"খাঁটি সরিষার তেল (কোল্ড প্রেস)",c:"খাদ্যপণ্য",p:null,soldout:false,im:["/images/oil.jpg"],d:["প্রাকৃতিক ও বিশুদ্ধ","কোল্ড প্রেস পদ্ধতিতে তৈরি"]},
 {id:"ghee",n:"পাবনার খাঁটি গাওয়া ঘি",c:"খাদ্যপণ্য",p:null,soldout:false,im:["/images/ghee.jpg"],d:["পাবনার ঐতিহ্যবাহী গাওয়া ঘি","প্রাকৃতিক ও বিশুদ্ধ"]},
 {id:"bag",n:"পুঁতির তৈরি নান্দনিক ব্যাগ",c:"উপহার",p:null,soldout:false,im:["/images/bag.jpg"],d:["হাতে তৈরি পুঁতির সামগ্রী","উপহার হিসেবে মানানসই"]},
 {id:"ear1",n:"কিউট কার্টুন প্লাশ মুভিং ইয়ারমাফ – ব্রাউন",c:"শীতের পণ্য",p:null,soldout:false,im:["/images/ear1a.jpg","/images/ear1b.jpg"],d:["চাপ দিলে কান নড়ে","নরম প্লাশ ফারে শীতে আরাম","স্টাইলিশ ও উপহার দেওয়ার মতো"]},
 {id:"ear2",n:"কিউট কার্টুন প্লাশ মুভিং ইয়ারমাফ – সবুজ",c:"শীতের পণ্য",p:null,soldout:false,im:["/images/ear2a.jpg","/images/ear2b.jpg"],d:["চাপ দিলে কান নড়ে","নরম প্লাশ ফারে শীতে আরাম","স্টাইলিশ ও উপহার দেওয়ার মতো"]},
 {id:"tbl1",n:"অ্যাডজাস্টেবল ডাবল লেয়ার রিডিং টেবিল",c:"ফার্নিচার",p:null,soldout:false,im:["/images/tbl1a.jpg","/images/tbl1b.jpg"],d:["উচ্চতা ঠিক করা যায়","চাকাসহ, সহজে সরানো যায়","নিচে বই রাখার জায়গা"]},
 {id:"tbl2",n:"মুভেবল সাইড টেবিল",c:"ফার্নিচার",p:null,soldout:false,im:["/images/tbl2a.jpg","/images/tbl2b.jpg"],d:["সোফা বা বিছানার পাশে ব্যবহার করা যায়","চাকাসহ, সহজে সরানো যায়","পাশে জিনিস রাখার পকেট"]}
]};

const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const hash = s => createHash("sha256").update(String(s)).digest();
const authed = req => { const k = process.env.ADMIN_PASSWORD; return !!k && timingSafeEqual(hash(req.headers.get("x-admin-key") || ""), hash(k)); };
const clip = (s, n) => String(s ?? "").slice(0, n);
const num = v => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : null);

const clean = d => ({
  delivery: num(d?.delivery),
  products: (Array.isArray(d?.products) ? d.products : []).slice(0, 200).map(p => ({
    id: clip(p.id, 40).replace(/[^\w-]/g, "") || "p" + Math.random().toString(36).slice(2, 8),
    n: clip(p.n, 150).trim(), c: clip(p.c, 40).trim() || "অন্যান্য", p: num(p.p), soldout: !!p.soldout,
    im: (Array.isArray(p.im) ? p.im : []).slice(0, 8).map(s => clip(s, 200)).filter(s => s.startsWith("/")),
    d: (Array.isArray(p.d) ? p.d : []).slice(0, 12).map(s => clip(s, 200).trim()).filter(Boolean)
  })).filter(p => p.n)
});

export default async (req) => {
  const path = new URL(req.url).pathname.replace(/^\/api\/?/, "");
  try {
    // Health check does not initialize Blobs; it helps distinguish missing env from storage issues.
    if (req.method === "GET" && path === "health") {
      return json({ ok: true, passwordConfigured: Boolean(process.env.ADMIN_PASSWORD) });
    }

    const store = getStore("shokher-ghuri");
    if (req.method === "GET" && path === "products") return json((await store.get("data", { type: "json" })) || SEED);

    if (req.method === "GET" && path.startsWith("img/")) {
      const buf = await store.get("img-" + path.slice(4).replace(/[^a-z0-9]/gi, ""), { type: "arrayBuffer" });
      if (!buf) return new Response("Not found", { status: 404 });
      return new Response(buf, { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=31536000, immutable" } });
    }

    if (req.method === "POST" && path === "order") {
      const b = await req.json();
      const data = (await store.get("data", { type: "json" })) || SEED;
      const items = []; let total = 0, priced = true;
      for (const i of (Array.isArray(b.items) ? b.items.slice(0, 50) : [])) {
        const p = data.products.find(x => x.id === i.id); if (!p) continue;
        const qty = Math.min(99, Math.max(1, parseInt(i.qty) || 1));
        items.push({ name: p.n, qty, price: p.p });
        if (p.p == null) priced = false; else total += p.p * qty;
      }
      if (!items.length || !b.name || !b.phone || !b.address) return json({ error: "invalid" }, 400);
      const id = clip(b.no, 12).replace(/[^0-9a-z]/gi, "") || String(Date.now()).slice(-6);
      await store.setJSON("order-" + Date.now() + "-" + id, { id, at: new Date().toISOString(), status: "new",
        name: clip(b.name, 100), phone: clip(b.phone, 20), address: clip(b.address, 300), items, total: priced ? total : null, delivery: data.delivery ?? null });
      return json({ ok: true, id });
    }

    if (req.method === "POST" && path === "admin") {
      if (!authed(req)) return json({ error: "auth" }, 401);
      const b = await req.json();
      switch (b.action) {
        case "ping": return json({ ok: true });
        case "save": { const d = clean(b.data); await store.setJSON("data", d); return json(d); }
        case "orders": {
          const { blobs } = await store.list({ prefix: "order-" });
          const keys = blobs.map(x => x.key).sort().reverse().slice(0, 200);
          const orders = (await Promise.all(keys.map(async k => ({ ...(await store.get(k, { type: "json" })), key: k })))).filter(o => o.id);
          return json({ orders });
        }
        case "status": {
          if (!String(b.key).startsWith("order-") || !["new", "confirmed", "shipped", "cancelled"].includes(b.status)) return json({ error: "invalid" }, 400);
          const o = await store.get(b.key, { type: "json" }); if (!o) return json({ error: "missing" }, 404);
          o.status = b.status; await store.setJSON(b.key, o); return json({ ok: true });
        }
        case "delete": {
          if (!String(b.key).startsWith("order-")) return json({ error: "invalid" }, 400);
          await store.delete(b.key); return json({ ok: true });
        }
        case "upload": {
          const m = /^data:image\/jpeg;base64,(.+)$/.exec(String(b.dataUrl));
          if (!m) return json({ error: "invalid" }, 400);
          const buf = Buffer.from(m[1], "base64"); if (buf.length > 3e6) return json({ error: "big" }, 413);
          const id = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
          await store.set("img-" + id, buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
          return json({ url: "/api/img/" + id });
        }
      }
      return json({ error: "unknown" }, 400);
    }
  } catch (e) { console.error(e); return json({ error: "server" }, 500); }
  return json({ error: "not found" }, 404);
};
