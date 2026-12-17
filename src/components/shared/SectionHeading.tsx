import Image from 'next/image';

import { siteConfig } from '@/config/site';

import styles from './SectionHeading.module.css';

export interface SectionHeadingProps {
  title: string;
  as?: 'h1' | 'h2';
}

export function SectionHeading({ title, as = 'h2' }: SectionHeadingProps) {
  const Tag = as;
  return (
    <div className={styles.wrap}>
      <Tag className={styles.title}>{title}</Tag>
      <Image src={siteConfig.dividerUrl} alt="" width={130} height={7} className={styles.divider} />
    </div>
  );
}
