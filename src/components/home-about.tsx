import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { Copy } from "./site-language";
import { Reveal } from "./reveal";
import styles from "./home-about.module.css";

export function HomeAbout() {
  return (
    <section id="about-us" className={styles.section} aria-labelledby="home-about-title">
      <Reveal className={styles.layout}>
        <figure className={styles.visual}>
          <Image src="/assets/bikes/hero-action-hd.jpg" alt="Kinetic E-Luna on display at a showroom" fill sizes="(max-width: 760px) 100vw, 45vw" className={styles.image}/>
          <figcaption className={styles.caption}>
            <MapPin size={18} aria-hidden="true"/>
            <span><Copy>{"Rooted in Salem. Ready for your everyday."}</Copy></span>
          </figcaption>
        </figure>
        <div className={styles.content}>
          <p className={styles.label}><Copy>{"About ARS Motors"}</Copy></p>
          <h2 id="home-about-title"><Copy>{"Your electric journey. A local team."}</Copy></h2>
          <p className={styles.description}><Copy>{"We’re ARS Motors, your Kinetic Green E-Luna dealership in Salem. From your daily commute to your business deliveries, we help you find a ride that fits your day."}</Copy></p>
          <p className={styles.support}><Copy>{"Visit us at Seelanaickenpatti or Madathur to explore the bikes, request a test ride and talk through charging, ownership and service."}</Copy></p>
          <Link href="/about" className={styles.link}><Copy>{"Get to know ARS Motors"}</Copy><ArrowUpRight size={22} aria-hidden="true"/></Link>
          <div className={styles.footnote}><span>ARS</span><p><Copy>{"Local advice. A real conversation. Your next step, together."}</Copy></p></div>
        </div>
      </Reveal>
    </section>
  );
}
