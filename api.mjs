import { getStore } from "@netlify/blobs";
import { createHash, timingSafeEqual } from "node:crypto";

export const config = { path: "/api/*" };

const V = (id = "v1", l = "", p = null, im = "") => ({ id, l, p, s: false, im });
// প্রথমবার সাইট খুললে এই তালিকা দেখাবে। পরে অ্যাডমিন প্যানেল থেকে বদলানো যাবে।
const SEED = { delivery: null, pay: "01887711403", products: [
 {id:"cook",n:"Prestige মাল্টিফাংশনাল ইলেকট্রিক কুকার",c:"রান্নাঘর",u:"পিস",vt:"",soldout:false,im:["/images/cook1.jpg","/images/cook2.jpg"],d:["৪.৫ লিটার, ২০০০ ওয়াট","স্মার্ট ইনভার্টার, বিদ্যুৎ সাশ্রয় ৫০% পর্যন্ত","ভাত, মাংস, স্যুপ ও সবজি – একটি কুকারেই সব রান্না","স্টিমারসহ"],v:[V()]},
 {id:"oil",n:"খাঁটি সরিষার তেল (কোল্ড প্রেস)",c:"খাদ্যপণ্য",u:"লিটার",vt:"পরিমাণ",soldout:false,im:["/images/oil.jpg"],d:["প্রাকৃতিক ও বিশুদ্ধ","কোল্ড প্রেস পদ্ধতিতে তৈরি"],v:[V()]},
 {id:"ghee",n:"পাবনার খাঁটি গাওয়া ঘি",c:"খাদ্যপণ্য",u:"কেজি",vt:"পরিমাণ",soldout:false,im:["/images/ghee.jpg"],d:["পাবনার ঐতিহ্যবাহী গাওয়া ঘি","প্রাকৃতিক ও বিশুদ্ধ"],v:[V()]},
 {id:"bag",n:"পুঁতির তৈরি নান্দনিক ব্যাগ",c:"উপহার",u:"পিস",vt:"",soldout:false,im:["/images/bag.jpg"],d:["হাতে তৈরি পুঁতির সামগ্রী","উপহার হিসেবে মানানসই"],v:[V()]},
 {id:"ear",n:"কিউট কার্টুন প্লাশ মুভিং ইয়ারমাফ",c:"শীতের পণ্য",u:"পিস",vt:"রঙ",soldout:false,im:["/images/ear1a.jpg","/images/ear2a.jpg","/images/ear1b.jpg","/images/ear2b.jpg"],d:["চাপ দিলে কান নড়ে","নরম প্লাশ ফারে শীতে আরাম","স্টাইলিশ ও উপহার দেওয়ার মতো"],v:[V("brown","ব্রাউন",null,"/images/ear1a.jpg"),V("green","সবুজ",null,"/images/ear2a.jpg")]},
 {id:"tbl1",n:"অ্যাডজাস্টেবল ডাবল লেয়ার রিডিং টেবিল",c:"ফার্নিচার",u:"পিস",vt:"",soldout:false,im:["/images/tbl1a.jpg","/images/tbl1b.jpg"],d:["উচ্চতা ঠিক করা যায়","চাকাসহ, সহজে সরানো যায়","নিচে বই রাখার জায়গা"],v:[V()]},
 {id:"tbl2",n:"মুভেবল সাইড টেবিল",c:"ফার্নিচার",u:"পিস",vt:"",soldout:false,im:["/images/tbl2a.jpg","/images/tbl2b.jpg"],d:["সোফা বা বিছানার পাশে ব্যবহার করা যায়","চাকাসহ, সহজে সরানো যায়","পাশে জিনিস রাখার পকেট"],v:[V()]}
]};

const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const hash = s => createHash("sha256").update(String(s)).digest();
const authed = req => { const k = process.env.ADMIN_PASSWORD; return !!k && timingSafeEqual(hash(req.headers.get("x-admin-key") || ""), hash(k)); };
const clip = (s, n) => String(s ?? "").slice(0, n);
const num = v => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : null);
const rid = () => Math.random().toString(36).slice(2, 8);
const PHONE = /^(\+?88)?01\d{9}$/;

const clean = d => ({
  delivery: num(d?.delivery),
  pay: clip(d?.pay, 15).replace(/\D/g, "") || SEED.pay,
  products: (Array.isArray(d?.products) ? d.products : []).slice(0, 200).map(p => {
    let v = Array.isArray(p.v) && p.v.length ? p.v : [{ id: "v1", l: "", p: p.p, s: false, im: "" }];
    const seen = new Set();
    v = v.slice(0, 30).map(x => {
      let id = clip(x.id, 30).replace(/[^\w-]/g, "") || "v" + rid(); if (seen.has(id)) id = "v" + rid(); seen.add(id);
      return { id, l: clip(x.l, 40).trim(), p: num(x.p), s: !!x.s, im: typeof x.im === "string" && x.im.startsWith("/") ? clip(x.im, 200) : "" };
    });
    return {
      id: clip(p.id, 40).replace(/[^\w-]/g, "") || "p" + rid(),
      n: clip(p.n, 150).trim(), c: clip(p.c, 40).trim() || "অন্যান্য", u: clip(p.u, 20).trim() || "পিস", vt: clip(p.vt, 20).trim(),
      soldout: !!p.soldout,
      im: (Array.isArray(p.im) ? p.im : []).slice(0, 10).map(s => clip(s, 200)).filter(s => s.startsWith("/")),
      d: (Array.isArray(p.d) ? p.d : []).slice(0, 12).map(s => clip(s, 200).trim()).filter(Boolean), v
    };
  }).filter(p => p.n)
});

export default async (req) => {
  const store = getStore("shokher-ghuri");
  const path = new URL(req.url).pathname.replace(/^\/api\/?/, "");
  try {
    if (req.method === "GET" && path === "products") return json(clean((await store.get("data", { type: "json" })) || SEED));

    if (req.method === "GET" && path.startsWith("img/")) {
      const buf = await store.get("img-" + path.slice(4).replace(/[^a-z0-9]/gi, ""), { type: "arrayBuffer" });
      if (!buf) return new Response("Not found", { status: 404 });
      return new Response(buf, { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=31536000, immutable" } });
    }

    if (req.method === "POST" && path === "order") {
      const b = await req.json();
      if (b.website) return json({ ok: true, id: "0" }); // স্প্যাম ফাঁদ
      const data = clean((await store.get("data", { type: "json" })) || SEED);
      if (data.delivery == null) return json({ error: "delivery" }, 400);
      const method = String(b.method);
      const name = clip(b.name, 100).trim(), address = clip(b.address, 300).trim(), phone = clip(b.phone, 20).replace(/[\s-]/g, "");
      if (!["cod", "bkash", "nagad", "rocket"].includes(method) || !name || !address || !PHONE.test(phone)) return json({ error: "invalid" }, 400);
      let sender = "", trx = "";
      if (method !== "cod") {
        sender = clip(b.sender, 20).replace(/[\s-]/g, ""); trx = clip(b.trx, 20).trim().toUpperCase();
        if (!PHONE.test(sender) || !/^[A-Z0-9]{6,20}$/.test(trx)) return json({ error: "invalid" }, 400);
      }
      const items = []; let subtotal = 0;
      for (const i of (Array.isArray(b.items) ? b.items.slice(0, 50) : [])) {
        const p = data.products.find(x => x.id === i.id), v = p?.v.find(x => x.id === i.vid);
        if (!p || !v || p.soldout || v.s || v.p == null) return json({ error: "price" }, 409);
        const qty = Math.min(99, Math.max(1, parseInt(i.qty) || 1));
        items.push({ name: p.n, variant: v.l, unit: p.u, qty, price: v.p }); subtotal += v.p * qty;
      }
      if (!items.length) return json({ error: "invalid" }, 400);
      const id = String(Math.floor(100000 + Math.random() * 900000)), total = subtotal + data.delivery;
      await store.setJSON("order-" + Date.now() + "-" + id, { id, at: new Date().toISOString(), status: "new", name, phone, address, items, subtotal, delivery: data.delivery, total,
        method, sender, trx, payStatus: method === "cod" ? "cod" : "pending" });
      return json({ ok: true, id, total });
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
        case "status": case "pay": {
          const field = b.action === "status" ? "status" : "payStatus";
          const ok = b.action === "status" ? ["new", "confirmed", "shipped", "cancelled"] : ["pending", "verified", "rejected"];
          if (!String(b.key).startsWith("order-") || !ok.includes(b.value)) return json({ error: "invalid" }, 400);
          const o = await store.get(b.key, { type: "json" }); if (!o) return json({ error: "missing" }, 404);
          o[field] = b.value; await store.setJSON(b.key, o); return json({ ok: true });
        }
        case "delete": {
          if (!String(b.key).startsWith("order-")) return json({ error: "invalid" }, 400);
          await store.delete(b.key); return json({ ok: true });
        }
        case "upload": {
          const m = /^data:image\/jpeg;base64,(.+)$/.exec(String(b.dataUrl));
          if (!m) return json({ error: "invalid" }, 400);
          const buf = Buffer.from(m[1], "base64"); if (buf.length > 3e6) return json({ error: "big" }, 413);
          const id = rid() + Date.now().toString(36);
          await store.set("img-" + id, buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
          return json({ url: "/api/img/" + id });
        }
      }
      return json({ error: "unknown" }, 400);
    }
  } catch (e) { console.error(e); return json({ error: "server" }, 500); }
  return json({ error: "not found" }, 404);
};
