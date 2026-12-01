import { GoogleFormField } from './googleFormParser';

/**
 * Checks whether a form field corresponds to an email address.
 */
export function isEmailField(title: string = '', description: string = ''): boolean {
  const text = `${title} ${description}`.toLowerCase();
  return (
    text.includes('email') ||
    text.includes('e-mail') ||
    text.includes('mail address') ||
    text.includes('electronic mail')
  );
}

/**
 * Checks whether a form field corresponds to a phone number.
 */
export function isPhoneField(title: string = '', description: string = ''): boolean {
  const text = `${title} ${description}`.toLowerCase();
  // Match whole words only, so "Tell us…" or "excellent" are not read as phone fields
  return /\b(phone(number)?|telephone|tel|mobile|cell(phone)?|whatsapp|contact number|contact no|calling number|contact details)\b/.test(text);
}

/**
 * Checks whether a form field corresponds to a URL / portfolio / website / link.
 */
export function isUrlField(title: string = '', description: string = ''): boolean {
  const text = `${title} ${description}`.toLowerCase();
  return (
    text.includes('portfolio') ||
    text.includes('website') ||
    text.includes('link') ||
    text.includes('url') ||
    text.includes('cv') ||
    text.includes('resume') ||
    text.includes('github') ||
    text.includes('linkedin') ||
    text.includes('behance') ||
    text.includes('vimeo') ||
    text.includes('instagram') ||
    text.includes('profile')
  );
}

/**
 * Sanitizes phone input to ensure only valid numeric phone characters are entered
 * (digits, leading '+', spaces, hyphens, and parentheses).
 */
export function sanitizePhoneInput(raw: string): string {
  if (!raw) return '';
  // Keep only digits, +, -, (, ), and spaces
  let cleaned = raw.replace(/[^\d+()\s-]/g, '');
  // Allow '+' only at index 0
  if (cleaned.includes('+')) {
    const hasLeadingPlus = cleaned.startsWith('+');
    cleaned = (hasLeadingPlus ? '+' : '') + cleaned.replace(/\+/g, '');
  }
  return cleaned;
}

/**
 * Strict RFC 5322 compliant Email Validation with TLD verification.
 */
export function validateEmail(
  value: string | undefined | null,
  isRequired: boolean = false
): { isValid: boolean; error: string } {
  const str = (value ?? '').trim();

  if (!str) {
    if (isRequired) {
      return { isValid: false, error: 'Email address is required.' };
    }
    return { isValid: true, error: '' };
  }

  // Check for spaces
  if (/\s/.test(str)) {
    return { isValid: false, error: 'Email address cannot contain spaces.' };
  }

  // Standard comprehensive RFC 5322 email regex
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

  if (!emailRegex.test(str)) {
    return {
      isValid: false,
      error: 'Please enter a valid email address (e.g. name@example.com).',
    };
  }

  // Additional check: Domain part must have a valid TLD of at least 2 alpha characters
  const parts = str.split('@');
  if (parts.length !== 2) {
    return { isValid: false, error: 'Please enter a valid email address.' };
  }

  const [localPart, domainPart] = parts;

  // Local part cannot start or end with a dot or have consecutive dots
  if (localPart.startsWith('.') || localPart.endsWith('.') || localPart.includes('..')) {
    return { isValid: false, error: 'Please enter a valid email address.' };
  }

  // Domain part must contain at least one dot and a 2+ letter TLD
  if (!/\.[a-zA-Z]{2,}$/.test(domainPart) || domainPart.startsWith('.') || domainPart.endsWith('.') || domainPart.includes('..')) {
    return {
      isValid: false,
      error: 'Please enter a valid domain (e.g. name@example.com).',
    };
  }

  return { isValid: true, error: '' };
}

/**
 * Phone Number Validation ensuring numeric validity and standard length.
 */
export function validatePhoneNumber(
  value: string | undefined | null,
  isRequired: boolean = false
): { isValid: boolean; error: string } {
  const str = (value ?? '').trim();

  if (!str) {
    if (isRequired) {
      return { isValid: false, error: 'Phone number is required.' };
    }
    return { isValid: true, error: '' };
  }

  // Check for alphabetic characters or invalid characters
  if (/[a-zA-Z]/.test(str)) {
    return {
      isValid: false,
      error: 'Phone number must be numeric (cannot contain letters).',
    };
  }

  // Extract digits only
  const digitsOnly = str.replace(/\D/g, '');

  if (digitsOnly.length === 0) {
    return {
      isValid: false,
      error: 'Please enter a valid numeric phone number.',
    };
  }

  if (digitsOnly.length < 7) {
    return {
      isValid: false,
      error: 'Phone number must contain at least 7 digits.',
    };
  }

  if (digitsOnly.length > 15) {
    return {
      isValid: false,
      error: 'Phone number cannot exceed 15 digits.',
    };
  }

  // Verify structure: optional leading +, followed by digits, spaces, hyphens, or brackets
  const phonePattern = /^(\+?[0-9\s\-()]{7,25})$/;
  if (!phonePattern.test(str)) {
    return {
      isValid: false,
      error: 'Please enter a valid phone number format (e.g. +971 50 123 4567).',
    };
  }

  return { isValid: true, error: '' };
}

/**
 * URL / Web Link Validation.
 */
export function validateUrl(
  value: string | undefined | null,
  isRequired: boolean = false
): { isValid: boolean; error: string } {
  const str = (value ?? '').trim();

  if (!str) {
    if (isRequired) {
      return { isValid: false, error: 'Link / URL is required.' };
    }
    return { isValid: true, error: '' };
  }

  // Accept full url https://example.com or domain style example.com/path
  const urlPattern = /^(https?:\/\/)?([a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}(:\d+)?(\/.*)?$/i;

  if (!urlPattern.test(str)) {
    return {
      isValid: false,
      error: 'Please enter a valid link or URL (e.g. https://example.com).',
    };
  }

  return { isValid: true, error: '' };
}

/**
 * Validates a single Google Form field given its definition, input value, and optional "Other" custom value.
 */
export function validateFormField(
  field: GoogleFormField,
  value: any,
  customOtherValue?: string
): string {
  const title = field.title || '';
  const desc = field.description || '';

  // Checkboxes
  if (field.type === 'checkbox') {
    if (field.required && (!Array.isArray(value) || value.length === 0)) {
      return 'Please select at least one option.';
    }
    if (Array.isArray(value) && value.includes('__other__')) {
      const otherVal = (customOtherValue || '').trim();
      if (!otherVal) return 'Please specify your answer for Other.';
    }
    return '';
  }

  // Radio buttons
  if (field.type === 'radio') {
    if (field.required && (!value || value === '' || (typeof value === 'string' && value.trim() === ''))) {
      return 'Please select an option.';
    }
    if (value === '__other__') {
      const otherVal = (customOtherValue || '').trim();
      if (!otherVal) return 'Please specify your answer.';
    }
    return '';
  }

  // Dropdowns
  if (field.type === 'dropdown') {
    if (field.required && (!value || value === '' || (typeof value === 'string' && value.trim() === ''))) {
      return 'Please select an option.';
    }
    return '';
  }

  // Scale (ratings)
  if (field.type === 'scale') {
    if (field.required && (!value || value === '' || (typeof value === 'string' && value.trim() === ''))) {
      return 'Please select a rating.';
    }
    return '';
  }

  // Date / Time
  if (field.type === 'date' || field.type === 'time') {
    if (field.required && (!value || String(value).trim() === '')) {
      return `Please enter a valid ${field.type}.`;
    }
    return '';
  }

  // Text & Paragraph Inputs
  const strVal = typeof value === 'string' ? value.trim() : (value !== undefined && value !== null ? String(value).trim() : '');

  // Required Check
  if (field.required && !strVal) {
    return `${field.title} is required.`;
  }

  // If empty and not required, it is valid
  if (!strVal) return '';

  // Multi-line answers are free text, whatever their label or description mentions
  if (field.type === 'paragraph') return '';

  // Email validation
  if (isEmailField(title, desc)) {
    const res = validateEmail(strVal, field.required);
    if (!res.isValid) return res.error;
  }

  // Phone validation
  if (isPhoneField(title, desc)) {
    const res = validatePhoneNumber(strVal, field.required);
    if (!res.isValid) return res.error;
  }

  // URL / link validation (if field is not email/phone)
  if (!isEmailField(title, desc) && !isPhoneField(title, desc) && isUrlField(title, desc)) {
    const res = validateUrl(strVal, field.required);
    if (!res.isValid) return res.error;
  }

  return '';
}
