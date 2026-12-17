import Image from 'next/image';
import Link from 'next/link';

import styles from './PageHero.module.css';

export interface PageHeroProps {
  title: string;
  breadcrumbLabel: string;
  bannerImageUrl?: string;
}

const DEFAULT_BANNER = 'https://kalasmruti.com/wp-content/uploads/2024/09/about_banner-1.png';

export function PageHero({
  title,
  breadcrumbLabel,
  bannerImageUrl = DEFAULT_BANNER,
}: PageHeroProps) {
  return (
    <section className={styles.hero}>
      <Image
        src={bannerImageUrl}
        alt=""
        fill
        priority
        sizes="(max-width: 1320px) 100vw, 1320px"
        className={styles.bgImage}
      />
      <div className={styles.overlay} />
      <div className={styles.content}>
        <h1 className={styles.title}>{title}</h1>
        <nav className={styles.breadcrumb} aria-label="Breadcrumb">
          <Link href="/" className={styles.crumbLink}>
            Home
          </Link>
          <span aria-hidden="true" className={styles.crumbSep}>
            »
          </span>
          <span className={styles.crumbCurrent}>{breadcrumbLabel}</span>
        </nav>
      </div>
    </section>
  );
}
