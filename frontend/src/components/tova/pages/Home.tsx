"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useShop } from "../ShopProvider";
import { ProductCard } from "../ProductCard";
import { BundleCard } from "../BundleCard";
import { HeroCarousel } from "../HeroCarousel";
import { InstagramStrip } from "../Instagram";
import { FreebieOffer } from "../Freebie";
import { Icon } from "../Icons";
import { MediaView, ProductArt } from "../ProductArt";
import { Loading } from "../Loading";
import { NEEDS, gbp, gbpShort, hourLabel, shopHref, stockState, multibuyTitle } from "../../../lib/tova/shop";
import { newsletterApi } from "../../../lib/tova/api";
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
  const { store, live, bySlug, recent, quiz, track } = useShop();
  const [tab, setTab] = useState<"best" | "new" | "gummies">("best");
  const [news, setNews] = useState<{ email: string; ok?: boolean; err?: string }>({ email: "" });
  if (!store) return <Loading />;
  const f = store.features, site = store.site, d = store.delivery;

  const best = [...live.filter((p) => p.badge === "Best seller"), ...live.filter((p) => p.badge !== "Best seller")].slice(0, 5);
  const saleProducts = live.filter((p) => p.wasPrice !== null && p.wasPrice > p.price);
  const tabList = tab === "best" ? (saleProducts.length ? saleProducts.slice(0, 5) : best)
    : tab === "new" ? [...live].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 5)
    : [...new Set([...live.filter((p) => p.format === "Gummies"), ...live.filter((p) => p.audiences.includes("kids"))])].slice(0, 5);
  const recentProducts = recent.map((s) => bySlug.get(s)).filter((p): p is NonNullable<typeof p> => !!p && !p.hidden).slice(0, 5);
  const quizSet = (quiz.productSlugs ?? []).map((s) => bySlug.get(s)).filter((p): p is NonNullable<typeof p> => !!p && !p.hidden);
  const quizPreview = (quizSet.length ? quizSet : live).slice(0, 3);
  const hasSale = saleProducts.length > 0;
  const dealsHeading = tab === "new" ? "New in" : tab === "gummies" ? "Gummies" : hasSale ? "Today's deals" : "Popular products";
  const categories = [
    { label: "Training", need: NEEDS.find((n) => n.id === "training"), href: shopHref({ need: "training" }) },
    { label: "Immunity", need: NEEDS.find((n) => n.id === "immunity"), href: shopHref({ need: "immunity" }) },
    { label: "Kids", need: NEEDS.find((n) => n.id === "kids"), href: shopHref({ who: "kids" }) },
    { label: "Wellness", need: undefined, href: "/shop" },
    { label: "Beauty", need: NEEDS.find((n) => n.id === "beauty"), href: shopHref({ need: "beauty" }) },
  ];

  async function signup(e: FormEvent) {
    e.preventDefault();
    try {
      await newsletterApi.signup(news.email);
      setNews({ email: "", ok: true });
      track("newsletter", "Signed up to emails");
    } catch (err) {
      setNews({ ...news, err: err instanceof Error ? err.message : "Please try again." });
    }
  }

  return (
    <main className="tova-home-refresh">
      <section className="hero">
        <div className="hero-bleed"><HeroCarousel /></div>
        <div className="wrap">
          <div className="trust">
            <div><Icon.truck /><span><b>{f.freeDelivery.on ? `Free UK delivery over ${gbpShort(f.freeDelivery.threshold)}` : "Superfast UK delivery"}</b>Order by {hourLabel(d.cutoffHour)}, sent promptly</span></div>
            <div><Icon.repeat /><span><b>{f.subscribe.on ? `Flexible subscriptions: save ${f.subscribe.discount}%` : "Everyday convenience"}</b>{f.subscribe.on ? "Skip, pause or cancel any time" : "Simple products, easy reorders"}</span></div>
            <div><Icon.star /><span><b>{f.rewards.on ? `Earn ${f.rewards.earn} points per £1` : "Clear, considered formulas"}</b>{f.rewards.on ? `${f.rewards.signup} points when you join` : "Straightforward everyday wellness"}</span></div>
            <div><Icon.lock /><span><b>Secure checkout</b>{[f.payments.card && "Card", f.payments.applePay && "Apple Pay", f.payments.googlePay && "Google Pay", f.payments.paypal && "PayPal"].filter(Boolean).join(", ")}</span></div>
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
                  <span className="category-image">
                    {category.label === "Beauty" ? (
                      <svg className="beauty-category-icon" viewBox="0 0 120 120" role="img" aria-label="Flowing feminine hairstyle">
                        <path d="M77 19c-8-7-22-7-32 0-11 8-16 22-14 37 1 9 5 15 8 21-1 12-8 19-15 25 13 1 25-4 32-13 8 5 19 6 29 1-7-7-9-15-7-24 5-7 9-16 9-26 0-9-3-16-10-21Z" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"/>
                        <path d="M39 34c8-13 25-19 39-9M33 49c-1 18 8 27 7 39M87 42c5 17-1 29-8 39M47 18c-1 9 4 14 11 17M26 89c7-2 12-7 15-14M76 91c7 1 13-1 18-5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"/>
                      </svg>
                    ) : media ? <MediaView media={media} /> : product ? <ProductArt slug={product.slug} name={product.name} image={product.images[0]?.url} alt="" /> : null}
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
              <span className="deal-kicker">✦</span>
              <div><h2>{dealsHeading}</h2>
                {f.multibuy.on && <p>{multibuyTitle(f.multibuy.mode)}</p>}
              </div>
            </div>
            <Link href="/shop" className="text-link">Shop all products</Link>
          </div>
          <div className="tabs deal-tabs" role="group" aria-label="Product lists">
            {([[ "best", "Best sellers" ], [ "new", "New in" ], [ "gummies", "Gummies" ]] as const).map(([key, label]) => (
              <button key={key} className="chip" aria-pressed={tab === key} onClick={() => setTab(key)}>{label}</button>
            ))}
          </div>
          <div className="deal-grid">{tabList.slice(0, 4).map((p) => <DealCard key={p.id} p={p} />)}</div>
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

      {f.subscribe.on && (
        <section className="home-section home-subscribe">
          <div className="wrap">
            <div className="subscribe-callout">
              <div><span className="eyebrow">A routine that works around you</span><h2>Subscribe &amp; save {f.subscribe.discount}%</h2>
                <p>Choose how often your products arrive. Skip, pause or cancel whenever you need to.</p>
                <p className="subscribe-frequency">Delivery options: {f.subscribe.freqs.map((m) => m === 1 ? "every month" : `every ${m} months`).join(", ")}.</p>
              </div>
              <Link className="btn sm" href="/shop">Choose your products</Link>
            </div>
          </div>
        </section>
      )}

      {site.banner.on && site.banner.media && (
        <section className="home-section">
          <div className="wrap">
            <div className="storyband">
              <MediaView media={site.banner.media} className="storymedia" />
              <div className="storycopy"><h2>{site.banner.title}</h2><p>{site.banner.text}</p><div><Link className="btn light" href="/shop">Shop the range</Link></div></div>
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
