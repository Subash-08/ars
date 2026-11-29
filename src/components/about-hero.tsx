import Image from "next/image";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, MapPin } from "lucide-react";
import { Copy } from "./site-language";
import { Reveal } from "./reveal";
import styles from "./about-hero.module.css";

export function AboutHero() {
  return <section className={styles.hero} aria-labelledby="about-title">
    <div className={styles.wrap}>
      <nav className={styles.breadcrumb} aria-label="Breadcrumb">
        <Link href="/"><Copy>{"Home"}</Copy></Link><span aria-hidden="true">/</span><span><Copy>{"About ARS Motors"}</Copy></span>
      </nav>
      <div className={styles.layout}>
        <div className={styles.content}>
          <Reveal>
            <p className={styles.identity}><span aria-hidden="true"/><Copy>{"ARS Motors · Salem"}</Copy></p>
            <h1 id="about-title"><Copy>{"A local start."}</Copy><br/><Copy>{"An electric future."}</Copy></h1>
            <p className={styles.introduction}><Copy>{"ARS Motors helps Salem's everyday riders and local businesses explore Kinetic Green E-Luna."}</Copy></p>
            <Link href="/showrooms" className={styles.visit}><Copy>{"Find your showroom"}</Copy><ArrowUpRight size={21} aria-hidden="true"/></Link>
          </Reveal>
          <Reveal delay={140}>
            <div className={styles.note}>
              <p><Copy>{"Start with your everyday."}</Copy></p>
              <p><Copy>{"Tell us about your commute, your deliveries, or your first electric ride. We’ll help you explore the options in person."}</Copy></p>
              <Link href="#our-approach"><Copy>{"Get to know ARS Motors"}</Copy><ArrowDownRight size={17} aria-hidden="true"/></Link>
            </div>
          </Reveal>
        </div>
        <Reveal className={styles.showroom} delay={100}>
          <div className={styles.display}>
            <div className={styles.arch} aria-hidden="true"/>
            <p className={styles.displayLabel}><Copy>{"Your next chapter starts here."}</Copy></p>
            <div className={styles.bike}>
              <Image src="/assets/bikes/showcase-pro-x3.webp" alt="Yellow Kinetic E-Luna" fill sizes="(max-width: 800px) 92vw, 48vw" priority/>
            </div>
            <p className={styles.signature}>Kinetic E-Luna</p>
          </div>
          <div className={styles.branches}>
            <p><MapPin size={16} aria-hidden="true"/><Copy>{"Meet us in Salem"}</Copy></p>
            <Link href="/showrooms#seelanaickenpatti"><Copy>{"Seelanaickenpatti"}</Copy><ArrowUpRight size={18} aria-hidden="true"/></Link>
            <Link href="/showrooms#madathur"><Copy>{"Madathur"}</Copy><ArrowUpRight size={18} aria-hidden="true"/></Link>
          </div>
        </Reveal>
      </div>
    </div>
  </section>;
}
