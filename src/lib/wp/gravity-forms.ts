import { parseFragment } from 'parse5';

import { decodeHtmlEntities } from '@/lib/html/sanitize';

import type {
  GravityFormField,
  GravityFormFieldType,
  GravityFormSchema,
  GravityFormSubmissionResult,
} from './types';

export const CONTACT_GRAVITY_FORM_ID = '9';

export const DEFAULT_CONTACT_GRAVITY_FORM: GravityFormSchema = {
  formId: CONTACT_GRAVITY_FORM_ID,
  submitLabel: 'Submit',
  hiddenFields: {
    is_submit_9: '1',
    gform_submit: '9',
    gform_unique_id: '',
    state_9: 'WyJbXSIsIjA0MGU0MTZkZjcwMzNiNTk0MTQyZTllYzUyNGNhM2UxIl0=',
    gform_target_page_number_9: '0',
    gform_source_page_number_9: '1',
    gform_field_values: '',
  },
  fields: [
    {
      fieldId: 'field_9_4',
      inputName: 'input_4',
      label: 'First Name',
      placeholder: 'First Name*',
      type: 'text',
      required: true,
      width: 'half',
    },
    {
      fieldId: 'field_9_9',
      inputName: 'input_9',
      label: 'Last Name',
      placeholder: 'Last Name*',
      type: 'text',
      required: false,
      width: 'half',
    },
    {
      fieldId: 'field_9_1',
      inputName: 'input_1',
      label: 'Email Address',
      placeholder: 'Email Address*',
      type: 'email',
      required: true,
      width: 'half',
    },
    {
      fieldId: 'field_9_12',
      inputName: 'input_12',
      label: 'Phone',
      placeholder: 'Phone number',
      type: 'tel',
      required: true,
      width: 'half',
      instruction: 'Format: (###) ###-#### or 10 digits',
    },
    {
      fieldId: 'field_9_6',
      inputName: 'input_6',
      label: 'Address',
      placeholder: 'Please write your Question or Comments here...',
      type: 'textarea',
      required: false,
      width: 'full',
    },
    {
      fieldId: 'field_9_13',
      inputName: 'input_13',
      label: 'Comments',
      placeholder: '',
      type: 'honeypot',
      required: false,
      width: 'full',
    },
  ],
};

interface AstNode {
  nodeName: string;
  tagName?: string;
  attrs?: Array<{ name: string; value: string }>;
  childNodes?: AstNode[];
  value?: string;
}

function getAttr(node: AstNode, name: string): string | undefined {
  return node.attrs?.find((attr) => attr.name.toLowerCase() === name.toLowerCase())?.value;
}

function hasClass(node: AstNode, className: string): boolean {
  const cls = getAttr(node, 'class') ?? '';
  return cls.split(/\s+/).includes(className);
}

function findFirst(node: AstNode, predicate: (candidate: AstNode) => boolean): AstNode | null {
  if (predicate(node)) return node;
  for (const child of node.childNodes ?? []) {
    const match = findFirst(child, predicate);
    if (match) return match;
  }
  return null;
}

function findAll(node: AstNode, predicate: (candidate: AstNode) => boolean): AstNode[] {
  const matches: AstNode[] = [];
  if (predicate(node)) matches.push(node);
  for (const child of node.childNodes ?? []) {
    matches.push(...findAll(child, predicate));
  }
  return matches;
}

function getTextContent(node: AstNode, skipClasses: ReadonlySet<string> = new Set()): string {
  if (node.nodeName === '#text') return node.value ?? '';
  const cls = getAttr(node, 'class') ?? '';
  if (cls.split(/\s+/).some((c) => skipClasses.has(c))) return '';
  return (node.childNodes ?? []).map((child) => getTextContent(child, skipClasses)).join('');
}

function normalizeText(raw: string): string {
  return decodeHtmlEntities(raw).replace(/\s+/g, ' ').trim();
}

function inferFieldType(
  fieldNode: AstNode,
  controlNode: AstNode,
  label: string,
  isHoneypot: boolean,
): GravityFormFieldType {
  if (isHoneypot) return 'honeypot';
  if (controlNode.tagName === 'textarea') return 'textarea';
  const inputType = (getAttr(controlNode, 'type') ?? '').toLowerCase();
  if (hasClass(fieldNode, 'gfield--type-phone') || inputType === 'tel') return 'tel';
  if (
    hasClass(fieldNode, 'gfield--type-email') ||
    inputType === 'email' ||
    label.toLowerCase().includes('email')
  ) {
    return 'email';
  }
  return 'text';
}

/**
 * Parses a rendered WordPress Gravity Forms HTML block (e.g. `#gform_wrapper_9`)
 * into a structured schema without retaining any WordPress CSS/JS.
 */
export function parseGravityForm(
  html: string,
  formId: string = CONTACT_GRAVITY_FORM_ID,
): GravityFormSchema | null {
  const fragment = parseFragment(html) as unknown as AstNode;
  const wrapper =
    findFirst(fragment, (n) => getAttr(n, 'id') === `gform_wrapper_${formId}`) ??
    findFirst(fragment, (n) => n.tagName === 'form' && getAttr(n, 'id') === `gform_${formId}`);
  if (!wrapper) return null;

  const formNode =
    wrapper.tagName === 'form'
      ? wrapper
      : findFirst(wrapper, (n) => n.tagName === 'form' && getAttr(n, 'id') === `gform_${formId}`);
  if (!formNode) return null;

  const hiddenFields: Record<string, string> = {};
  for (const input of findAll(formNode, (n) => n.tagName === 'input')) {
    if ((getAttr(input, 'type') ?? '').toLowerCase() === 'hidden') {
      const name = getAttr(input, 'name');
      if (name) {
        hiddenFields[name] = decodeHtmlEntities(getAttr(input, 'value') ?? '');
      }
    }
  }

  const submitInput = findFirst(
    formNode,
    (n) => n.tagName === 'input' && (getAttr(n, 'type') ?? '').toLowerCase() === 'submit',
  );
  const submitLabel = normalizeText(getAttr(submitInput ?? formNode, 'value') ?? '') || 'Submit';

  const fields: GravityFormField[] = [];
  const fieldNodes = findAll(
    formNode,
    (n) =>
      n.tagName === 'div' &&
      hasClass(n, 'gfield') &&
      (getAttr(n, 'id') ?? '').startsWith(`field_${formId}_`),
  );

  for (const fieldNode of fieldNodes) {
    const fieldId = getAttr(fieldNode, 'id') ?? '';
    const controlNode = findFirst(
      fieldNode,
      (n) =>
        (n.tagName === 'input' && (getAttr(n, 'type') ?? '').toLowerCase() !== 'hidden') ||
        n.tagName === 'textarea',
    );
    if (!controlNode) continue;

    const inputName = getAttr(controlNode, 'name');
    if (!inputName) continue;

    const isHoneypot =
      hasClass(fieldNode, 'gfield--type-honeypot') ||
      hasClass(fieldNode, 'gform_validation_container');

    const labelNode = findFirst(fieldNode, (n) => n.tagName === 'label');
    const label = labelNode
      ? normalizeText(getTextContent(labelNode, new Set(['gfield_required'])))
      : inputName;

    const placeholder = decodeHtmlEntities(getAttr(controlNode, 'placeholder') ?? '');
    const required =
      hasClass(fieldNode, 'gfield_contains_required') ||
      getAttr(controlNode, 'aria-required') === 'true';
    const width = hasClass(fieldNode, 'gfield--width-half') ? 'half' : 'full';
    const type = inferFieldType(fieldNode, controlNode, label, isHoneypot);

    const instructionNode = findFirst(
      fieldNode,
      (n) => n.tagName === 'div' && hasClass(n, 'instruction'),
    );
    const instruction =
      instructionNode !== null
        ? normalizeText(getTextContent(instructionNode))
        : type === 'tel'
          ? 'Format: (###) ###-#### or 10 digits'
          : undefined;

    fields.push({
      fieldId,
      inputName,
      label,
      placeholder,
      type,
      required,
      width,
      ...(instruction ? { instruction } : {}),
    });
  }

  if (fields.length === 0) return null;

  return {
    formId,
    submitLabel,
    hiddenFields,
    fields,
  };
}

/**
 * Parses the HTML response returned by WordPress after POSTing a Gravity Form.
 */
export function parseGravityFormSubmissionResult(
  html: string,
  formId: string = CONTACT_GRAVITY_FORM_ID,
): GravityFormSubmissionResult {
  const fragment = parseFragment(html) as unknown as AstNode;

  const confirmationNode =
    findFirst(fragment, (n) => getAttr(n, 'id') === `gform_confirmation_message_${formId}`) ??
    findFirst(fragment, (n) => getAttr(n, 'id') === `gform_confirmation_wrapper_${formId}`);
  if (confirmationNode) {
    const message =
      normalizeText(getTextContent(confirmationNode)) ||
      'Thank you for contacting us. We will get in touch with you shortly.';
    return { ok: true, message };
  }

  const wrapper = findFirst(fragment, (n) => getAttr(n, 'id') === `gform_wrapper_${formId}`);
  const validationContainer = findFirst(
    fragment,
    (n) =>
      getAttr(n, 'id') === `gform_${formId}_validation_container` ||
      hasClass(n, 'gform_submission_error'),
  );

  if ((wrapper && hasClass(wrapper, 'gform_validation_error')) || validationContainer) {
    const summaryNode = findFirst(fragment, (n) => hasClass(n, 'gform_submission_error'));
    const summaryMessage =
      (summaryNode ? normalizeText(getTextContent(summaryNode)) : '') ||
      'There was a problem with your submission. Please review the fields below.';

    const fieldErrors: Record<string, string> = {};
    const scope = wrapper ?? fragment;
    for (const errField of findAll(
      scope,
      (n) => hasClass(n, 'gfield') && hasClass(n, 'gfield_error'),
    )) {
      const control = findFirst(errField, (n) => n.tagName === 'input' || n.tagName === 'textarea');
      const errMsgNode = findFirst(errField, (n) => hasClass(n, 'gfield_validation_message'));
      const inputName = control ? getAttr(control, 'name') : undefined;
      const errMsg = errMsgNode ? normalizeText(getTextContent(errMsgNode)) : '';
      if (inputName && errMsg) {
        fieldErrors[inputName] = errMsg;
      }
    }

    return {
      ok: false,
      message: summaryMessage,
      ...(Object.keys(fieldErrors).length > 0 ? { fieldErrors } : {}),
    };
  }

  return {
    ok: false,
    message: 'Unable to confirm form submission with WordPress. Please try again.',
  };
}
