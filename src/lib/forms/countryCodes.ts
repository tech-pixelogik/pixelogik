export interface CountryCode {
  code: string;
  name: string;
  dialCode: string;
  flag: string;
  format?: string;
  keywords?: string[];
}

export const DEFAULT_COUNTRY: CountryCode = {
  code: 'AE',
  name: 'United Arab Emirates',
  dialCode: '+971',
  flag: '🇦🇪',
  format: '50 123 4567',
  keywords: ['uae', 'dubai', 'abu dhabi', 'sharjah', 'emirates'],
};

// Curated list sorted with GCC/regional priorities and major international hubs first, then full global coverage
export const COUNTRIES: CountryCode[] = [
  // Middle East & GCC Priority
  DEFAULT_COUNTRY,
  { code: 'SA', name: 'Saudi Arabia', dialCode: '+966', flag: '🇸🇦', format: '50 123 4567', keywords: ['ksa', 'riyadh', 'jeddah'] },
  { code: 'QA', name: 'Qatar', dialCode: '+974', flag: '🇶🇦', format: '3312 3456', keywords: ['doha'] },
  { code: 'KW', name: 'Kuwait', dialCode: '+965', flag: '🇰🇼', format: '5123 4567' },
  { code: 'OM', name: 'Oman', dialCode: '+968', flag: '🇴🇲', format: '9123 4567', keywords: ['muscat'] },
  { code: 'BH', name: 'Bahrain', dialCode: '+973', flag: '🇧🇭', format: '3600 1234', keywords: ['manama'] },
  
  // Major International Hubs
  { code: 'GB', name: 'United Kingdom', dialCode: '+44', flag: '🇬🇧', format: '7911 123456', keywords: ['uk', 'britain', 'england', 'london', 'great britain'] },
  { code: 'US', name: 'United States', dialCode: '+1', flag: '🇺🇸', format: '555 123 4567', keywords: ['usa', 'america'] },
  { code: 'IN', name: 'India', dialCode: '+91', flag: '🇮🇳', format: '98765 43210', keywords: ['bharat', 'delhi', 'mumbai'] },
  { code: 'CA', name: 'Canada', dialCode: '+1', flag: '🇨🇦', format: '555 123 4567', keywords: ['toronto', 'vancouver'] },
  { code: 'AU', name: 'Australia', dialCode: '+61', flag: '🇦🇺', format: '412 345 678', keywords: ['sydney', 'melbourne'] },
  { code: 'DE', name: 'Germany', dialCode: '+49', flag: '🇩🇪', format: '151 12345678', keywords: ['deutschland', 'berlin'] },
  { code: 'FR', name: 'France', dialCode: '+33', flag: '🇫🇷', format: '6 12 34 56 78', keywords: ['paris'] },
  { code: 'SG', name: 'Singapore', dialCode: '+65', flag: '🇸🇬', format: '8123 4567' },

  // Rest of World Alphabetical
  { code: 'AF', name: 'Afghanistan', dialCode: '+93', flag: '🇦🇫' },
  { code: 'AL', name: 'Albania', dialCode: '+355', flag: '🇦🇱' },
  { code: 'DZ', name: 'Algeria', dialCode: '+213', flag: '🇩🇿' },
  { code: 'AD', name: 'Andorra', dialCode: '+376', flag: '🇦🇩' },
  { code: 'AO', name: 'Angola', dialCode: '+244', flag: '🇦🇴' },
  { code: 'AR', name: 'Argentina', dialCode: '+54', flag: '🇦🇷', format: '9 11 1234 5678' },
  { code: 'AM', name: 'Armenia', dialCode: '+374', flag: '🇦🇲' },
  { code: 'AT', name: 'Austria', dialCode: '+43', flag: '🇦🇹', format: '664 123456' },
  { code: 'AZ', name: 'Azerbaijan', dialCode: '+994', flag: '🇦🇿' },
  { code: 'BS', name: 'Bahamas', dialCode: '+1242', flag: '🇧🇸' },
  { code: 'BD', name: 'Bangladesh', dialCode: '+880', flag: '🇧🇩', format: '1712 345678', keywords: ['dhaka'] },
  { code: 'BY', name: 'Belarus', dialCode: '+375', flag: '🇧🇾' },
  { code: 'BE', name: 'Belgium', dialCode: '+32', flag: '🇧🇪', format: '470 12 34 56', keywords: ['brussels'] },
  { code: 'BZ', name: 'Belize', dialCode: '+501', flag: '🇧🇿' },
  { code: 'BJ', name: 'Benin', dialCode: '+229', flag: '🇧🇯' },
  { code: 'BT', name: 'Bhutan', dialCode: '+975', flag: '🇧🇹' },
  { code: 'BO', name: 'Bolivia', dialCode: '+591', flag: '🇧🇴' },
  { code: 'BA', name: 'Bosnia and Herzegovina', dialCode: '+387', flag: '🇧🇦' },
  { code: 'BW', name: 'Botswana', dialCode: '+267', flag: '🇧🇼' },
  { code: 'BR', name: 'Brazil', dialCode: '+55', flag: '🇧🇷', format: '11 91234 5678', keywords: ['brasil', 'sao paulo'] },
  { code: 'BN', name: 'Brunei', dialCode: '+673', flag: '🇧🇳' },
  { code: 'BG', name: 'Bulgaria', dialCode: '+359', flag: '🇧🇬' },
  { code: 'BF', name: 'Burkina Faso', dialCode: '+226', flag: '🇧🇫' },
  { code: 'BI', name: 'Burundi', dialCode: '+257', flag: '🇧🇮' },
  { code: 'KH', name: 'Cambodia', dialCode: '+855', flag: '🇰🇭' },
  { code: 'CM', name: 'Cameroon', dialCode: '+237', flag: '🇨🇲' },
  { code: 'CL', name: 'Chile', dialCode: '+56', flag: '🇨🇱' },
  { code: 'CN', name: 'China', dialCode: '+86', flag: '🇨🇳', format: '138 1234 5678', keywords: ['beijing', 'shanghai'] },
  { code: 'CO', name: 'Colombia', dialCode: '+57', flag: '🇨🇴' },
  { code: 'CR', name: 'Costa Rica', dialCode: '+506', flag: '🇨🇷' },
  { code: 'HR', name: 'Croatia', dialCode: '+385', flag: '🇭🇷' },
  { code: 'CY', name: 'Cyprus', dialCode: '+357', flag: '🇨🇾' },
  { code: 'CZ', name: 'Czech Republic', dialCode: '+420', flag: '🇨🇿', keywords: ['czechia', 'prague'] },
  { code: 'DK', name: 'Denmark', dialCode: '+45', flag: '🇩🇰', format: '12 34 56 78', keywords: ['copenhagen'] },
  { code: 'DO', name: 'Dominican Republic', dialCode: '+1809', flag: '🇩🇴' },
  { code: 'EC', name: 'Ecuador', dialCode: '+593', flag: '🇪🇨' },
  { code: 'EG', name: 'Egypt', dialCode: '+20', flag: '🇪🇬', format: '10 1234 5678', keywords: ['cairo', 'masr'] },
  { code: 'EE', name: 'Estonia', dialCode: '+372', flag: '🇪🇪' },
  { code: 'ET', name: 'Ethiopia', dialCode: '+251', flag: '🇪🇹' },
  { code: 'FI', name: 'Finland', dialCode: '+358', flag: '🇫🇮', format: '40 1234567', keywords: ['helsinki'] },
  { code: 'GE', name: 'Georgia', dialCode: '+995', flag: '🇬🇪' },
  { code: 'GH', name: 'Ghana', dialCode: '+233', flag: '🇬🇭' },
  { code: 'GR', name: 'Greece', dialCode: '+30', flag: '🇬🇷', keywords: ['athens'] },
  { code: 'HK', name: 'Hong Kong', dialCode: '+852', flag: '🇭🇰', format: '5123 4567' },
  { code: 'HU', name: 'Hungary', dialCode: '+36', flag: '🇭🇺', keywords: ['budapest'] },
  { code: 'IS', name: 'Iceland', dialCode: '+354', flag: '🇮🇸' },
  { code: 'ID', name: 'Indonesia', dialCode: '+62', flag: '🇮🇩', format: '812 3456 7890', keywords: ['jakarta', 'bali'] },
  { code: 'IQ', name: 'Iraq', dialCode: '+964', flag: '🇮🇶', keywords: ['baghdad'] },
  { code: 'IE', name: 'Ireland', dialCode: '+353', flag: '🇮🇪', format: '85 123 4567', keywords: ['dublin'] },
  { code: 'IT', name: 'Italy', dialCode: '+39', flag: '🇮🇹', format: '312 345 6789', keywords: ['rome', 'milano'] },
  { code: 'JM', name: 'Jamaica', dialCode: '+1876', flag: '🇯🇲' },
  { code: 'JP', name: 'Japan', dialCode: '+81', flag: '🇯🇵', format: '90 1234 5678', keywords: ['tokyo', 'osaka'] },
  { code: 'JO', name: 'Jordan', dialCode: '+962', flag: '🇯🇴', format: '7 9123 4567', keywords: ['amman'] },
  { code: 'KZ', name: 'Kazakhstan', dialCode: '+7', flag: '🇰🇿' },
  { code: 'KE', name: 'Kenya', dialCode: '+254', flag: '🇰🇪', format: '712 345678', keywords: ['nairobi'] },
  { code: 'KR', name: 'South Korea', dialCode: '+82', flag: '🇰🇷', format: '10 1234 5678', keywords: ['korea', 'seoul'] },
  { code: 'LB', name: 'Lebanon', dialCode: '+961', flag: '🇱🇧', format: '70 123 456', keywords: ['beirut'] },
  { code: 'LY', name: 'Libya', dialCode: '+218', flag: '🇱🇾', keywords: ['tripoli'] },
  { code: 'LU', name: 'Luxembourg', dialCode: '+352', flag: '🇱🇺' },
  { code: 'MO', name: 'Macau', dialCode: '+853', flag: '🇲🇴' },
  { code: 'MY', name: 'Malaysia', dialCode: '+60', flag: '🇲🇾', format: '12 345 6789', keywords: ['kuala lumpur'] },
  { code: 'MV', name: 'Maldives', dialCode: '+960', flag: '🇲🇻', keywords: ['male'] },
  { code: 'MT', name: 'Malta', dialCode: '+356', flag: '🇲🇹' },
  { code: 'MU', name: 'Mauritius', dialCode: '+230', flag: '🇲🇺' },
  { code: 'MX', name: 'Mexico', dialCode: '+52', flag: '🇲🇽', format: '55 1234 5678' },
  { code: 'MC', name: 'Monaco', dialCode: '+377', flag: '🇲🇨' },
  { code: 'MA', name: 'Morocco', dialCode: '+212', flag: '🇲🇦', format: '612 345678', keywords: ['casablanca', 'rabat'] },
  { code: 'NP', name: 'Nepal', dialCode: '+977', flag: '🇳🇵', keywords: ['kathmandu'] },
  { code: 'NL', name: 'Netherlands', dialCode: '+31', flag: '🇳🇱', format: '6 12345678', keywords: ['holland', 'amsterdam'] },
  { code: 'NZ', name: 'New Zealand', dialCode: '+64', flag: '🇳🇿', format: '21 123 4567', keywords: ['auckland'] },
  { code: 'NG', name: 'Nigeria', dialCode: '+234', flag: '🇳🇬', format: '802 123 4567', keywords: ['lagos', 'abuja'] },
  { code: 'NO', name: 'Norway', dialCode: '+47', flag: '🇳🇴', format: '412 34 567', keywords: ['oslo'] },
  { code: 'PK', name: 'Pakistan', dialCode: '+92', flag: '🇵🇰', format: '301 2345678', keywords: ['islamabad', 'karachi', 'lahore'] },
  { code: 'PS', name: 'Palestine', dialCode: '+970', flag: '🇵🇸' },
  { code: 'PA', name: 'Panama', dialCode: '+507', flag: '🇵🇦' },
  { code: 'PY', name: 'Paraguay', dialCode: '+595', flag: '🇵🇾' },
  { code: 'PE', name: 'Peru', dialCode: '+51', flag: '🇵🇪', keywords: ['lima'] },
  { code: 'PH', name: 'Philippines', dialCode: '+63', flag: '🇵🇭', format: '917 123 4567', keywords: ['manila'] },
  { code: 'PL', name: 'Poland', dialCode: '+48', flag: '🇵🇱', format: '512 345 678', keywords: ['warsaw', 'polska'] },
  { code: 'PT', name: 'Portugal', dialCode: '+351', flag: '🇵🇹', format: '912 345 678', keywords: ['lisbon'] },
  { code: 'RO', name: 'Romania', dialCode: '+40', flag: '🇷🇴', keywords: ['bucharest'] },
  { code: 'RU', name: 'Russia', dialCode: '+7', flag: '🇷🇺', format: '912 345 6789', keywords: ['moscow', 'russian federation'] },
  { code: 'RW', name: 'Rwanda', dialCode: '+250', flag: '🇷🇼', keywords: ['kigali'] },
  { code: 'SN', name: 'Senegal', dialCode: '+221', flag: '🇸🇳', keywords: ['dakar'] },
  { code: 'RS', name: 'Serbia', dialCode: '+381', flag: '🇷🇸', keywords: ['belgrade'] },
  { code: 'SK', name: 'Slovakia', dialCode: '+421', flag: '🇸🇰', keywords: ['bratislava'] },
  { code: 'SI', name: 'Slovenia', dialCode: '+386', flag: '🇸🇮' },
  { code: 'ZA', name: 'South Africa', dialCode: '+27', flag: '🇿🇦', format: '71 123 4567', keywords: ['johannesburg', 'cape town'] },
  { code: 'ES', name: 'Spain', dialCode: '+34', flag: '🇪🇸', format: '612 34 56 78', keywords: ['espana', 'madrid', 'barcelona'] },
  { code: 'LK', name: 'Sri Lanka', dialCode: '+94', flag: '🇱🇰', format: '71 234 5678', keywords: ['colombo'] },
  { code: 'SD', name: 'Sudan', dialCode: '+249', flag: '🇸🇩', keywords: ['khartoum'] },
  { code: 'SE', name: 'Sweden', dialCode: '+46', flag: '🇸🇪', format: '70 123 45 67', keywords: ['stockholm', 'sverige'] },
  { code: 'CH', name: 'Switzerland', dialCode: '+41', flag: '🇨🇭', format: '78 123 45 67', keywords: ['zurich', 'geneva', 'swiss'] },
  { code: 'SY', name: 'Syria', dialCode: '+963', flag: '🇸🇾', keywords: ['damascus'] },
  { code: 'TW', name: 'Taiwan', dialCode: '+886', flag: '🇹🇼', format: '912 345 678', keywords: ['taipei'] },
  { code: 'TZ', name: 'Tanzania', dialCode: '+255', flag: '🇹🇿' },
  { code: 'TH', name: 'Thailand', dialCode: '+66', flag: '🇹🇭', format: '81 234 5678', keywords: ['bangkok'] },
  { code: 'TN', name: 'Tunisia', dialCode: '+216', flag: '🇹🇳', keywords: ['tunis'] },
  { code: 'TR', name: 'Turkey', dialCode: '+90', flag: '🇹🇷', format: '501 234 5678', keywords: ['turkiye', 'istanbul', 'ankara'] },
  { code: 'UG', name: 'Uganda', dialCode: '+256', flag: '🇺🇬', keywords: ['kampala'] },
  { code: 'UA', name: 'Ukraine', dialCode: '+380', flag: '🇺🇦', format: '50 123 4567', keywords: ['kyiv'] },
  { code: 'UY', name: 'Uruguay', dialCode: '+598', flag: '🇺🇾' },
  { code: 'UZ', name: 'Uzbekistan', dialCode: '+998', flag: '🇺🇿', keywords: ['tashkent'] },
  { code: 'VE', name: 'Venezuela', dialCode: '+58', flag: '🇻🇪', keywords: ['caracas'] },
  { code: 'VN', name: 'Vietnam', dialCode: '+84', flag: '🇻🇳', format: '91 234 5678', keywords: ['hanoi', 'ho chi minh'] },
  { code: 'YE', name: 'Yemen', dialCode: '+967', flag: '🇾🇪', keywords: ['sanaa'] },
  { code: 'ZM', name: 'Zambia', dialCode: '+260', flag: '🇿🇲' },
  { code: 'ZW', name: 'Zimbabwe', dialCode: '+263', flag: '🇿🇼' },
];

/**
 * Parses an incoming phone number string.
 * If the string starts with '+', it matches against the most specific dial code.
 * Otherwise, it uses the provided default country (or UAE by default).
 */
export function parsePhoneNumber(
  fullNumber: string = '',
  defaultCountry: CountryCode = DEFAULT_COUNTRY
): { country: CountryCode; nationalNumber: string } {
  const trimmed = (fullNumber || '').trim();
  if (!trimmed) {
    return { country: defaultCountry, nationalNumber: '' };
  }

  if (trimmed.startsWith('+')) {
    // Sort countries by dial code length descending (e.g. +1876 before +1)
    const sorted = [...COUNTRIES].sort((a, b) => b.dialCode.length - a.dialCode.length);
    const matched = sorted.find((c) => trimmed.startsWith(c.dialCode));
    if (matched) {
      const rest = trimmed.slice(matched.dialCode.length).trim();
      return { country: matched, nationalNumber: rest };
    }
  }

  return { country: defaultCountry, nationalNumber: trimmed };
}

/**
 * Formats a dial code and national number into a single composite string for DB/sheets.
 * Returns empty string if the national number contains no digits.
 */
export function formatCombinedPhoneNumber(country: CountryCode, nationalNumber: string): string {
  const digits = nationalNumber.replace(/\D/g, '');
  if (!digits) return '';
  const cleanedNational = nationalNumber.trim();
  return `${country.dialCode} ${cleanedNational}`;
}

/**
 * Searches the country list by query (matching name, dial code, ISO code, or keywords).
 */
export function searchCountries(query: string, list: CountryCode[] = COUNTRIES): CountryCode[] {
  const q = query.trim().toLowerCase().replace(/^\+/, '');
  if (!q) return list;

  return list.filter((country) => {
    const dialDigits = country.dialCode.replace(/\D/g, '');
    const code = country.code.toLowerCase();
    const name = country.name.toLowerCase();
    if (name.includes(q)) return true;
    if (code.includes(q)) return true;
    if (dialDigits.startsWith(q)) return true;
    if (country.dialCode.toLowerCase().includes(q)) return true;
    if (country.keywords && country.keywords.some((k) => k.toLowerCase().includes(q))) return true;
    return false;
  });
}
