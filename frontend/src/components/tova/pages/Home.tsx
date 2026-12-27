"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useShop } from "../ShopProvider";
import { BundleCard } from "../BundleCard";
import { HeroCarousel } from "../HeroCarousel";
import { InstagramStrip } from "../Instagram";
import { Icon } from "../Icons";
import { MediaView, ProductArt } from "../ProductArt";
import { Loading } from "../Loading";
import { NEEDS, gbp, hourLabel, shopHref, stockState, multibuyTitle } from "../../../lib/tova/shop";
import type { Product } from "../../../lib/tova/types";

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
      <div className="deal-meta">
        <span>{p.badge === "New" ? "NEW IN" : discount ? "SPECIAL OFFER" : "TOVA-STER PICK"}</span>
        {discount !== null && <b>{discount}% OFF</b>}
      </div>
      <h3><Link href={`/products/${p.slug}`}>{p.name}</Link></h3>
      {p.short_description && <p className="deal-description">{p.short_description}</p>}
      <div className="deal-price">
        <strong className="num">{gbp(p.price)}</strong>
        {p.wasPrice && p.wasPrice > p.price && <del className="num">{gbp(p.wasPrice)}</del>}
      </div>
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
  if (!store) return <Loading />;
  const f = store.features, site = store.site, d = store.delivery;

  const saleProducts = live.filter((p) => p.wasPrice !== null && p.wasPrice > p.price);
  const dealProducts = (saleProducts.length ? saleProducts : live).slice(0, 4);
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
              const product = (category.need ? bySlug.get(category.need.hero) : undefined) ?? live[0];
              const media = category.need ? site.needs[category.need.id] : undefined;
              return (
                <Link className="category-tile" href={category.href} key={category.label}>
                  <span className={`category-image category-art category-${category.label.toLowerCase()}`}>
                    {category.label === "Training" && <svg viewBox="0 0 96 96" aria-hidden="true"><g transform="rotate(-28 48 48)" fill="none" stroke="#D75A45" strokeWidth="7" strokeLinecap="round"><path d="M20 48h56M17 34v28M28 29v38M68 29v38M79 34v28"/></g><path d="M25 20c7-4 13 0 14 8-8 2-14-1-14-8Zm34 44c9-5 17 0 18 10-10 2-17-2-18-10Z" fill="#E9A07A"/></svg>}
                    {category.label === "Immunity" && <svg viewBox="0 0 96 96" aria-hidden="true"><path d="M25 69C18 40 39 20 73 20 72 54 54 76 25 69Z" fill="#4E9A7D"/><path d="M23 75c14-19 26-31 46-47" fill="none" stroke="#236D58" strokeWidth="4" strokeLinecap="round"/><path d="M43 54c-1-10-7-16-15-19M52 45c10 0 16 4 20 11" fill="none" stroke="#B8D9C7" strokeWidth="3" strokeLinecap="round"/></svg>}
                    {category.label === "Kids" && <svg viewBox="0 0 96 96" aria-hidden="true"><path d="M24 44c0-18 12-29 25-29s25 11 25 29v18H24Z" fill="#DDA36F"/><ellipse cx="49" cy="52" rx="22" ry="25" fill="#EFC49D"/><path d="M28 43c1-18 12-28 25-27 12 1 20 10 21 25-8-1-14-7-18-14-6 9-16 14-28 16Z" fill="#76523F"/><circle cx="41" cy="52" r="2" fill="#4A382E"/><circle cx="58" cy="52" r="2" fill="#4A382E"/><path d="M44 64c4 4 9 4 13 0" fill="none" stroke="#B86E62" strokeWidth="2.5" strokeLinecap="round"/><path d="M24 78c8-9 17-12 25-12s18 3 25 12" fill="#75A7A0"/></svg>}
                    {category.label === "Wellness" && <svg viewBox="0 0 96 96" aria-hidden="true"><g transform="translate(48 46)"><path d="M0-27C-20-39-25-17-8-7-31-9-33 15-9 14-25 32-3 43 5 18 14 41 35 29 19 11 43 10 38-14 13-8 24-30 7-39 0-27Z" fill="#78966E"/><circle r="9" fill="#E8C67A"/><circle r="3" fill="#B8893E"/></g><path d="M48 57v25m0-11c-7-8-14-8-19-7m19 1c6-8 13-9 19-8" fill="none" stroke="#63836A" strokeWidth="3" strokeLinecap="round"/></svg>}
                    {category.label === "Beauty" && <svg viewBox="0 0 96 96" aria-label="Woman with flowing hair"><path d="M25 43c-2-20 9-33 25-33 17 0 27 14 23 34-2 11-6 18-10 24 9 7 12 13 13 19H18c2-10 7-17 15-22-6-6-8-13-8-22Z" fill="#8A594B"/><path d="M31 43c0-15 8-24 19-24 12 0 20 9 20 24v10c0 15-9 24-20 24S31 68 31 53Z" fill="#E9B99D"/><path d="M29 45c-1-20 9-31 23-31 13 0 23 10 22 28-8-3-15-10-18-18-5 9-15 16-27 21Z" fill="#553A35"/><path d="M29 47c-5 12-3 26 5 34-10-2-17-10-18-22-1-11 4-22 13-29Zm43-5c7 14 3 30-7 40 14-3 21-15 19-28-1-7-5-13-12-17Z" fill="#70483F"/><path d="M41 52h1m15 0h1" stroke="#49352F" strokeWidth="3" strokeLinecap="round"/><path d="M45 64c4 3 8 3 12 0" fill="none" stroke="#B66F68" strokeWidth="2" strokeLinecap="round"/><path d="M23 87c6-12 15-17 25-17s19 5 25 17" fill="#B77A91"/></svg>}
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
            <div>
              <span className="deal-kicker" aria-hidden="true">✦</span>
              <div><h2>Today's deals</h2>
                {f.multibuy.on && <p>{multibuyTitle(f.multibuy.mode)}</p>}
              </div>
            </div>
            <div className="deal-countdown" aria-label="Current offers">Limited-time offers</div>
          </div>
          <div className="deal-grid">{dealProducts.map((p) => <DealCard key={p.id} p={p} />)}</div>
        </div>
      </section>

      {quizSet.length > 0 && (
        <section className="home-section home-quiz">
          <div className="wrap home-quiz-inner">
            <div className="quiz-copy">
              <span className="eyebrow">Your saved recommendations</span>
              <h2>Your quiz set is ready</h2>
              <p>{quizSet.map((p) => p.name).join(", ")}. Pick up where you left off{f.quiz.discount ? `, still with ${f.quiz.discount}% off the set` : ""}.</p>
              <Link className="btn sm" href="/quiz?result=1">See my set</Link>
            </div>
            <div className="quiz-visual" role="group" aria-label="Products in your saved set">
              {quizPreview.map((p) => <div key={p.id}><ProductArt slug={p.slug} name={p.name} image={p.images[0]?.url} alt="" /></div>)}
            </div>
          </div>
        </section>
      )}

      {f.quiz.on && !quizSet.length && (
        <section className="home-section home-quiz">
          <div className="wrap home-quiz-inner">
            <div className="quiz-copy">
              <span className="eyebrow">A little help choosing</span>
              <h2>Still unsure of what you need?</h2>
              <p>Answer a few quick questions and we'll suggest up to {f.quiz.max} products, explain why we recommend them, and let you have the set{f.quiz.discount ? ` for ${f.quiz.discount}% off` : ""}.</p>
              <Link className="btn sm" href="/quiz">Take the questionnaire</Link>
            </div>
            <div className="quiz-visual" aria-hidden="true">
              {quizPreview.map((p) => <div key={p.id}><ProductArt slug={p.slug} name={p.name} image={p.images[0]?.url} alt="" /></div>)}
            </div>
          </div>
        </section>
      )}

      {f.bundles.on && store.bundles.length > 0 && (
        <section className="home-section home-combos">
          <div className="wrap">
            <div className="home-section-heading"><h2>Popular combinations</h2><p>Thoughtful pairings, at a better price together.</p></div>
            <div className="bundles combo-grid">{store.bundles.slice(0, 4).map((b) => <BundleCard key={b.id} b={b} />)}</div>
          </div>
        </section>
      )}

      {f.rewards.on && (
        <section className="home-section home-rewards">
          <div className="wrap">
            <div className="rewards-banner">
              <span className="rewards-gift" aria-hidden="true">🎁</span>
              <div className="rewards-copy">
                <span className="eyebrow">Tova-Ster rewards</span>
                <h2>{f.rewards.earn} points for every £1 you spend</h2>
                <ul>
                  <li>{f.rewards.signup} points when you create an account</li>
                  <li>{f.rewards.minRedeem} points = {gbp(f.rewards.pointValue)} off at checkout</li>
                  <li>{f.subscribe.on ? "Earn points on recurring orders too" : "Earn points every time you shop"}</li>
                </ul>
                <Link className="btn sm" href="/account">Claim your rewards</Link>
              </div>
            </div>
          </div>
        </section>
      )}

      <InstagramStrip />

      {recentProducts.length > 0 && (
        <section className="home-section home-recent">
          <div className="wrap">
            <div className="home-section-heading"><div><h2>Recently viewed</h2><p>Pick up where you left off.</p></div></div>
            <div className="grid fill5">{recentProducts.map((p) => <ProductCard key={p.id} p={p} />)}</div>
          </div>
        </section>
      )}

      {f.freebie?.on ? (
        <section className="home-section"><div className="wrap"><FreebieOffer where="home" /></div></section>
      ) : (
        <section className="home-section"><div className="wrap"><div className="news">
          <div><h2>{f.welcome.on ? `${f.welcome.pct}% off your first order` : "News, offers and new products"}</h2><p style={{ color: "var(--ink-2)", marginTop: 8 }}>One email a fortnight: new products, offers, and practical guides to everyday wellness.</p></div>
          {news.ok ? (
            <div className="notice good">Thanks, you're signed up.{f.welcome.on ? <> Use code <b>{f.welcome.code}</b> on your first order.</> : null}</div>
          ) : (
            <form onSubmit={signup}>
              <label className="sr" htmlFor="nemail">Email address</label>
              <input id="nemail" type="email" required placeholder="Your email address" value={news.email} onChange={(e) => setNews({ email: e.target.value })} />
              <button className="btn" type="submit">Sign up</button>
              <label className="consent"><input type="checkbox" required /> I'm 18 or over and happy to receive marketing emails. Unsubscribe any time.</label>
              {news.err && <p className="formerr">{news.err}</p>}
            </form>
          )}
        </div></div></section>
      )}
    </main>
  );
}
