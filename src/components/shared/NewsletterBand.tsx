'use client';

import Image from 'next/image';
import { useState, type FormEvent } from 'react';

import { siteConfig } from '@/config/site';
import { DEFAULT_WPSF_FORM_ALIAS } from '@/lib/wp/subscription-form';

import styles from './NewsletterBand.module.css';

export function NewsletterBand() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus('submitting');
    setMessage('');

    try {
      const response = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          wpsf_email: email,
          form_alias: DEFAULT_WPSF_FORM_ALIAS,
        }),
      });
      const data = (await response.json()) as { message?: string; error?: string };
      if (!response.ok) {
        setStatus('error');
        setMessage(data.error ?? 'Subscription failed. Please try again.');
        return;
      }
      setStatus('success');
      setMessage(data.message ?? 'Subscribed successfully!');
      setEmail('');
    } catch {
      setStatus('error');
      setMessage('Network error. Please try again.');
    }
  }

  return (
    <section className={styles.band} aria-label="Event updates newsletter">
      <div className={styles.inner}>
        <div className={styles.copyCol}>
          <h2 className={styles.heading}>Be the first to know about our upcoming events.</h2>
          <form
            className={styles.form}
            data-wpsf-form-alias={DEFAULT_WPSF_FORM_ALIAS}
            onSubmit={handleSubmit}
          >
            <label htmlFor="wpsf_email" className={styles.srOnly}>
              Enter your email address
            </label>
            <input
              id="wpsf_email"
              name="wpsf_email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              className={styles.input}
            />
            <button
              type="submit"
              name="wpsf_form_submit"
              disabled={status === 'submitting'}
              className={styles.submitBtn}
            >
              {status === 'submitting' ? 'Sending...' : 'Subscribe'}
            </button>
          </form>
          {message ? (
            <p role="status" className={status === 'error' ? styles.errorMsg : styles.successMsg}>
              {message}
            </p>
          ) : null}
        </div>

        <div className={styles.logoCol}>
          <Image
            src={siteConfig.signupLogoUrl}
            alt="Kalasmruti Logo"
            width={158}
            height={186}
            unoptimized
            className={styles.logo}
          />
        </div>
      </div>
    </section>
  );
}
