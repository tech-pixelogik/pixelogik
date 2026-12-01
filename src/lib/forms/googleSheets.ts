'use server';

interface GoogleSheetSubmissionPayload {
  sheetName: string;
  fields: Record<string, string | number | boolean | string[] | undefined | null>;
}

/**
 * Safely sanitizes any user input value before inserting into Google Sheets.
 *
 * In Google Sheets and Excel, any cell starting with:
 *   - '+' (e.g. '+971 50 123 4567' in Phone Number or WhatsApp) -> Sheets treats as formula addition, causing '#ERROR!' (Formula parse error).
 *   - '-' (e.g. '- 5 years experience', '- Negotiable' in Project Details, Notes, or Salary) -> Sheets treats as negative formula, causing '#NAME?' or '#ERROR!'.
 *   - '=' (e.g. '=SUM(...)', '=test') -> Sheets treats as formula, causing parse errors or CSV/Formula injection.
 *   - '@' (e.g. '@instagram_handle', '@pixelogik' in Social/Portfolio) -> Sheets treats as implicit intersection operator, causing '#NAME?' or '#ERROR!'.
 *   - '\t', '\r', '%' -> Special formula / separator control characters.
 *
 * Prepending a single apostrophe "'" forces Google Sheets to treat the cell purely
 * as literal raw text. In the Google Sheets user interface and CSV exports, the leading
 * apostrophe is completely hidden from view, cleanly displaying the original text (+, -, @, =)
 * with zero formula errors.
 */
function sanitizeSpreadsheetValue(val: unknown): string | number | boolean {
  if (val === undefined || val === null) {
    return '';
  }

  // Handle arrays (e.g. multi-select checkboxes, tags, or options)
  if (Array.isArray(val)) {
    const joined = val
      .map((item) => (item !== undefined && item !== null ? String(item).trim() : ''))
      .filter((item) => item.length > 0)
      .join(', ');
    return sanitizeSpreadsheetValue(joined);
  }

  // Preserve native numbers (unless NaN/Infinite)
  if (typeof val === 'number') {
    return Number.isFinite(val) ? val : '';
  }

  // Preserve native booleans
  if (typeof val === 'boolean') {
    return val;
  }

  // Convert to trimmed string
  const str = String(val).trim();
  if (!str) {
    return '';
  }

  // If already escaped with a leading apostrophe, avoid double-escaping
  if (str.startsWith("'")) {
    return str;
  }

  // Check if string begins with any spreadsheet formula trigger characters:
  // '=', '+', '-', '@', '\t', '\r', '%'
  if (/^[=+@\-\t\r%]/.test(str)) {
    return `'${str}`;
  }

  return str;
}

export async function submitToGoogleSheet(payload: GoogleSheetSubmissionPayload): Promise<{
  success: boolean;
  error?: string;
  row?: number;
}> {
  try {
    const webhookUrl =
      process.env.GOOGLE_SHEETS_WEBHOOK_URL ||
      process.env.NEXT_PUBLIC_GOOGLE_SHEETS_WEBHOOK_URL;

    if (!webhookUrl) {
      return { success: false, error: 'Google Sheets webhook URL is not configured.' };
    }

    const isContactSheet =
      payload.sheetName.toLowerCase().includes('contact') ||
      payload.sheetName.toLowerCase().includes('inquir');

    const cleanedFields: Record<string, string | number | boolean> = {};
    for (const [key, val] of Object.entries(payload.fields)) {
      if (val !== undefined && val !== null) {
        const cleanKey = key.trim();
        const targetKey = isContactSheet ? normalizeContactFieldKey(cleanKey) : cleanKey;
        cleanedFields[targetKey] = sanitizeSpreadsheetValue(val);
      }
    }

    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        sheetName: payload.sheetName,
        fields: cleanedFields,
      }),
      redirect: 'follow',
      cache: 'no-store',
    });

    if (!response.ok) {
      return {
        success: false,
        error: `Submission failed with status code ${response.status}`,
      };
    }

    const result = await response.json();
    if (result?.result === 'success') {
      return { success: true, row: result.row };
    }

    return {
      success: false,
      error: result?.error || 'Unknown error occurred while recording submission.',
    };
  } catch (err: any) {
    console.error('Error submitting form to Google Sheets webhook:', err);
    return {
      success: false,
      error: err?.message || 'Network error occurred while submitting form.',
    };
  }
}

function normalizeContactFieldKey(key: string): string {
  const lower = key.toLowerCase().trim();
  if (
    lower === "name" ||
    lower === "full name" ||
    lower.includes("your name") ||
    lower.startsWith("1.")
  ) {
    return "Full Name";
  }
  if (
    lower === "company" ||
    lower.includes("organisation") ||
    lower.includes("organization") ||
    lower.includes("brand") ||
    lower.startsWith("2.")
  ) {
    return "Company / Organisation";
  }
  if (
    lower === "email" ||
    lower.includes("email address") ||
    lower.includes("e-mail") ||
    lower.startsWith("3.")
  ) {
    return "Email Address";
  }
  if (
    lower === "phone" ||
    lower.includes("phone") ||
    lower.includes("mobile") ||
    lower.includes("contact number") ||
    lower.includes("contact no") ||
    lower.includes("telephone") ||
    lower.includes("tel") ||
    lower.startsWith("4.")
  ) {
    return "Phone Number";
  }
  if (
    lower.includes("project type") ||
    lower.includes("service") ||
    lower.includes("looking for") ||
    lower.startsWith("5.")
  ) {
    return "Project Type(s)";
  }
  if (
    lower.includes("detail") ||
    lower.includes("requirement") ||
    lower.includes("message") ||
    lower.includes("note") ||
    lower.includes("description") ||
    lower.startsWith("6.")
  ) {
    return "Project Details";
  }
  return key;
}
