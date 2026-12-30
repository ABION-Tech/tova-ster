"use client";

import { useEffect, useState } from "react";
import { adminFetch, adminJson } from "../../../lib/backend";

interface Media { src: string; kind: "image" | "video" }
interface Slide { id: string; on: boolean; productSlug: string; kicker: string; title: string; text: string; ctaLabel: string; ctaHref: string; media: Media | null; tone: "light" | "dark"; bg: string }
interface Site { hero: { slides: Slide[]; autoplay: boolean; intervalSec: number }; needsAutoplay: boolean; quizMedia?: Media | null; dealsEndsAt?: string | null; [k: string]: unknown }
interface Product { slug: string; name: string }

const box: React.CSSProperties = { border: "1px solid #E2DFD9", borderRadius: 12, padding: 18, display: "grid", gap: 10, background: "#fff" };
const row: React.CSSProperties = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(200px, 100%), 1fr))", gap: 10 };
const lab: React.CSSProperties = { display: "grid", gap: 4, fontSize: 13 };
const inp: React.CSSProperties = { padding: 8, border: "1px solid #D5D1CA", borderRadius: 8, font: "inherit" };

function sameDeadline(a: string | null | undefined, b: string | null | undefined) {
  const left = a ?? null, right = b ?? null;
  if (left === null || right === null) return left === right;
  const at = Date.parse(left), bt = Date.parse(right);
  return Number.isFinite(at) && Number.isFinite(bt) && at === bt;
}
function sameMedia(a: Media | null | undefined, b: Media | null | undefined) {
  const left = a ?? null, right = b ?? null;
  return left === null || right === null
    ? left === right
    : left.src === right.src && left.kind === right.kind;
}

// Keep the admin editor aligned with the copy and artwork currently rendered by HeroCarousel.
const LIVE_HERO: Record<string, { kicker: string; title: string; text: string; image: string }> = {
  "featured-deals": { kicker: "For training", title: "Built for your hardest sessions", text: "Creatine increases physical performance in successive bursts of short-term, high-intensity exercise.", image: "/images/home/creatine-hero.png" },
  collagen: { kicker: "For beauty", title: "Glow from within", text: "Nine nutrients for skin, hair, nails and cartilage.", image: "/images/home/collagen-hero-cutout.png" },
  iron: { kicker: "For wellness", title: "Wellness for your whole self", text: "Gentle iron and vitamin C for energy and immunity.", image: "/images/home/iron-hero-cutout.png" },
  kids: { kicker: "For kids", title: "Little ones, big days", text: "Everyday nutrients for growing kids.", image: "/brand/kids-multivitamin.jpg" },
};
const liveSlide = (s: Slide) => {
  const fallback = LIVE_HERO[s.id];
  return {
    ...(fallback ?? {}),
    ...s,
    // Admin-selected media must win. Use the built-in campaign artwork only
    // when no custom image has been saved for this slide.
    media: s.media ?? (fallback ? { src: fallback.image, kind: "image" as const } : null),
  };
};

export default function HomepageAdmin() {
  const [site, setSite] = useState<Site | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [uploading, setUploading] = useState<Record<string, boolean>>({});
  const [savingQuizMedia, setSavingQuizMedia] = useState(false);
  const [savingDealsTimer, setSavingDealsTimer] = useState(false);

  useEffect(() => {
    adminJson<{ settings: { site: Site } }>("/admin/settings").then((d) => setSite({ ...d.settings.site, hero: { ...d.settings.site.hero, slides: d.settings.site.hero.slides.map(liveSlide) } })).catch((e) => setMsg(e.message));
    // All products, including sold-out ones (the public catalogue hides those, which would mislabel their slides).
    adminJson<{ products: (Product & { status: string })[] }>("/admin/products").then((d) => setProducts(d.products.filter((p) => p.status !== "archived"))).catch(() => {});
  }, []);

  if (!site) return <p>{msg ?? "Loading…"}</p>;
  const slides = site.hero.slides;
  const put = (next: Site) => { setSite(next); setDirty(true); setMsg(null); };
  const setSlides = (s: Slide[]) => put({ ...site, hero: { ...site.hero, slides: s } });
  const edit = (i: number, patch: Partial<Slide>) => setSlides(slides.map((s, k) => (k === i ? { ...s, ...patch } : s)));
  const move = (i: number, d: -1 | 1) => { const s = [...slides]; [s[i], s[i + d]] = [s[i + d], s[i]]; setSlides(s); };
  const nameOf = (slug: string) => products.find((p) => p.slug === slug)?.name ?? slug;

  function add() {
    const p = products[0];
    setSlides([...slides, { id: `s${Date.now().toString(36)}`, on: false, productSlug: p?.slug ?? "", kicker: "", title: "New slide", text: "", ctaLabel: p ? `Shop ${p.name}` : "Shop now", ctaHref: p ? `/products/${p.slug}` : "/shop", media: null, tone: "light", bg: "#F2EEEA" }]);
  }

  async function uploadHeroImage(index: number, file: File) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) { setMsg("Please choose a JPG, PNG, WebP or GIF image."); return; }
    if (file.size > 5 * 1024 * 1024) { setMsg("That image is over 5 MB. Please choose a smaller file."); return; }
    const key = slides[index]?.id; if (!key) return;
    setUploading((v) => ({ ...v, [key]: true })); setMsg(null);
    try {
      const form = new FormData(); form.append("file", file);
      const res = await adminFetch("/admin/media", { method: "POST", body: form });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? `Upload failed (${res.status})`);
      edit(index, { media: { src: body.media.url, kind: "image" } });
      setMsg("Image uploaded. Select Save changes to publish it on the homepage.");
    } catch (e) { setMsg(e instanceof Error ? e.message : "Image upload failed."); }
    finally { setUploading((v) => ({ ...v, [key]: false })); }
  }

  async function uploadQuizMedia(file: File) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) { setMsg("Please choose a JPG, PNG, WebP or GIF image."); return; }
    if (file.size > 5 * 1024 * 1024) { setMsg("That image is over 5 MB."); return; }
    setUploading((v) => ({ ...v, quizMedia: true })); setMsg(null);
    try {
      const form = new FormData(); form.append("file", file);
      const res = await adminFetch("/admin/media", { method: "POST", body: form });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? `Upload failed (${res.status})`);
      setSite((current) => current ? { ...current, needsAutoplay: current.needsAutoplay ?? false, quizMedia: { src: body.media.url, kind: "image" } } : current); setDirty(true);
      setMsg("Still Unsure image uploaded. Save it below to publish.");
    } catch (e) { setMsg(e instanceof Error ? e.message : "Image upload failed."); }
    finally { setUploading((v) => ({ ...v, quizMedia: false })); }
  }

  // Save only this field, then verify it through a fresh settings read.
  async function saveQuizMedia() {
    if (!site) return;
    setSavingQuizMedia(true); setMsg(null);
    try {
      // Use the same JSON helper and response contract as the working homepage Save changes action.
      const saved = await adminJson<{ settings: { site: Site } }>("/admin/settings/site", {
        method: "PUT",
        body: JSON.stringify({ value: { ...site, quizMedia: site.quizMedia ?? null } }),
      });
      const expectedSrc = site.quizMedia?.src ?? null;
      const returnedSrc = saved.settings.site.quizMedia?.src ?? null;
      if (!sameMedia(site.quizMedia, saved.settings.site.quizMedia)) {
        throw new Error("The settings API returned a different Still Unsure image than the one selected.");
      }
      const fresh = await adminJson<{ settings: { site: Site } }>("/admin/settings");
      const savedSrc = fresh.settings.site.quizMedia?.src ?? null;
      if (!sameMedia(site.quizMedia, fresh.settings.site.quizMedia)) throw new Error("The Still Unsure image was not retained by the settings store. Please upload it again.");
      setSite((current) => current ? { ...current, quizMedia: fresh.settings.site.quizMedia ?? null } : current);
      setDirty(false);
      setMsg("Still Unsure artwork saved and confirmed in the settings store.");
    } catch (e) { setMsg(e instanceof Error ? e.message : "Couldn't save Still Unsure artwork."); }
    finally { setSavingQuizMedia(false); }
  }

  async function saveDealsTimer() {
    if (!site) return;
    setSavingDealsTimer(true); setMsg(null);
    try {
      const expected = site.dealsEndsAt ?? null;
      const latest = await adminJson<{ settings: { site: Site } }>("/admin/settings");
      const value = { ...latest.settings.site, dealsEndsAt: expected };
      const saved = await adminJson<{ settings: { site: Site } }>("/admin/settings/site", { method: "PUT", body: JSON.stringify({ value }) });
      if (!sameDeadline(saved.settings.site.dealsEndsAt, expected)) throw new Error("The settings API returned a different Deals deadline.");
      const fresh = await adminJson<{ settings: { site: Site } }>("/admin/settings");
      if (!sameDeadline(fresh.settings.site.dealsEndsAt, expected)) throw new Error("The Deals deadline was not retained. Please try saving again.");
      setSite((current) => current ? { ...current, dealsEndsAt: expected } : current);
      setMsg(expected ? "Today’s Deals deadline saved and confirmed." : "Today’s Deals countdown removed.");
    } catch (e) { setMsg(e instanceof Error ? e.message : "Could not save Today’s Deals deadline."); }
    finally { setSavingDealsTimer(false); }
  }
  async function save() {
    setBusy(true); setMsg(null);
    try {
      const d = await adminJson<{ settings: { site: Site } }>("/admin/settings/site", { method: "PUT", body: JSON.stringify({ value: site }) });
      setSite(d.settings.site); setDirty(false);
      setMsg("Saved. The shop shows the change within a minute.");
    } catch (e) { setMsg(e instanceof Error ? e.message : "Couldn't save."); } finally { setBusy(false); }
  }

  return (
    <div style={{ display: "grid", gap: 20, maxWidth: 1000 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <h1 style={{ margin: 0 }}>Homepage</h1>
        <button className="btn" disabled={busy || !dirty} onClick={save}>{busy ? "Saving…" : dirty ? "Save changes" : "Saved"}</button>
      </div>
      {msg && <div style={{ padding: 12, borderRadius: 8, background: "#F4EAD3" }} role="status">{msg}</div>}
      <div style={{ padding: 12, borderRadius: 8, background: "#EEF2F7", fontSize: 13 }}>
        Health wording must use the approved GB claims only, worded in full and naming the nutrient (for example &ldquo;Vitamin C contributes to normal collagen formation for the normal function of skin&rdquo;). Don&apos;t add pack sizes here; the product page shows them.
      </div>

      <section style={box}>
        <b>Today&apos;s Deals countdown</b>
        <p style={{ margin: 0, fontSize: 13, color: "#6E685E" }}>The storefront displays the remaining time as HH : MM : SS (hours, minutes and seconds). Set a campaign deadline below; after it passes, the timer stops. Leave blank for no countdown.</p>
        <div style={row}>
          <label style={lab}>Campaign end date
            <input style={inp} type="date" value={site.dealsEndsAt ? (() => { const d = new Date(site.dealsEndsAt); return Number.isNaN(d.getTime()) ? "" : [d.getFullYear(), String(d.getMonth()+1).padStart(2,"0"), String(d.getDate()).padStart(2,"0")].join("-"); })() : ""} onChange={(e) => { const date = e.target.value; const current = site.dealsEndsAt ? new Date(site.dealsEndsAt) : new Date(); const hh = String(current.getHours()).padStart(2,"0"); const mm = String(current.getMinutes()).padStart(2,"0"); put({ ...site, dealsEndsAt: date ? new Date(`${date}T${hh}:${mm}:00`).toISOString() : null }); }} />
          </label>
          <label style={lab}>Campaign end time
            <input style={inp} type="time" step={60} value={site.dealsEndsAt ? (() => { const d = new Date(site.dealsEndsAt); return Number.isNaN(d.getTime()) ? "" : `${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`; })() : "23:59"} onChange={(e) => { const time = e.target.value; if (!time) return; const current = site.dealsEndsAt ? new Date(site.dealsEndsAt) : new Date(); const date = `${current.getFullYear()}-${String(current.getMonth()+1).padStart(2,"0")}-${String(current.getDate()).padStart(2,"0")}`; put({ ...site, dealsEndsAt: new Date(`${date}T${time}:00`).toISOString() }); }} />
          </label>
        </div>
        <p style={{ margin: 0, fontSize: 12, color: "#6E685E" }}>Choose the date from the calendar and the exact time from the clock. Times are saved in your local time zone.</p>
        <button type="button" className="btn" style={{ justifySelf: "start" }} disabled={savingDealsTimer} onClick={() => void saveDealsTimer()}>{savingDealsTimer ? "Saving deadline…" : "Save Today’s Deals timer"}</button>
      </section>

      <section style={box}>
        <b>Homepage media library</b>
        <p style={{ margin: 0, fontSize: 13, color: "#6E685E" }}>Manage artwork used across the homepage. Hero images remain in the Hero carousel below.</p>
        <section style={{ border: "1px solid #E9E5DC", borderRadius: 10, padding: 14, display: "grid", gap: 12 }}>
          <div>
            <b>Still Unsure — quiz section artwork</b>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "#6E685E" }}>This image appears in the “Still unsure what you need?” section immediately before Popular combinations. It is separate from the hero carousel.</p>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "minmax(160px, 260px) 1fr", gap: 16, alignItems: "center" }}>
            <div style={{ background: "#F4F3F0", borderRadius: 10, minHeight: 150, display: "grid", placeItems: "center", padding: 10, overflow: "hidden" }}>
              {site.quizMedia?.src ? <img key={site.quizMedia.src} src={site.quizMedia.src} alt="Still Unsure quiz section artwork preview" style={{ width: "100%", maxHeight: 210, objectFit: "contain" }} /> : <span>No image selected</span>}
            </div>
            <div style={{ display: "grid", gap: 10 }}>
              <label style={lab}>Upload Still Unsure artwork
                <input style={inp} type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={!!uploading.quizMedia || savingQuizMedia} onChange={(e) => { const file = e.target.files?.[0]; if (file) void uploadQuizMedia(file); e.currentTarget.value = ""; }} />
                {uploading.quizMedia ? "Uploading…" : "PNG, WebP, JPG or GIF · up to 5 MB"}
              </label>
              {site.quizMedia?.src && <button type="button" className="btn" style={{ justifySelf: "start" }} disabled={savingQuizMedia || !!uploading.quizMedia} onClick={() => put({ ...site, quizMedia: null })}>Remove selected image</button>}
              <button type="button" className="btn" style={{ justifySelf: "start" }} disabled={savingQuizMedia || !!uploading.quizMedia} onClick={() => void saveQuizMedia()}>{savingQuizMedia ? "Saving and verifying…" : "Save Still Unsure artwork"}</button>
            </div>
          </div>
        </section>
        <details>
          <summary style={{ cursor: "pointer", fontWeight: 600 }}>Other homepage media</summary>
          <p style={{ fontSize: 13, color: "#6E685E" }}>Category illustrations, Deals heading, rewards artwork and Instagram media will be organised here as separate editable groups.</p>
        </details>
      </section>

      <section style={box}>
        <b>Hero carousel</b>
        <div style={row}>
          <label style={{ ...lab, gridAutoFlow: "column", justifyContent: "start", alignItems: "center", gap: 8 }}><input type="checkbox" checked={site.hero.autoplay} onChange={(e) => put({ ...site, hero: { ...site.hero, autoplay: e.target.checked } })} /> Slide on its own</label>
          <label style={lab}>Seconds per slide<input style={inp} type="number" min={2.5} max={20} step={0.1} value={site.hero.intervalSec} onChange={(e) => put({ ...site, hero: { ...site.hero, intervalSec: Math.min(20, Math.max(2.5, Math.round((Number(e.target.value) || 2.5) * 10) / 10)) } })} /></label>
          <label style={{ ...lab, gridAutoFlow: "column", justifyContent: "start", alignItems: "center", gap: 8 }}><input type="checkbox" checked={site.needsAutoplay} onChange={(e) => put({ ...site, needsAutoplay: e.target.checked })} /> &ldquo;Shop by need&rdquo; row slides on its own</label>
        </div>
        <span style={{ fontSize: 13, color: "#6E685E" }}>{slides.filter((s) => s.on).length} of {slides.length} slides showing. Up to 8.</span>
      </section>

      {slides.map((s, i) => (
        <section key={s.id} style={{ ...box, opacity: s.on ? 1 : 0.7 }}>
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <b style={{ flex: 1 }}>Slide {i + 1}: {nameOf(s.productSlug)}</b>
            <label style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 13 }}><input type="checkbox" checked={s.on} onChange={(e) => edit(i, { on: e.target.checked })} /> Showing</label>
            <button className="btn" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">↑</button>
            <button className="btn" disabled={i === slides.length - 1} onClick={() => move(i, 1)} aria-label="Move down">↓</button>
            <button className="btn" onClick={() => confirm("Remove this slide?") && setSlides(slides.filter((_, k) => k !== i))}>Remove</button>
          </div>
          <div className="slidegrid">
            <div style={{ borderRadius: 10, overflow: "hidden", background: s.bg, aspectRatio: "16 / 9", display: "grid", placeItems: "center", fontSize: 12, color: "#6E685E" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {s.media?.src ? (s.media.kind === "video" ? <video src={s.media.src} muted style={{ width: "100%", height: "100%", objectFit: "contain", background: "transparent" }} /> : <img src={s.media.src} alt="" style={{ width: "100%", height: "100%", objectFit: "contain", background: "transparent" }} />) : "No picture"}
            </div>
            <div style={{ display: "grid", gap: 10 }}>
              <div style={row}>
                <label style={lab}>Product<select style={inp} value={s.productSlug} onChange={(e) => { const p = products.find((x) => x.slug === e.target.value); edit(i, { productSlug: e.target.value, ctaHref: `/products/${e.target.value}`, ctaLabel: p ? `Shop ${p.name}` : s.ctaLabel }); }}>
                  {products.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
                </select></label>
                <label style={lab}>Small line above the title<input style={inp} value={s.kicker} maxLength={35} onChange={(e) => edit(i, { kicker: e.target.value })} /></label>
              </div>
              <label style={lab}>Title<input style={inp} value={s.title} maxLength={60} onChange={(e) => edit(i, { title: e.target.value })} /></label>
              <label style={lab}>Write-up<textarea style={{ ...inp, minHeight: 70 }} value={s.text} maxLength={160} onChange={(e) => edit(i, { text: e.target.value })} /></label>
            </div>
          </div>
          <div style={row}>
            <label style={lab}>Button text<input style={inp} value={s.ctaLabel} maxLength={18} onChange={(e) => edit(i, { ctaLabel: e.target.value })} /></label>
            <label style={lab}>Button goes to<input style={inp} value={s.ctaHref} onChange={(e) => edit(i, { ctaHref: e.target.value })} /></label>
            <label style={lab}>Upload hero product cutout<input style={inp} type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={!!uploading[s.id]} onChange={(e) => { const f = e.target.files?.[0]; if (f) void uploadHeroImage(i, f); e.currentTarget.value = ""; }} />{uploading[s.id] ? "Uploading…" : "Transparent PNG/WebP recommended · JPG also supported · up to 5 MB"}</label>
            <label style={lab}>Or use an existing cutout image/video URL<input style={inp} value={s.media?.src ?? ""} placeholder="https://… or /brand/…" onChange={(e) => { const v = e.target.value.trim(); edit(i, { media: v ? { src: v, kind: /\\.(mp4|webm|mov)(\\?|$)/i.test(v) ? "video" : "image" } : null }); }} /></label>
            <label style={lab}>Picture is<select style={inp} value={s.tone} onChange={(e) => edit(i, { tone: e.target.value as "light" | "dark" })}><option value="light">Light (dark words)</option><option value="dark">Dark (white words)</option></select></label>
            <label style={lab}>Colour behind words on phones<input style={{ ...inp, padding: 2, height: 38 }} type="color" value={s.bg} onChange={(e) => edit(i, { bg: e.target.value.toUpperCase() })} /></label>
          </div>
        </section>
      ))}

      <div><button className="btn" disabled={slides.length >= 8} onClick={add}>Add a slide</button></div>
    </div>
  );
}
