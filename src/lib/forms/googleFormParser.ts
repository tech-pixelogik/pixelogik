export interface GoogleFormField {
  id: string; // entry.123456789
  title: string;
  description?: string;
  type: 'text' | 'paragraph' | 'radio' | 'checkbox' | 'dropdown' | 'scale' | 'date' | 'time';
  options?: string[];
  scaleConfig?: {
    min: string;
    max: string;
    minLabel?: string;
    maxLabel?: string;
  };
  hasOtherOption?: boolean;
  otherOptionLabel?: string;
  required: boolean;
}

export interface GoogleFormStep {
  title: string;
  description?: string;
  fields: GoogleFormField[];
}

export interface ParsedGoogleForm {
  formTitle: string;
  formDescription?: string;
  actionUrl: string;
  steps: GoogleFormStep[];
}

export async function parseGoogleForm(url: string): Promise<ParsedGoogleForm> {
  if (!url || !url.trim()) {
    throw new Error('Google Form URL is required');
  }

  const cleanUrl = url.trim();
  const res = await fetch(cleanUrl, {
    redirect: 'follow',
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    },
    next: { revalidate: 1800 },
  });

  if (!res.ok && res.status !== 302 && res.status !== 200) {
    throw new Error(`Failed to load Google Form. Status: ${res.status}`);
  }

  const finalUrl = res.url || cleanUrl;
  const html = await res.text();

  const match = html.match(/FB_PUBLIC_LOAD_DATA_\s*=\s*(\[[\s\S]+?\]);\s*<\/script>/);
  if (!match) {
    throw new Error('Could not parse Google Form data structure.');
  }

  let data: any;
  try {
    data = JSON.parse(match[1]);
  } catch (e: any) {
    throw new Error('Invalid JSON data inside Google Form: ' + e?.message);
  }

  const formTitle = data[1]?.[8] || data[1]?.[0] || 'Application Form';
  const formDescription = data[1]?.[0] || '';

  // Extract or build the formResponse endpoint
  let actionUrl = finalUrl.replace(/\/viewform.*$/, '/formResponse');
  if (!actionUrl.includes('/formResponse')) {
    actionUrl = actionUrl.replace(/\/?$/, '/formResponse');
  }

  const rawItems: any[] = data[1]?.[1] || [];
  const steps: GoogleFormStep[] = [];
  let currentStep: GoogleFormStep = {
    title: 'Personal Information',
    description: '',
    fields: [],
  };

  for (const item of rawItems) {
    const itemType = item[3];
    const itemTitle = item[1] || '';
    const itemDesc = item[2] || '';

    // Type 8: Section Header / Page Break
    if (itemType === 8) {
      if (currentStep.fields.length > 0) {
        steps.push(currentStep);
      }
      currentStep = {
        title: itemTitle || `Step ${steps.length + 1}`,
        description: itemDesc,
        fields: [],
      };
      continue;
    }

    const entryConfig = item[4]?.[0];
    if (!entryConfig) continue;

    const entryId = entryConfig[0];
    if (!entryId) continue;

    const isRequired = entryConfig[2] === 1;
    let fieldType: GoogleFormField['type'] = 'text';
    let options: string[] = [];
    let scaleConfig: GoogleFormField['scaleConfig'] = undefined;
    let hasOtherOption = false;
    let otherOptionLabel = "Other";

    if (itemType === 0) {
      fieldType = 'text';
    } else if (itemType === 1) {
      fieldType = 'paragraph';
    } else if (itemType === 2) {
      fieldType = 'radio';
      options = (entryConfig[1] || [])
        .map((opt: any) => {
          if (opt[4] === 1) {
            hasOtherOption = true;
            return null;
          }
          return opt[0];
        })
        .filter(Boolean);
      
      if (itemTitle.toLowerCase().includes("whatsapp")) {
        otherOptionLabel = "Different WhatsApp Number";
      }
    } else if (itemType === 3) {
      fieldType = 'dropdown';
      options = (entryConfig[1] || []).map((opt: any) => opt[0]).filter(Boolean);
    } else if (itemType === 4) {
      fieldType = 'checkbox';
      options = (entryConfig[1] || [])
        .map((opt: any) => {
          if (opt[4] === 1) {
            hasOtherOption = true;
            return null;
          }
          return opt[0];
        })
        .filter(Boolean);
    } else if (itemType === 5) {
      fieldType = 'scale';
      options = (entryConfig[1] || []).map((opt: any) => opt[0]).filter(Boolean);
      scaleConfig = {
        min: options[0] || '1',
        max: options[options.length - 1] || '10',
        minLabel: entryConfig[3]?.[0] || 'Low',
        maxLabel: entryConfig[3]?.[1] || 'High',
      };
    } else if (itemType === 9) {
      fieldType = 'date';
    } else if (itemType === 10) {
      fieldType = 'time';
    }

    currentStep.fields.push({
      id: 'entry.' + entryId,
      title: itemTitle,
      description: itemDesc,
      type: fieldType,
      options,
      scaleConfig,
      hasOtherOption,
      otherOptionLabel,
      required: isRequired,
    });
  }

  if (currentStep.fields.length > 0) {
    steps.push(currentStep);
  }

  // If no sections were defined, default to 1 step
  if (steps.length === 0 && currentStep.fields.length > 0) {
    steps.push(currentStep);
  }

  return {
    formTitle,
    formDescription,
    actionUrl,
    steps,
  };
}
