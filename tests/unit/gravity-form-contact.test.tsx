import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { POST } from '@/app/api/contact/route';
import { ContactForm } from '@/features/contact/ContactForm';
import {
  DEFAULT_CONTACT_GRAVITY_FORM,
  parseGravityForm,
  parseGravityFormSubmissionResult,
} from '@/lib/wp/gravity-forms';

const SAMPLE_GF9_HTML = `
<div class='gf_browser_unknown gform_wrapper gravity-theme' id='gform_wrapper_9'>
  <form method='post' id='gform_9' action='/contact-us/' data-formid='9'>
    <div id='gform_fields_9' class='gform_fields'>
      <div id="field_9_4" class="gfield gfield--type-text gfield--width-half gfield_contains_required">
        <label class='gfield_label' for='input_9_4'>First Name<span class="gfield_required">(Required)</span></label>
        <input name='input_4' id='input_9_4' type='text' value='' placeholder='First Name*' aria-required="true" />
      </div>
      <div id="field_9_9" class="gfield gfield--type-text gfield--width-half">
        <label class='gfield_label' for='input_9_9'>Last Name</label>
        <input name='input_9' id='input_9_9' type='text' value='' placeholder='Last Name*' />
      </div>
      <div id="field_9_1" class="gfield gfield--type-text gfield--width-half gfield_contains_required">
        <label class='gfield_label' for='input_9_1'>Email Address<span class="gfield_required">(Required)</span></label>
        <input name='input_1' id='input_9_1' type='text' value='' placeholder='Email Address*' aria-required="true" />
      </div>
      <div id="field_9_12" class="gfield gfield--type-phone gfield--width-half gfield_contains_required">
        <label class='gfield_label' for='input_9_12'>Phone<span class="gfield_required">(Required)</span></label>
        <input name='input_12' id='input_9_12' type='text' value='' placeholder='Phone number' aria-required="true" />
      </div>
      <div id="field_9_6" class="gfield gfield--type-textarea">
        <label class='gfield_label' for='input_9_6'>Address</label>
        <textarea name='input_6' id='input_9_6' placeholder='Please write your Question or Comments here...'></textarea>
      </div>
      <div id="field_9_13" class="gfield gfield--type-honeypot gform_validation_container">
        <label class='gfield_label' for='input_9_13'>Comments</label>
        <input name='input_13' id='input_9_13' type='text' value='' />
      </div>
    </div>
    <div class='gform_footer'>
      <input type='submit' id='gform_submit_button_9' value='Submit' />
      <input type='hidden' name='is_submit_9' value='1' />
      <input type='hidden' name='gform_submit' value='9' />
      <input type='hidden' name='state_9' value='abc123' />
      <input type='hidden' name='gform_target_page_number_9' value='0' />
      <input type='hidden' name='gform_source_page_number_9' value='1' />
    </div>
  </form>
</div>
`;

describe('Gravity Form 9 parser', () => {
  it('parses Gravity Form 9 fields, hidden inputs, and honeypot from WordPress HTML', () => {
    const schema = parseGravityForm(SAMPLE_GF9_HTML, '9');
    expect(schema).not.toBeNull();
    expect(schema?.formId).toBe('9');
    expect(schema?.submitLabel).toBe('Submit');
    expect(schema?.hiddenFields.state_9).toBe('abc123');
    expect(schema?.fields.map((f) => [f.inputName, f.type, f.required, f.width])).toEqual([
      ['input_4', 'text', true, 'half'],
      ['input_9', 'text', false, 'half'],
      ['input_1', 'email', true, 'half'],
      ['input_12', 'tel', true, 'half'],
      ['input_6', 'textarea', false, 'full'],
      ['input_13', 'honeypot', false, 'full'],
    ]);
  });

  it('parses confirmation and validation responses from WordPress Gravity Forms', () => {
    const confirmHtml = `
      <div id="gform_confirmation_wrapper_9" class="gform_confirmation_wrapper">
        <div id="gform_confirmation_message_9" class="gform_confirmation_message">
          Thanks for contacting us! We will get in touch with you shortly.
        </div>
      </div>
    `;
    expect(parseGravityFormSubmissionResult(confirmHtml, '9')).toEqual({
      ok: true,
      message: 'Thanks for contacting us! We will get in touch with you shortly.',
    });

    const errorHtml = `
      <div id="gform_wrapper_9" class="gform_wrapper gform_validation_error">
        <div id="gform_9_validation_container">
          <h2 class="gform_submission_error">There was a problem with your submission.</h2>
        </div>
        <form id="gform_9">
          <div id="field_9_12" class="gfield gfield_error">
            <input name="input_12" type="text" />
            <div class="gfield_validation_message">Phone format: (###) ###-####</div>
          </div>
        </form>
      </div>
    `;
    expect(parseGravityFormSubmissionResult(errorHtml, '9')).toEqual({
      ok: false,
      message: 'There was a problem with your submission.',
      fieldErrors: {
        input_12: 'Phone format: (###) ###-####',
      },
    });
  });
});

describe('POST /api/contact (Gravity Form 9 proxy)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('rejects missing required fields before contacting WordPress', async () => {
    const req = new NextRequest('http://localhost:3000/api/contact', {
      method: 'POST',
      body: JSON.stringify({ input_4: 'Asha' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const json = (await res.json()) as { fieldErrors?: Record<string, string> };
    expect(json.fieldErrors?.input_1).toBeTruthy();
    expect(json.fieldErrors?.input_12).toBeTruthy();
  });

  it('submits Gravity Form 9 payload to WordPress and returns confirmation', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(SAMPLE_GF9_HTML, { status: 200 }))
      .mockResolvedValueOnce(
        new Response(
          `<div id="gform_confirmation_wrapper_9"><div id="gform_confirmation_message_9">Thank you for contacting us!</div></div>`,
          { status: 200 },
        ),
      );

    const req = new NextRequest('http://localhost:3000/api/contact', {
      method: 'POST',
      body: JSON.stringify({
        input_4: 'Asha',
        input_9: 'Patel',
        input_1: 'asha@example.com',
        input_12: '9876543210',
        input_6: 'Inquiry about auditorium booking',
      }),
      headers: { 'Content-Type': 'application/json' },
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      ok: true,
      formId: 9,
      message: 'Thank you for contacting us!',
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const postCall = fetchMock.mock.calls[1];
    expect(postCall?.[0]).toBe('https://kalasmruti.com/contact-us/');
    const sentBody = postCall?.[1]?.body as FormData;
    expect(sentBody.get('gform_submit')).toBe('9');
    expect(sentBody.get('state_9')).toBe('abc123');
    expect(sentBody.get('input_4')).toBe('Asha');
    expect(sentBody.get('input_1')).toBe('asha@example.com');
    expect(sentBody.get('input_12')).toBe('9876543210');
    expect(sentBody.get('input_6')).toBe('Inquiry about auditorium booking');
  });
});

describe('ContactForm component', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders Gravity Form 9 fields and displays confirmation on submit', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ ok: true, formId: 9, message: 'Submitted to GF 9!' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const { container } = render(<ContactForm form={DEFAULT_CONTACT_GRAVITY_FORM} />);
    const formEl = container.querySelector('form#gform_9');
    expect(formEl).toHaveAttribute('data-gf-form-id', '9');

    fireEvent.change(screen.getByLabelText(/First Name/i), { target: { value: 'Asha' } });
    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: 'asha@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/Phone/i), { target: { value: '9876543210' } });
    fireEvent.change(screen.getByLabelText(/^Address/i), { target: { value: 'Hello Kalasmruti' } });

    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent('Submitted to GF 9!');
    });
  });
});
