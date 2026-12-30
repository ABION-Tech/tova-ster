"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useShop } from "./ShopProvider";
import { MediaView, ProductArt } from "./ProductArt";
import { gbp, subPrice } from "../../lib/tova/shop";

/**
 * Homepage carousel built on full-width product banners (product on the
 * right, space on the left for the words). Slides, words, pictures, tone and
 * colour come from the admin (site.hero.slides). Timing follows the gold
 * progress bar's CSS animation. The bar only starts once the page is live and
 * the current slide's picture has loaded, so no slide is cut short on a slow
 * connection or missed before the page's code arrives. It keeps moving under
 * the mouse (the hero fills the screen, so the pointer is usually on it);
 * the pause button and keyboard focus freeze it, and with reduced motion on
 * it never moves by itself.
 */
export function HeroCarousel() {
  const { store, bySlug } = useShop();
  const slides = (store?.site?.hero?.slides ?? []).filter((s) => s.on);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [still, setStill] = useState(false);
  const [ready, setReady] = useState(false); // current slide's picture is on screen
  const [lead, setLead] = useState(0);        // seconds slide 1 was already on screen before the page went live
  const first = useRef(true);
  const startX = useRef<number | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const n = slides.length;

  useEffect(() => { setStill(matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);
  const go = useCallback((k: number) => { setLead(0); setI(((k % n) + n) % n); }, [n]);

  // Start the countdown only when this slide's picture has loaded (or failed, or after 6 s at most),
  // and fetch the next slide's picture in the background so it is ready in time.
  useEffect(() => {
    setReady(false);
    const slide = root.current?.querySelectorAll<HTMLElement>(".hero-slide")[i];
    const media = slide?.querySelector<HTMLImageElement | HTMLVideoElement>(".hero-media img, .hero-media video");
    let done = false;
    const go2 = () => { if (!done) { done = true; setReady(true); } };
    // On the first slide, count the time its picture was already showing while the page's code loaded.
    let ahead = 0;
    if (first.current && media instanceof HTMLImageElement && media.complete && media.naturalWidth > 0) {
      const t = performance.getEntriesByName(media.currentSrc || media.src)[0] as PerformanceResourceTiming | undefined;
      if (t?.responseEnd) ahead = Math.max(0, (performance.now() - t.responseEnd) / 1000);
    }
    first.current = false;
    setLead(Math.min(ahead, Math.max(0, 2.5 - 1)));
    const cap = setTimeout(go2, 6000);
    if (!media) go2();
    else if (media instanceof HTMLImageElement) {
      if (media.complete && media.naturalWidth > 0) go2();
      else { media.addEventListener("load", go2, { once: true }); media.addEventListener("error", go2, { once: true }); }
    } else if (media.readyState >= 2) go2();
    else { media.addEventListener("loadeddata", go2, { once: true }); media.addEventListener("error", go2, { once: true }); }
    const next = slides[(i + 1) % Math.max(1, n)]?.media;
    if (next?.kind === "image" && next.src) { const im = new Image(); im.src = next.src; }
    return () => { done = true; clearTimeout(cap); media?.removeEventListener("load", go2); media?.removeEventListener("error", go2); media?.removeEventListener("loadeddata", go2); };
  }, [i, n]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!ready || still || paused || n < 2) return;
    const timer = window.setTimeout(() => go(i + 1), 2500);
    return () => window.clearTimeout(timer);
  }, [ready, still, paused, i, n, go]);

  if (!store || !n) return null;
  const f = store.features;
  const dur = 2.5;
  const tone = slides[Math.min(i, n - 1)].tone === "dark" ? "dark" : "light";

  return (
    <div
      ref={root}
      className={`hero-car tone-${tone}${paused ? " paused" : ""}${still ? " still" : ""}${ready ? " run" : ""}`}
      role="region" aria-roledescription="carousel" aria-label="Featured products"
      onKeyDown={(e) => { if (e.key === "ArrowRight") go(i + 1); if (e.key === "ArrowLeft") go(i - 1); }}
      onPointerDown={(e) => { startX.current = e.clientX; }}
      onPointerUp={(e) => {
        if (startX.current === null) return;
        const dx = e.clientX - startX.current; startX.current = null;
        if (Math.abs(dx) > 50) go(dx < 0 ? i + 1 : i - 1);
      }}
      style={{ ["--dur" as string]: `${dur}s`, ["--lead" as string]: `${-lead}s` }}
    >
      <div className="hero-slides">
        {slides.map((s, k) => {
          const p = s.productSlug ? bySlug.get(s.productSlug) : undefined;
          const approvedCopy: Record<string, { kicker: string; title: string; text: string }> = {
            "featured-deals": { kicker: "For training", title: "Built for your hardest sessions", text: "Creatine increases physical performance in successive bursts of short-term, high-intensity exercise." },
            collagen: { kicker: "For beauty", title: "Glow from within", text: "Nine nutrients for skin, hair, nails and cartilage." },
            iron: { kicker: "For wellness", title: "Wellness for your whole self", text: "Gentle iron and vitamin C for energy and immunity." },
            kids: { kicker: "For kids", title: "Little ones, big days", text: "Everyday nutrients for growing kids." },
          };
          const copy = approvedCopy[s.id] ?? { kicker: s.kicker, title: s.title, text: s.text };
          const approvedHeroAsset: Record<string, string> = {
            "featured-deals": "/images/home/creatine-hero.png",
            collagen: "/images/home/collagen-hero-cutout.png",
            iron: "/images/home/iron-hero-cutout.png",
          };
          const heroAsset = approvedHeroAsset[s.id];
          const on = k === i;
          const dark = s.tone === "dark";
          const Title = k === 0 ? "h1" : "h2";
          return (
            <Link key={s.id} href={p ? `/products/${p.slug}` : s.ctaHref} className={`hero-slide ${dark ? "dark" : "light"}${on ? " on" : ""}`} style={{ ["--slide-bg" as string]: s.bg || (dark ? "#1768B8" : "#F3F2EF"), textDecoration: "none", color: "inherit" }}
              role="group" aria-roledescription="slide" aria-label={`${k + 1} of ${n}: ${copy.title}`} aria-hidden={!on} {...(!on ? ({ inert: "" } as Record<string, string>) : {})}>
              <div className="hero-media" aria-label={p ? `Featured product: ${p.name}` : "Featured campaign image"}>
                {heroAsset ? (
                  <div className="hero-product-cutout hero-product-cutout--transparent">
                    <img src={heroAsset} alt={p ? `Tova-Ster ${p.name}` : copy.title} loading={on ? "eager" : "lazy"} decoding="async" fetchPriority={on && k === 0 ? "high" : "auto"} />
                  </div>
                ) : s.media?.src && s.media.kind === "image" ? (
                  <div className="hero-product-cutout hero-product-cutout--transparent">
                    <img src={s.media.src} alt={p ? `Tova-Ster ${p.name}` : copy.title} loading={on ? "eager" : "lazy"} decoding="async" fetchPriority={on && k === 0 ? "high" : "auto"} />
                  </div>
                ) : s.media?.src && s.media.kind === "video" ? (
                  <div className="hero-product-cutout hero-product-cutout--transparent">
                    <video src={s.media.src} muted autoPlay loop playsInline preload={on ? "metadata" : "none"} />
                  </div>
                ) : s.id === "featured-deals" ? (
                  <div className="hero-product-cutout hero-product-cutout--transparent">
                    <img src="/images/home/creatine-hero.png" alt="Tova-Ster Creatine Monohydrate Complex Powder" loading={on ? "eager" : "lazy"} decoding="async" fetchPriority={on && k === 0 ? "high" : "auto"} />
                  </div>
                ) : s.id === "collagen" ? (
                  <div className="hero-product-cutout hero-product-cutout--transparent">
                    <img src="/images/home/collagen-hero-cutout.png" alt="Tova-Ster 8 IN 1 Collagen Complex Gummies" loading={on ? "eager" : "lazy"} decoding="async" fetchPriority={on ? "high" : "auto"} />
                  </div>
                ) : s.id === "iron" ? (
                  <div className="hero-product-cutout hero-product-cutout--transparent">
                    <img src="/images/home/iron-hero-cutout.png" alt="Tova-Ster Iron and Vitamin C Gummies" loading={on ? "eager" : "lazy"} decoding="async" fetchPriority={on ? "high" : "auto"} />
                  </div>
                ) : s.id === "kids" ? (
                  <div className="hero-product-cutout hero-product-cutout--catalogue">
                    <img src={p?.images[0]?.url || "/brand/kids-multivitamin.jpg"} alt="Tova-Ster Kids Multivitamin & Mineral" loading={on ? "eager" : "lazy"} decoding="async" fetchPriority={on ? "high" : "auto"} />
                  </div>
                ) : p ? (
                  <div className="hero-product-cutout hero-product-cutout--transparent">
                    <img src={p.images[0]?.url || "/images/home/creatine-hero.png"} alt={p.name} loading={on ? "eager" : "lazy"} decoding="async" fetchPriority={on ? "high" : "auto"} />
                  </div>
                ) : null}
              </div>
              <div className="hero-copy">
                {copy.kicker && <span className="kicker">{copy.kicker}</span>}<Title className="hero-title">{copy.title}</Title><p>{copy.text}</p>
                {p && <span className="hero-product-name">{p.name}</span>}
                {p && (
                  <div className="hero-price">
                    <b>{gbp(p.price)}</b>
                    {f.subscribe.on && <span>or {gbp(subPrice(p, f))} with Subscribe & Save</span>}
                  </div>
                )}

              </div>
            </Link>
          );
        })}
      </div>
      {n > 1 && (
        <div className="hero-ctrl">
          <div className="hero-bars">
            {slides.map((s, k) => (
              <button key={s.id} className={`hero-bar${k === i ? " on" : ""}${k < i ? " done" : ""}`} aria-label={`Show slide ${k + 1}: ${s.title}`} aria-current={k === i}
                onClick={() => go(k)}>
                <i key={k === i ? `a${i}` : "x"}  />
              </button>
            ))}
          </div>
          <div className="hero-arrows"><button onClick={() => go(i - 1)} aria-label="Previous slide">‹</button><button onClick={() => go(i + 1)} aria-label="Next slide">›</button></div>
        </div>
      )}
    </div>
  );
}
