'use client';

import { useState, type FormEvent } from 'react';

import { DEFAULT_CONTACT_GRAVITY_FORM } from '@/lib/wp/gravity-forms';
import type { GravityFormField, GravityFormSchema } from '@/lib/wp/types';

import styles from './ContactForm.module.css';

export interface ContactFormProps {
  form?: GravityFormSchema;
}

function buildEmptyValues(fields: readonly GravityFormField[]): Record<string, string> {
  const initial: Record<string, string> = {};
  for (const field of fields) {
    initial[field.inputName] = '';
  }
  return initial;
}

export function ContactForm({ form }: ContactFormProps) {
  const activeForm = form ?? DEFAULT_CONTACT_GRAVITY_FORM;
  const [values, setValues] = useState<Record<string, string>>(() =>
    buildEmptyValues(activeForm.fields),
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [feedback, setFeedback] = useState('');

  function handleChange(inputName: string, nextValue: string) {
    setValues((prev) => ({ ...prev, [inputName]: nextValue }));
    if (fieldErrors[inputName]) {
      setFieldErrors((prev) =>
        Object.fromEntries(Object.entries(prev).filter(([key]) => key !== inputName)),
      );
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus('submitting');
    setFeedback('');
    setFieldErrors({});

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const data = (await response.json()) as {
        message?: string;
        error?: string;
        fieldErrors?: Record<string, string>;
      };
      if (!response.ok) {
        setStatus('error');
        setFeedback(data.error ?? 'Could not submit form.');
        if (data.fieldErrors) {
          setFieldErrors(data.fieldErrors);
        }
        return;
      }
      setStatus('success');
      setFeedback(data.message ?? 'Message sent!');
      setValues(buildEmptyValues(activeForm.fields));
    } catch {
      setStatus('error');
      setFeedback('Network error. Please try again.');
    }
  }

  const visibleFields = activeForm.fields.filter((f) => f.type !== 'honeypot');
  const honeypotFields = activeForm.fields.filter((f) => f.type === 'honeypot');

  return (
    <form
      id={`gform_${activeForm.formId}`}
      data-gf-form-id={activeForm.formId}
      className={styles.form}
      onSubmit={handleSubmit}
    >
      <div className={styles.fieldsGrid}>
        {visibleFields.map((field) => {
          const controlId = `gf-${activeForm.formId}-${field.inputName}`;
          const errorText = fieldErrors[field.inputName];
          const errorId = `${controlId}-error`;
          const hintId = `${controlId}-hint`;
          const describedBy =
            [errorText ? errorId : null, field.instruction ? hintId : null]
              .filter(Boolean)
              .join(' ') || undefined;

          return (
            <div
              key={field.inputName}
              className={
                field.width === 'full' ? `${styles.field} ${styles.fieldFull}` : styles.field
              }
            >
              <label htmlFor={controlId} className={styles.label}>
                {field.label} {field.required ? <span className={styles.req}>*</span> : null}
              </label>

              {field.type === 'textarea' ? (
                <textarea
                  id={controlId}
                  name={field.inputName}
                  rows={4}
                  required={field.required}
                  placeholder={field.placeholder || undefined}
                  value={values[field.inputName] ?? ''}
                  onChange={(e) => handleChange(field.inputName, e.target.value)}
                  aria-invalid={errorText ? 'true' : undefined}
                  aria-describedby={describedBy}
                  className={
                    errorText ? `${styles.textarea} ${styles.inputError}` : styles.textarea
                  }
                />
              ) : (
                <input
                  id={controlId}
                  name={field.inputName}
                  type={field.type}
                  required={field.required}
                  placeholder={field.placeholder || undefined}
                  value={values[field.inputName] ?? ''}
                  onChange={(e) => handleChange(field.inputName, e.target.value)}
                  aria-invalid={errorText ? 'true' : undefined}
                  aria-describedby={describedBy}
                  className={errorText ? `${styles.input} ${styles.inputError}` : styles.input}
                />
              )}

              {field.instruction ? (
                <span id={hintId} className={styles.fieldHint}>
                  {field.instruction}
                </span>
              ) : null}

              {errorText ? (
                <span id={errorId} className={styles.fieldError}>
                  {errorText}
                </span>
              ) : null}
            </div>
          );
        })}
      </div>

      {honeypotFields.map((hp) => {
        const hpId = `gf-${activeForm.formId}-${hp.inputName}`;
        return (
          <div key={hp.inputName} className={styles.honeypot} aria-hidden="true">
            <label htmlFor={hpId}>Leave this field blank</label>
            <input
              id={hpId}
              name={hp.inputName}
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={values[hp.inputName] ?? ''}
              onChange={(e) => handleChange(hp.inputName, e.target.value)}
            />
          </div>
        );
      })}

      <button type="submit" disabled={status === 'submitting'} className={styles.submitBtn}>
        {status === 'submitting' ? 'Submitting...' : activeForm.submitLabel}
      </button>

      {feedback ? (
        <p role="status" className={status === 'error' ? styles.errorMsg : styles.successMsg}>
          {feedback}
        </p>
      ) : null}
    </form>
  );
}
