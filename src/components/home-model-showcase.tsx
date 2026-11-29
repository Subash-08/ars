"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { PublicProduct } from "@/lib/catalog";
import { bookingUrl } from "@/lib/navigation";
import { useCopy, useSiteLanguage } from "./site-language";
import styles from "./home-model-showcase.module.css";

const artwork: Record<string, { path: string; originals: string[] }> = {
  "kinetic-e-luna-pro-x3": { path: "/assets/bikes/showcase-pro-x3.webp", originals: ["/assets/bikes/hires-yellow.jpg", "/assets/bikes/studio-yellow-hd.jpg"] },
  "e-luna-commercial-cargo": { path: "/assets/bikes/showcase-cargo.webp", originals: ["/assets/bikes/cargo-heavy-hd.jpg"] },
  "e-luna-city-commuter": { path: "/assets/bikes/showcase-commuter.webp", originals: ["/assets/bikes/commuter-family-hd.jpg"] },
};

export function HomeModelShowcase({ products }: { products: PublicProduct[] }) {
  const [selected, setSelected] = useState(0);
  const [paused, setPaused] = useState(false);
  const [interacting, setInteracting] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const root = useRef<HTMLElement>(null);
  const copy = useCopy();
  const { language } = useSiteLanguage();
  const active = products[selected] ?? products[0];
  const playbackPaused = paused || interacting;

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(preference.matches);
    update();
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (paused || interacting || reducedMotion || products.length < 2) return;
    const timer = window.setInterval(() => {
      const bounds = root.current?.getBoundingClientRect();
      if (document.hidden || !bounds || bounds.top >= innerHeight || bounds.bottom <= 0) return;
      setSelected(index => (index + 1) % products.length);
    }, 8000);
    return () => window.clearInterval(timer);
  }, [paused, interacting, reducedMotion, products.length, selected]);

  if (!active) return <section id="electric-family" className={styles.empty}>
    <h2>{copy("The E-Luna collection")}</h2>
    <p>{copy("Our Salem team can help with configurations, prices and a test ride.")}</p>
    <Link href="/book-test-ride?inquiry=enquiry">{copy("Contact the showroom")} <ArrowRight size={17} /></Link>
  </section>;

  const index = products.indexOf(active);
  const cutout = artwork[active.slug];
  const image = cutout?.originals.includes(active.image) ? cutout.path : active.image;
  const name = active.name.replace(/^Kinetic\s+/, "");
  const details = [
    { label: "Listed range*", value: active.range },
    { label: "Battery*", value: active.battery.replace(/\s+(Advanced )?Li-ion/i, "") },
    { label: "Payload", value: active.payload },
  ];

  function change(direction: number) {
    setSelected((index + direction + products.length) % products.length);
  }

  return <section ref={root} id="electric-family" aria-labelledby="collection-title" aria-roledescription={copy("carousel")} className={styles.showcase}
    onFocusCapture={event => {
      // Keep links and model controls stable for keyboard users. The playback
      // button must remain able to resume without requiring focus to leave.
      if (!(event.target instanceof Element && event.target.closest("[data-slideshow-toggle]"))) setInteracting(true);
    }} onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setInteracting(false); }}>
    <header className={styles.header}>
      <h2 id="collection-title">{language === "ta" ? "முழுவதும் மின்சாரத்தில்." : "BUILT FOR YOUR\nEVERYDAY."}</h2>
      <div role="group" aria-label={copy("Choose a model")} className={styles.models}>
        {products.map((product, i) => <button key={product.id} type="button" aria-pressed={i === index}
          onClick={() => setSelected(i)}>{product.name.replace(/^Kinetic\s+/, "").replace(/^E-Luna\s+/, "")}</button>)}
        {products.length > 1 && !reducedMotion && <button type="button" data-slideshow-toggle className={styles.pause} aria-label={copy(playbackPaused ? "Resume model slideshow" : "Pause model slideshow")} onClick={() => { setInteracting(false); setPaused(!playbackPaused); }}>
          {playbackPaused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
        </button>}
      </div>
    </header>

    <div className={styles.stage}>
      <dl key={`specs-${active.id}`} className={styles.specs}>
        {details.map(item => <div key={item.label}><dt>{copy(item.label)}</dt><dd>{item.value}</dd></div>)}
      </dl>
      <div key={`bike-${active.id}`} className={styles.bike}>
        <div className={styles.shadow} aria-hidden="true" />
        <Image src={image} alt={active.name} fill sizes="(max-width: 600px) 100vw, (max-width: 1000px) 82vw, 72vw"
          className={styles.image} />
      </div>
      {products.length > 1 && <div className={styles.arrows} role="group" aria-label={copy("Browse models")}>
        <button type="button" onClick={() => change(-1)} aria-label={copy("Previous model")}><ArrowLeft aria-hidden="true" size={25} /></button>
        <button type="button" onClick={() => change(1)} aria-label={copy("Next model")}><ArrowRight aria-hidden="true" size={25} /></button>
      </div>}
    </div>

    <div key={active.id} className={styles.footer}>
      <div className={styles.modelCopy} aria-live={paused || interacting || reducedMotion ? "polite" : "off"} aria-atomic="true">
        <h3>{name}</h3>
        <p>{copy(active.description)}</p>
      </div>
      <div className={styles.purchase}>
        {active.price && <div className={styles.price}><strong>{active.price}</strong><span>{copy("Indicative listed price. Request the current on-road quote.")}</span></div>}
        <div className={styles.actions}>
          <Link href={bookingUrl({ model: active.name })} className={styles.book}>{copy("Book a Test Ride")}<ArrowRight size={24} aria-hidden="true" /></Link>
          <Link href={`/e-luna/${active.slug}`} className={styles.discover}>{copy("View bike details")}<ArrowRight size={24} aria-hidden="true" /></Link>
        </div>
      </div>
    </div>
    <p className={styles.caption}>{copy("Listed specifications. Confirm the exact variant and configuration with the showroom.")}</p>
  </section>;
}
