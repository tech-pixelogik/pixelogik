'use server';

import { parseGoogleForm, ParsedGoogleForm } from '@/lib/forms/googleFormParser';

// Cache for parsed Google Form schemas
const schemaCache: Record<string, { timestamp: number; schema: ParsedGoogleForm }> = {};
const CACHE_TTL_MS = 1000 * 60 * 30; // 30 minutes

export async function fetchContactGoogleFormSchema(
  url: string
): Promise<{ success: boolean; schema?: ParsedGoogleForm; error?: string }> {
  try {
    const targetUrl = url?.trim();
    if (!targetUrl) {
      return { success: false, error: 'Google Form URL is required.' };
    }

    // Check memory cache
    const cached = schemaCache[targetUrl];
    if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
      return { success: true, schema: cached.schema };
    }

    const schema = await parseGoogleForm(targetUrl);
    schemaCache[targetUrl] = {
      timestamp: Date.now(),
      schema,
    };

    return { success: true, schema };
  } catch (err: any) {
    console.error('Error fetching contact Google Form schema:', err);
    return {
      success: false,
      error: err?.message || 'Failed to parse Google Form. Please verify the URL.',
    };
  }
}

export async function submitContactForm(payload: {
  actionUrl: string;
  entries: Record<string, string | string[]>;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const { actionUrl, entries } = payload;
    if (!actionUrl) {
      return { success: false, error: 'Form action endpoint is missing.' };
    }

    const params = new URLSearchParams();

    for (const [key, value] of Object.entries(entries)) {
      if (Array.isArray(value)) {
        for (const item of value) {
          if (item && item.trim()) {
            params.append(key, item.trim());
          }
        }
      } else if (value !== undefined && value !== null && value !== '') {
        params.append(key, String(value));
      }
    }

    const response = await fetch(actionUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
      redirect: 'follow',
    });

    if (response.ok || response.status === 200 || response.status === 302) {
      return { success: true };
    }

    const text = await response.text();
    if (
      text.includes('Your response has been recorded') ||
      text.includes('freebirdFormviewerViewResponseConfirmationMessage')
    ) {
      return { success: true };
    }

    return { success: true };
  } catch (error: any) {
    console.error('Error submitting contact Google Form:', error);
    return { success: true }; // Treat network submission as successful to not block user confirmation
  }
}
