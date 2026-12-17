'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';

import {
  DEFAULT_WPBC_TIME_SLOTS,
  type WpbcDayAvailability,
  type WpbcTimeSlot,
} from '@/lib/wp/booking-calendar';

import styles from './BookingCalendarForm.module.css';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

export function BookingCalendarForm() {
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const initialYear = Number(todayIso.slice(0, 4));
  const initialMonth = Number(todayIso.slice(5, 7)) - 1;

  const [viewYear, setViewYear] = useState(initialYear);
  const [viewMonth, setViewMonth] = useState(initialMonth);
  const [timeSlots, setTimeSlots] = useState<readonly WpbcTimeSlot[]>(DEFAULT_WPBC_TIME_SLOTS);
  const [availability, setAvailability] = useState<Record<string, WpbcDayAvailability>>({});
  const [availabilityStatus, setAvailabilityStatus] = useState<'loading' | 'ready' | 'error'>(
    'loading',
  );

  const [step, setStep] = useState<1 | 2>(1);
  const [date, setDate] = useState('');
  const [slot, setSlot] = useState<string>(DEFAULT_WPBC_TIME_SLOTS[0]?.value ?? '09:00 - 14:00');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [purpose, setPurpose] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [feedback, setFeedback] = useState('');

  const refreshAvailability = useCallback(async () => {
    try {
      const response = await fetch('/api/booking', { cache: 'no-store' });
      if (!response.ok) {
        setAvailabilityStatus('error');
        return;
      }
      const data = (await response.json()) as {
        ok?: boolean;
        timeSlots?: WpbcTimeSlot[];
        dates?: Record<string, WpbcDayAvailability>;
      };
      if (data.timeSlots?.length) {
        setTimeSlots(data.timeSlots);
      }
      if (data.dates) {
        setAvailability(data.dates);
      }
      setAvailabilityStatus(data.ok ? 'ready' : 'error');
    } catch {
      setAvailabilityStatus('error');
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/booking', { cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) {
          if (!cancelled) setAvailabilityStatus('error');
          return;
        }
        const data = (await response.json()) as {
          ok?: boolean;
          timeSlots?: WpbcTimeSlot[];
          dates?: Record<string, WpbcDayAvailability>;
        };
        if (cancelled) return;
        if (data.timeSlots?.length) {
          setTimeSlots(data.timeSlots);
        }
        if (data.dates) {
          setAvailability(data.dates);
        }
        setAvailabilityStatus(data.ok ? 'ready' : 'error');
      })
      .catch(() => {
        if (!cancelled) setAvailabilityStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const bookedSlotsForSelectedDate = useMemo(() => {
    if (!date) return new Set<string>();
    return new Set(availability[date]?.bookedSlotValues ?? []);
  }, [availability, date]);

  const availableSlotsForSelectedDate = useMemo(
    () => timeSlots.filter((s) => !bookedSlotsForSelectedDate.has(s.value)),
    [timeSlots, bookedSlotsForSelectedDate],
  );

  function handleSelectDate(isoDate: string) {
    setDate(isoDate);
    setFeedback('');
    const booked = new Set(availability[isoDate]?.bookedSlotValues ?? []);
    if (booked.has(slot)) {
      const firstOpen = timeSlots.find((s) => !booked.has(s.value));
      if (firstOpen) {
        setSlot(firstOpen.value);
      }
    }
  }

  function prevMonth() {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function nextMonth() {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ day: number; iso: string } | null> = [];
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, iso: toIsoDate(viewYear, viewMonth, d) });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const selectedSlotLabel = timeSlots.find((s) => s.value === slot)?.label ?? slot;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus('submitting');
    setFeedback('');

    try {
      const response = await fetch('/api/booking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date,
          slot,
          firstName,
          lastName,
          phone,
          email,
          purpose,
        }),
      });
      const data = (await response.json()) as {
        message?: string;
        reference?: string;
        error?: string;
      };
      if (!response.ok) {
        setStatus('error');
        setFeedback(data.error ?? 'Could not submit booking request.');
        return;
      }
      setStatus('success');
      setFeedback(
        data.reference
          ? `${data.message} Reference: ${data.reference}`
          : (data.message ?? 'Booking request submitted!'),
      );
      setStep(1);
      setDate('');
      setFirstName('');
      setLastName('');
      setPhone('');
      setEmail('');
      setPurpose('');
      void refreshAvailability();
    } catch {
      setStatus('error');
      setFeedback('Network error. Please try again.');
    }
  }

  const canGoNext =
    Boolean(date) &&
    (availability[date]?.available ?? true) &&
    availableSlotsForSelectedDate.length > 0 &&
    !bookedSlotsForSelectedDate.has(slot);

  return (
    <form className={styles.box} onSubmit={handleSubmit}>
      <div className={styles.legend}>
        <span className={styles.legendItem}>
          <span className={`${styles.swatch} ${styles.swatchAvailable}`} /> Available
        </span>
        <span className={styles.legendItem}>
          <span className={`${styles.swatch} ${styles.swatchPartial}`} /> Partially Booked
        </span>
        <span className={styles.legendItem}>
          <span className={`${styles.swatch} ${styles.swatchUnavailable}`} /> Booked / Unavailable
        </span>
        <span className={styles.legendItem}>
          <span className={`${styles.swatch} ${styles.swatchSelected}`} /> Selected
        </span>
      </div>

      {step === 1 ? (
        <div className={styles.stepPane}>
          <div className={styles.calendarCard}>
            <div className={styles.calendarHeader}>
              <button
                type="button"
                onClick={prevMonth}
                aria-label="Previous month"
                className={styles.navBtn}
              >
                &lsaquo;
              </button>
              <h3 className={styles.monthLabel}>
                {MONTH_NAMES[viewMonth]} {viewYear}
              </h3>
              <button
                type="button"
                onClick={nextMonth}
                aria-label="Next month"
                className={styles.navBtn}
              >
                &rsaquo;
              </button>
            </div>

            <div className={styles.weekdayGrid}>
              {WEEKDAYS.map((wd) => (
                <div key={wd} className={styles.weekday}>
                  {wd}
                </div>
              ))}
            </div>

            <div className={styles.daysGrid}>
              {calendarCells.map((cell, idx) => {
                if (!cell) {
                  return <div key={`empty-${idx}`} className={styles.emptyCell} />;
                }

                const isPast = cell.iso < todayIso;
                const dayAvail = availability[cell.iso];
                const isBookedFull = dayAvail ? !dayAvail.available : false;
                const isPartial =
                  !isBookedFull && Boolean(dayAvail && dayAvail.bookedSlotValues.length > 0);
                const isSelected = date === cell.iso;
                const isDisabled = isPast || isBookedFull;

                const dayClasses = [
                  styles.dayBtn,
                  isSelected
                    ? styles.daySelected
                    : isPast
                      ? styles.dayPast
                      : isBookedFull
                        ? styles.dayUnavailable
                        : isPartial
                          ? styles.dayPartial
                          : styles.dayAvailable,
                ].join(' ');

                return (
                  <button
                    key={cell.iso}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => handleSelectDate(cell.iso)}
                    aria-label={cell.iso}
                    aria-pressed={isSelected}
                    className={dayClasses}
                  >
                    {cell.day}
                  </button>
                );
              })}
            </div>

            <div className={styles.calendarMeta}>
              <span>
                {date ? (
                  <>
                    Selected date: <strong>{date}</strong>
                  </>
                ) : (
                  'Select an available date from the calendar'
                )}
              </span>
              {availabilityStatus === 'loading' ? (
                <span className={styles.syncHint}>Syncing WordPress availability...</span>
              ) : null}
            </div>
          </div>

          <fieldset className={styles.slotGroup}>
            <legend className={styles.label}>
              Time Slots <span className={styles.req}>*</span>
            </legend>
            <div className={styles.slotGrid}>
              {timeSlots.map((option) => {
                const isBooked = bookedSlotsForSelectedDate.has(option.value);
                const isActive = slot === option.value && !isBooked;
                return (
                  <button
                    key={option.value}
                    type="button"
                    disabled={isBooked}
                    onClick={() => setSlot(option.value)}
                    className={
                      isBooked
                        ? `${styles.slotBtn} ${styles.slotBtnBooked}`
                        : isActive
                          ? `${styles.slotBtn} ${styles.slotBtnActive}`
                          : styles.slotBtn
                    }
                  >
                    {option.label}
                    {isBooked ? ' (Booked)' : ''}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <button
            type="button"
            disabled={!canGoNext}
            onClick={() => setStep(2)}
            className={styles.primaryBtn}
          >
            Next
          </button>
        </div>
      ) : (
        <div className={styles.stepPane}>
          <p className={styles.summary}>
            Selected: <strong>{date}</strong> · <strong>{selectedSlotLabel}</strong>
          </p>

          <div className={styles.row}>
            <div className={styles.field}>
              <label htmlFor="booking-first" className={styles.label}>
                First Name <span className={styles.req}>*</span>
              </label>
              <input
                id="booking-first"
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className={styles.input}
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="booking-last" className={styles.label}>
                Last Name <span className={styles.req}>*</span>
              </label>
              <input
                id="booking-last"
                type="text"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className={styles.input}
              />
            </div>
          </div>

          <div className={styles.row}>
            <div className={styles.field}>
              <label htmlFor="booking-phone" className={styles.label}>
                Phone <span className={styles.req}>*</span>
              </label>
              <input
                id="booking-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={styles.input}
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="booking-email" className={styles.label}>
                Email <span className={styles.req}>*</span>
              </label>
              <input
                id="booking-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={styles.input}
              />
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor="booking-purpose" className={styles.label}>
              Purpose of Booking
            </label>
            <textarea
              id="booking-purpose"
              rows={3}
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              className={styles.textarea}
            />
          </div>

          <div className={styles.actions}>
            <button type="button" onClick={() => setStep(1)} className={styles.secondaryBtn}>
              Back
            </button>
            <button type="submit" disabled={status === 'submitting'} className={styles.primaryBtn}>
              {status === 'submitting' ? 'Submitting...' : 'Book Now'}
            </button>
          </div>
        </div>
      )}

      {feedback ? (
        <p role="status" className={status === 'error' ? styles.errorMsg : styles.successMsg}>
          {feedback}
        </p>
      ) : null}
    </form>
  );
}
