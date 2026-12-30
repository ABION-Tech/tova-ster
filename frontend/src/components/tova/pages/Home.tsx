"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useShop } from "../ShopProvider";
import { BundleCard } from "../BundleCard";
import { HeroCarousel } from "../HeroCarousel";
import { InstagramStrip } from "../Instagram";
import { FreebieOffer } from "../Freebie";
import { Icon } from "../Icons";
import { MediaView, ProductArt } from "../ProductArt";
import { Loading } from "../Loading";
import { NEEDS, gbp, gbpShort, hourLabel, shopHref, stockState, multibuyTitle } from "../../../lib/tova/shop";
import type { Product } from "../../../lib/tova/types";

function DealCountdown({ endsAt }: { endsAt?: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!endsAt) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [endsAt]);
  const end = endsAt ? new Date(endsAt).getTime() : NaN;
  if (!Number.isFinite(end) || end <= now) return <div className="deal-countdown-wrap"><span className="deal-countdown-label">Deals end in</span><span className="deal-countdown num">—</span></div>;
  const total = Math.floor((end - now) / 1000);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60), seconds = total % 60;
  return <div className="deal-countdown-wrap"><span className="deal-countdown-label">Deals end in</span><span className="deal-countdown num" aria-label={`${hours} hours, ${minutes} minutes, ${seconds} seconds`}>{String(hours).padStart(2,"0")} : {String(minutes).padStart(2,"0")} : {String(seconds).padStart(2,"0")}</span><span className="deal-countdown-units" aria-hidden="true">HH&nbsp;&nbsp;&nbsp; MM&nbsp;&nbsp;&nbsp; SS</span></div>;
}

function DealCard({ p }: { p: Product }) {
  const { addItem, cartBusy } = useShop();
  const [quantity, setQuantity] = useState(1);
  const stock = stockState(p);
  const max = Math.max(1, Math.min(20, p.onlyLeft ?? 20));
  const discount = p.wasPrice && p.wasPrice > p.price
    ? Math.round((1 - p.price / p.wasPrice) * 100)
    : null;

  return (
    <article className="deal-card">
      <Link className="deal-image" href={`/products/${p.slug}`} aria-label={`View ${p.name}`}>
        <ProductArt slug={p.slug} name={p.name} image={p.images[0]?.url} alt={p.images[0]?.alt ?? undefined} />
      </Link>
      <div className="deal-price">
        <strong className="num"><span className="deal-now-label">NOW</span> <span className="deal-current-price">{gbp(p.price)}</span></strong>
        {discount !== null && <><del className="num">{gbp(p.wasPrice!)}</del><b>{discount}% off</b></>}
      </div>
      <h3><Link href={`/products/${p.slug}`}>{p.name}</Link></h3>
      {p.short_description && <p className="deal-description">{p.short_description}</p>}
      <div className="deal-controls">
        <div className="deal-qty" aria-label={`Quantity for ${p.name}`}>
          <button type="button" aria-label="Reduce quantity" disabled={quantity <= 1} onClick={() => setQuantity((q) => Math.max(1, q - 1))}>−</button>
          <span className="num" aria-live="polite">{quantity}</span>
          <button type="button" aria-label="Increase quantity" disabled={quantity >= max || stock === "out"} onClick={() => setQuantity((q) => Math.min(max, q + 1))}>+</button>
        </div>
        <button className="btn sm" type="button" disabled={stock === "out" || cartBusy} onClick={() => void addItem(p, quantity)}>
          {stock === "out" ? "Sold out" : "Add to cart"}
        </button>
      </div>
    </article>
  );
}

export function Home() {
  const { store, live, bySlug, quiz } = useShop();
  const dealsRail = useRef<HTMLDivElement>(null);
  const saleProducts = live.filter((p) => p.wasPrice !== null && p.wasPrice > p.price);
  const dealProducts = saleProducts.length ? saleProducts : live;
  useEffect(() => {
    const rail = dealsRail.current;
    if (!rail || dealProducts.length < 2) return;
    let paused = false;
    let raf = 0;
    let last = 0;
    const speed = 24; // pixels per second: steady, readable conveyor motion
    const tick = (now: number) => {
      if (!last) last = now;
      const dt = Math.min(48, now - last);
      last = now;
      if (!paused) {
        const loopWidth = rail.scrollWidth / 2;
        if (loopWidth > 0) {
          rail.scrollLeft += speed * dt / 1000;
          if (rail.scrollLeft >= loopWidth) rail.scrollLeft -= loopWidth;
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const pause = () => { paused = true; };
    const resume = () => { paused = false; last = 0; };
    rail.addEventListener("pointerenter", pause);
    rail.addEventListener("pointerleave", resume);
    rail.addEventListener("touchstart", pause, { passive: true });
    rail.addEventListener("touchend", resume, { passive: true });
    rail.addEventListener("focusin", pause);
    rail.addEventListener("focusout", resume);
    return () => {
      cancelAnimationFrame(raf);
      rail.removeEventListener("pointerenter", pause);
      rail.removeEventListener("pointerleave", resume);
      rail.removeEventListener("touchstart", pause);
      rail.removeEventListener("touchend", resume);
      rail.removeEventListener("focusin", pause);
      rail.removeEventListener("focusout", resume);
    };
  }, [dealProducts.length]);
  if (!store) return <Loading />;
  const f = store.features, d = store.delivery;
  const quizSet = (quiz.productSlugs ?? []).map((s) => bySlug.get(s)).filter((p): p is NonNullable<typeof p> => !!p && !p.hidden);
  const quizPreview = (quizSet.length ? quizSet : live).slice(0, 3);

  const categories = [
    { label: "Training", need: NEEDS.find((n) => n.id === "training"), href: shopHref({ need: "training" }) },
    { label: "Immunity", need: NEEDS.find((n) => n.id === "immunity"), href: shopHref({ need: "immunity" }) },
    { label: "Kids", need: NEEDS.find((n) => n.id === "kids"), href: shopHref({ who: "kids" }) },
    { label: "Wellness", need: undefined, href: "/shop" },
    { label: "Beauty", need: NEEDS.find((n) => n.id === "beauty"), href: shopHref({ need: "beauty" }) },
  ];

  return (
    <main className="tova-home-refresh">
      <section className="hero">
        <div className="hero-bleed"><HeroCarousel /></div>
        <div className="wrap">
          <div className="trust trust-three">
            <div><Icon.truck /><span><b>Superfast delivery</b>Order by {hourLabel(d.cutoffHour)}, receive in 24H</span></div>
            <div><Icon.repeat /><span><b>Peak convenience</b>Skip, cancel, reorder anytime</span></div>
            <div><Icon.star /><span><b>Earn rewards</b>{f.rewards.on ? f.rewards.signup + " points when you join and " + f.rewards.earn + " points for every £1 spent" : "Rewards when you shop"}</span></div>
          </div>
        </div>
      </section>

      <section className="home-section home-categories">
        <div className="wrap">
          <div className="home-section-heading"><h2>Shop by category</h2></div>
          <div className="category-grid">
            {categories.map((category) => {
              return (
                <Link className="category-tile" href={category.href} key={category.label}>
                  <span className={`category-image category-art category-${category.label.toLowerCase()}`}>
                    <img src={`/images/categories/${category.label.toLowerCase()}.${["Training", "Beauty"].includes(category.label) ? "webp" : "png"}`} alt="" aria-hidden="true" loading="lazy" decoding="async" />

                  </span>
                  <b>{category.label}</b>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="home-section home-deals">
        <div className="wrap">
          <div className="deals-heading">
            <div className="deals-title-art">
              <img src="/images/home/todays-deals-header.webp" alt="Flash Sale — Today's Deals" loading="lazy" decoding="async" />
            </div>
            <DealCountdown endsAt={(store.site as typeof store.site & { dealsEndsAt?: string }).dealsEndsAt} />
          </div>
          <div className="deal-grid" ref={dealsRail} aria-label="Today’s deals products">{[0, 1].map((copy) => <div className="deal-loop-group" key={copy} aria-hidden={copy === 1}>{dealProducts.map((p) => <DealCard key={`${copy}-${p.id}`} p={p} />)}</div>)}</div>
          <div className="deal-rail-controls deal-rail-nav"><button type="button" aria-label="Previous deals" onClick={() => dealsRail.current?.scrollBy({ left: -320, behavior: "smooth" })}>‹</button><button type="button" aria-label="Next deals" onClick={() => dealsRail.current?.scrollBy({ left: 320, behavior: "smooth" })}>›</button></div>
        </div>
      </section>

      <section className="home-section home-quiz">
        <div className="wrap home-quiz-inner">
          <div className="quiz-copy">
            <h2>Still unsure what you need?</h2>
            <p>Take our quick quiz to find the products that fit your goals.</p>
            <Link className="btn sm" href="/quiz">Take the questionnaire</Link>
          </div>
          <div className="quiz-visual quiz-visual-single" aria-hidden="true">
            <img src="https://raw.githubusercontent.com/ABION-Tech/tova-ster/main/quiz-background.png" alt="Tova-Ster product range" loading="lazy" decoding="async" />
          </div>
        </div>
      </section>

      {f.bundles.on && store.bundles.length > 0 && (
        <section className="home-section home-combos">
          <div className="wrap">
            <div className="home-section-heading"><h2>Popular combinations</h2><p>Thoughtful pairings, at a better price together.</p></div>
            <div className="bundles combo-grid">{store.bundles.map((b) => <BundleCard key={b.id} b={b} />)}</div>
          </div>
        </section>
      )}

      {f.rewards.on && (
        <section className="home-section home-rewards">
          <div className="wrap">
            <div className="rewards-banner">
              <span className="rewards-gift" aria-hidden="true">🎁</span>
              <div className="rewards-copy">
                <h2>{f.rewards.earn} points for every £1 you spend</h2>
                <ul>
                  <li>{f.rewards.signup} points when you create an account</li>
                  <li>Spend from {f.rewards.minRedeem} points at checkout</li>
                  <li>{f.subscribe.on ? "Earn points on recurring orders too" : "Earn points every time you shop"}</li>
                </ul>
                <Link className="btn sm" href="/account">Claim</Link>
              </div>
            </div>
          </div>
        </section>
      )}

      <InstagramStrip />


    </main>
  );
}
