"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useShop } from "./ShopProvider";
import { Icon } from "./Icons";
import { ProductArt } from "./ProductArt";
import { FORMATS, NEEDS, WHO, announcementLines, gbp, shopHref } from "../../lib/tova/shop";
import { memory } from "../../lib/tova/memory";
import { api } from "../../lib/tova/api";

function Announcement({ messages }: { messages: string[] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (messages.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((n) => n + 1), 5000);
    return () => clearInterval(t);
  }, [messages.length]);
  return <div className="announce" aria-live="polite"><span key={i}>{messages[i % messages.length]}</span></div>;
}

function Search() {
  const { live, track } = useShop();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => { setRecentSearches(memory.get<string[]>("searches") ?? []); }, []);
  useEffect(() => {
    const close = (e: PointerEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);

  const v = q.trim().toLowerCase();
  const res = v
    ? live.filter((p) => `${p.name} ${p.short_description ?? ""} ${p.needs.join(" ")} ${p.format}`.toLowerCase().includes(v)).slice(0, 4)
    : live.filter((p) => p.badge === "Best seller").slice(0, 3);

  function go(term: string) {
    const t = term.trim();
    if (!t) return;
    const list = [t.toLowerCase(), ...recentSearches.filter((r) => r !== t.toLowerCase())].slice(0, 4);
    memory.set("searches", list); setRecentSearches(list);
    const found = live.filter((p) => `${p.name} ${p.short_description ?? ""} ${p.needs.join(" ")} ${p.format}`.toLowerCase().includes(t.toLowerCase())).length;
    track("search", `Searched “${t}”${found ? ` (${found} found)` : " (nothing found)"}`, { q: t.toLowerCase(), results: found, noResults: found === 0 });
    setOpen(false);
    router.push(shopHref({ q: t }));
  }

  return (
    <div className="search" ref={box}>
      <label className="sr" htmlFor="q">Search products</label>
      <Icon.search />
      <input id="q" type="search" placeholder="Find vitamins..." autoComplete="off" value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)}
        onKeyDown={(e) => { if (e.key === "Enter") go(q); if (e.key === "Escape") setOpen(false); }} />
      {open && (
        <div className="sugg">
          <div>
            <h4>{v ? "Products" : "Popular right now"}</h4>
            {res.length ? res.map((p) => (
              <Link key={p.id} className="row" href={`/products/${p.slug}`} onClick={() => setOpen(false)}>
                <span className="th"><ProductArt slug={p.slug} name={p.name} image={p.images[0]?.url} alt="" /></span>
                <span><b>{p.name}</b><br /><span className="num" style={{ color: "var(--ink-2)" }}>{gbp(p.price)}</span></span>
              </Link>
            )) : <p style={{ fontSize: 14 }}>No products match “{q}”.</p>}
          </div>
          {v ? <button className="btn ghost sm" onClick={() => go(q)}>See all results</button>
            : recentSearches.length > 0 && (
              <div><h4>Recent searches</h4><div className="chips">{recentSearches.map((r) => <button key={r} className="chip" onClick={() => go(r)}>{r}</button>)}</div></div>
            )}
        </div>
      )}
    </div>
  );
}

export function Header() {
  const { store, cart, user, setDrawer, setMenu } = useShop();
  const [destination, setDestination] = useState("…");
  useEffect(() => {
    if (cart?.postcode) { setDestination(cart.postcode); return; }
    if (!user) { setDestination("…"); return; }
    api<{ addresses: { postal_code: string | null; is_default: boolean }[] }>("/addresses")
      .then(({ addresses }) => { const a = addresses.find((x) => x.is_default) ?? addresses[0]; setDestination(a?.postal_code || "…"); })
      .catch(() => setDestination("…"));
  }, [cart?.postcode, user]);
  if (!store) return null;
  const f = store.features;
  const count = cart?.pricing.itemCount ?? 0;
  const lines = announcementLines(f);
  return (
    <>
      {f.announcement.on && lines.length > 0 && <Announcement messages={lines} />}
      <header className="hdr"><div className="wrap">
        <button className="icon-btn burger" onClick={() => setMenu(true)} aria-label="Open menu"><Icon.menu /></button>
        <Link className="logo" href="/" aria-label="Tova-Ster home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/monogram.png" alt="" />
        </Link>
        <div className="header-fulfilment">
          <Link href="/account?next=/checkout" className="delivery-location" aria-label="Choose your delivery address"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.2"/></svg>Deliver to {destination}</Link>
          <Link href="/account/orders" className="track-order"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h11v10H3zM14 10h4l3 3v4h-7z"/><circle cx="7.5" cy="18" r="1.8"/><circle cx="17.5" cy="18" r="1.8"/></svg>Track your order</Link>
        </div>
        <nav className="mainnav" aria-label="Main">
          <div><Link href="/shop">Shop</Link>
            <div className="mega"><div className="wrap">
              <div><h4>By need</h4><ul>{NEEDS.map((n) => <li key={n.id}><Link href={shopHref({ need: n.id })}>{n.name}</Link></li>)}</ul></div>
              <div><h4>Who it&apos;s for</h4><ul>{WHO.map((w) => <li key={w.id}><Link href={shopHref({ who: w.id })}>{w.name}</Link></li>)}</ul></div>
              <div><h4>By format</h4><ul>{FORMATS.map((x) => <li key={x}><Link href={shopHref({ format: x })}>{x}</Link></li>)}<li><Link href="/shop">Shop all</Link></li></ul></div>
              {f.quiz.on ? (
                <div className="promo"><h3>Not sure where to start?</h3><p>Answer a few quick questions and get a short list made for you{f.quiz.discount ? `, with ${f.quiz.discount}% off the set` : ""}.</p><div><Link className="btn gold sm" href="/quiz">Find your vitamins</Link></div></div>
              ) : (
                <div className="promo"><h3>Best sellers</h3><p>The pots people come back for.</p><div><Link className="btn gold sm" href={shopHref({ sort: "best" })}>Shop best sellers</Link></div></div>
              )}
            </div></div>
          </div>
          <div><Link href={shopHref({ who: "kids" })}>Kids</Link></div>
          {(f.bundles.on || f.multibuy.on) && <div><Link href="/offers">Offers</Link></div>}
          {f.quiz.on && <div><Link href="/quiz">Find your vitamins</Link></div>}
        </nav>
        <div className="tools">
          <Search />
          <Link className="deals-nav" href="/offers" aria-label="Deals">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M12 2.5c.9 2.5 3.8 3.6 3.8 6.2 1.1-1 1.3-2.3 1.1-3.4 2.3 1.9 4.1 4.2 4.1 7.4A8.9 8.9 0 1 1 3.2 12c0-2.7 1.2-5.1 3.7-7.2-.2 2.6.7 4.1 2.1 4.8C9.1 6.8 10.5 4.4 12 2.5Z" fill="currentColor"/>
              <path d="M8.4 13.8 15.6 18M15.6 13.8 8.4 18" stroke="#090909" strokeWidth="1.4" strokeLinecap="round"/>
            </svg>
            <span>Deals</span>
          </Link>
          {f.rewards.on && user && cart && <Link className="pts-pill" href="/account">{cart.pointsBalance} points</Link>}
          <Link className="header-action" href="/account" aria-label="Your account"><Icon.user /><span>Me</span></Link>
          <button className="header-action" onClick={() => setDrawer(true)} aria-label={`Cart, ${count} items`}><Icon.bag /><span>Cart</span>{count > 0 && <span className="badge-count">{count}</span>}</button>
        </div>
      </div></header>
    </>
  );
}
