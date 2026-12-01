import type { ParsedGoogleForm } from '@/lib/forms/googleFormParser';

export interface CustomFormField {
  id: string;
  label: string;
  description?: string;
  type: 'text' | 'paragraph' | 'email' | 'tel' | 'url' | 'date' | 'radio' | 'checkbox' | 'dropdown';
  required: boolean;
  options?: string[];
  placeholder?: string;
  hasOther?: boolean;
  otherLabel?: string;
  sheetColumn: string;
}

export interface CustomFormSection {
  title: string;
  description?: string;
  fields: CustomFormField[];
}

export interface CustomFormSchema {
  id: string;
  sheetName: string;
  badge?: string;
  formTitle: string;
  subtitle?: string;
  importantNotes?: string[];
  sections: CustomFormSection[];
  confirmation: {
    title: string;
    message: string;
    contactEmail?: string;
  };
}

export const PHOTOGRAPHER_VIDEOGRAPHER_FORM: CustomFormSchema = {
  id: 'photographer-videographer',
  sheetName: 'Photographer & Videographer',
  badge: 'HIRING APPLICATION FORM',
  formTitle: 'Photographer & Videographer Recruitment',
  subtitle: 'Pixelogik Media & Advertising',
  importantNotes: [
    'Job Location: Abu Dhabi, UAE.',
    'Employment Type: Full-time.',
    'Applicants with strong portfolios and relevant professional experience in photography, videography, cinematography, or media production will be prioritised.',
    'Hands-on experience in corporate productions, commercial shoots, events, and exhibition coverage will be an advantage.',
    'Shortlisted candidates may be contacted for a portfolio review and interview.',
    'Salary will be determined based on skills, experience, portfolio quality, and overall suitability for the role.',
    'Preference will be given to candidates currently available in the UAE.',
    'Good English communication skills are preferred. Arabic language proficiency will be an added advantage.',
    'Experience with professional camera equipment, lighting, audio, and on-location production is an advantage.',
    'Candidates must share an accessible link to their updated CV and portfolio. Please ensure the sharing permission is set to Anyone with the link can view.',
    'Review Our Work Before Applying: We encourage you to explore our previous projects to understand the quality, creative approach, and type of productions we work on.'
  ],
  sections: [
    {
      title: 'Personal Information',
      description: 'Please provide your personal contact and location details.',
      fields: [
        {
          id: 'fullName',
          label: '1. Full Name',
          sheetColumn: 'Full Name',
          type: 'text',
          placeholder: 'Your full name as per passport',
          required: true
        },
        {
          id: 'dob',
          label: '2. Date of Birth',
          sheetColumn: 'Date of Birth',
          type: 'date',
          required: true
        },
        {
          id: 'email',
          label: '3. Email Address',
          sheetColumn: 'Email Address',
          type: 'email',
          placeholder: 'name@example.com',
          required: true
        },
        {
          id: 'phone',
          label: '4. Phone Number (including country code)',
          sheetColumn: 'Phone Number',
          type: 'tel',
          placeholder: '+971 50 123 4567',
          required: true
        },
        {
          id: 'whatsapp',
          label: '5. WhatsApp Number',
          sheetColumn: 'WhatsApp Number',
          type: 'radio',
          required: false,
          options: ['Same as Phone Number'],
          hasOther: true,
          otherLabel: 'Other: (Specify number)'
        },
        {
          id: 'nationality',
          label: '6. Nationality',
          description: 'Which passport do you hold?',
          sheetColumn: 'Nationality',
          type: 'text',
          placeholder: 'e.g. Emirati, Lebanese, Indian, British, etc.',
          required: true
        },
        {
          id: 'currentLocation',
          label: '7. Current Location (City, Country)',
          sheetColumn: 'Current Location',
          type: 'text',
          placeholder: 'e.g. Abu Dhabi, UAE',
          required: true
        },
        {
          id: 'willingToRelocate',
          label: '8. Are you willing to relocate if required?',
          description: 'This position is based in Abu Dhabi, UAE. Please select the option that best describes your current situation.',
          sheetColumn: 'Willing to Relocate',
          type: 'radio',
          required: true,
          options: [
            'Yes, I am already based at the job location.',
            'Yes, I am willing to relocate.'
          ]
        },
        {
          id: 'referralSource',
          label: '9. How did you hear about this opening?',
          sheetColumn: 'How Did You Hear',
          type: 'radio',
          required: true,
          options: [
            'Instagram',
            'LinkedIn',
            'Indeed',
            'Referral (from Pixelogik)',
            'Other Sources'
          ]
        },
        {
          id: 'primaryRole',
          label: '10. Which role(s) are you primarily applying for?',
          sheetColumn: 'Role(s) Applying For',
          type: 'radio',
          required: true,
          options: [
            'Photographer',
            'Videographer',
            'Both'
          ]
        }
      ]
    },
    {
      title: 'Work Eligibility & Experience',
      description: 'Tell us about your professional background and timeline.',
      fields: [
        {
          id: 'experienceYears',
          label: '11. How many years of professional experience do you have in your chosen field(s)?',
          sheetColumn: 'Years of Experience',
          type: 'radio',
          required: true,
          options: [
            'Less than 1 year',
            '1 - 2 years',
            '2 - 5 years',
            '5+ years'
          ]
        },
        {
          id: 'uaeExperience',
          label: '12. Have you worked or are you currently working in the UAE?',
          sheetColumn: 'Worked in UAE',
          type: 'radio',
          required: true,
          options: [
            'Yes',
            'No'
          ]
        },
        {
          id: 'availability',
          label: '13. Availability to Join if Selected',
          sheetColumn: 'Availability to Join',
          type: 'radio',
          required: true,
          options: [
            'Immediately',
            'Within 1 Week',
            'Within 2 Weeks',
            'Within 1 Month',
            'More than 1 Month'
          ]
        }
      ]
    },
    {
      title: 'Portfolio & Additional Details',
      description: 'Share your creative work, portfolios, and expectations.',
      fields: [
        {
          id: 'cvLink',
          label: '14. Link to your CV/Resume',
          description: 'Required (Google Drive / Behance / Vimeo / Website / Dropbox, etc.)',
          sheetColumn: 'CV / Resume Link',
          type: 'url',
          placeholder: 'https://...',
          required: true
        },
        {
          id: 'portfolioLink',
          label: '15. Please share your portfolio link',
          description: 'Required (Google Drive / Behance / Vimeo / Website / Dropbox, etc.)',
          sheetColumn: 'Portfolio Link',
          type: 'url',
          placeholder: 'https://...',
          required: true
        },
        {
          id: 'socialProfiles',
          label: '16. Social Media / Professional Profiles',
          description: 'Instagram / Behance / Vimeo / LinkedIn / YouTube Profile Links',
          sheetColumn: 'Social Media Profiles',
          type: 'text',
          placeholder: 'e.g. @yourhandle, behance.net/..., linkedin.com/in/...',
          required: false
        },
        {
          id: 'flexibleHours',
          label: '17. Are you comfortable working flexible hours, including evenings or weekends, based on project needs?',
          sheetColumn: 'Flexible Hours',
          type: 'radio',
          required: true,
          options: [
            'Yes, completely flexible',
            'Yes, but with advance notice',
            'No, I require strict business hours'
          ]
        },
        {
          id: 'expectedSalary',
          label: '18. What is your expected monthly salary (in AED)?',
          description: '(Judge yourself based on your experience, skillset and confidence)',
          sheetColumn: 'Expected Monthly Salary (AED)',
          type: 'text',
          placeholder: 'e.g. 12,000 AED',
          required: true
        },
        {
          id: 'goodFit',
          label: '19. Why do you think you are a good fit for Pixelogik?',
          sheetColumn: 'Why Good Fit',
          type: 'paragraph',
          placeholder: 'Share your background, passions, and how your style matches Pixelogik...',
          required: false
        },
        {
          id: 'recruiterMessage',
          label: '20. Do you want to say or ask something to the recruiters?',
          sheetColumn: 'Message to Recruiters',
          type: 'paragraph',
          placeholder: 'Any questions or notes for our recruitment crew...',
          required: false
        }
      ]
    }
  ],
  confirmation: {
    title: 'Thank you for applying to Pixelogik.',
    message: 'Our recruitment team will review your application and portfolio. Shortlisted candidates will be contacted for the next steps.\n\nFor any communication or queries, feel free to reach out to us at careers@pixelogik.ae or connect with us through our social media handles.',
    contactEmail: 'careers@pixelogik.ae'
  }
};

export const VIDEO_EDITOR_MOTION_FORM: CustomFormSchema = {
  id: 'video-editor-motion',
  sheetName: 'Video Editor & Motion Graphics',
  badge: 'HIRING APPLICATION FORM',
  formTitle: 'Video Editor & Motion Graphics Artist',
  subtitle: 'Pixelogik Media & Advertising',
  importantNotes: [
    'Job Location: Abu Dhabi, UAE',
    'Employment Type: Full-time',
    'Applicants with strong editing portfolios and experience in event coverage, commercial productions, corporate films, and social media content will be prioritized.',
    'Knowledge of colour grading, sound design, motion graphics, and visual storytelling will be an added advantage.',
    'Shortlisted candidates may be contacted for a portfolio review and interview.',
    'Salary will be decided based on skill, experience, portfolio quality, and overall performance during the selection process.',
    'Preference will be given to candidates who are currently available in the UAE.',
    'Good English communication is preferred. Arabic language proficiency is considered a big plus.',
    'Before filling out the form, please upload your resume and portfolio/showreel to Google Drive or any cloud platform and share the accessible link. Ensure the permission is set to "Anyone with the link can view."',
    'Review Our Work Before Applying: We encourage you to explore our previous projects to understand the quality, creative approach, and type of productions we work on.'
  ],
  sections: [
    {
      title: 'Personal Information',
      description: 'Please provide your personal contact and location details.',
      fields: [
        {
          id: 'fullName',
          label: '1. Full Name',
          sheetColumn: 'Full Name',
          type: 'text',
          placeholder: 'Your full name as per passport',
          required: true
        },
        {
          id: 'dob',
          label: '2. Date of Birth',
          sheetColumn: 'Date of Birth',
          type: 'date',
          required: true
        },
        {
          id: 'email',
          label: '3. Email Address',
          sheetColumn: 'Email Address',
          type: 'email',
          placeholder: 'name@example.com',
          required: true
        },
        {
          id: 'phone',
          label: '4. Phone Number (including country code)',
          sheetColumn: 'Phone Number',
          type: 'tel',
          placeholder: '+971 50 123 4567',
          required: true
        },
        {
          id: 'whatsapp',
          label: '5. WhatsApp Number',
          sheetColumn: 'WhatsApp Number',
          type: 'radio',
          required: false,
          options: ['Same as Phone Number'],
          hasOther: true,
          otherLabel: 'Other: (Specify number)'
        },
        {
          id: 'nationality',
          label: '6. Nationality',
          description: 'Which passport do you hold?',
          sheetColumn: 'Nationality',
          type: 'text',
          placeholder: 'e.g. Emirati, Lebanese, Indian, British, etc.',
          required: true
        },
        {
          id: 'currentLocation',
          label: '7. Current Location (City, Country)',
          sheetColumn: 'Current Location',
          type: 'text',
          placeholder: 'e.g. Abu Dhabi, UAE',
          required: true
        },
        {
          id: 'willingToRelocate',
          label: '8. Are you willing to relocate if required?',
          description: 'This position is based in Abu Dhabi, UAE. Please select the option that best describes your current situation.',
          sheetColumn: 'Willing to Relocate',
          type: 'radio',
          required: true,
          options: [
            'Yes, I am already based at the job location.',
            'Yes, I am willing to relocate.'
          ]
        },
        {
          id: 'referralSource',
          label: '9. How did you hear about this opening?',
          sheetColumn: 'How Did You Hear',
          type: 'radio',
          required: true,
          options: [
            'Instagram',
            'LinkedIn',
            'Indeed',
            'Referral (from Pixelogik)',
            'Other Sources'
          ]
        },
        {
          id: 'primaryRole',
          label: '10. Which role(s) are you primarily applying for?',
          sheetColumn: 'Role(s) Applying For',
          type: 'radio',
          required: true,
          options: [
            'Video Editor',
            'Motion Graphics Artist',
            'Both'
          ]
        }
      ]
    },
    {
      title: 'Work Eligibility & Experience',
      description: 'Tell us about your professional background and editing experience.',
      fields: [
        {
          id: 'experienceYears',
          label: '11. How many years of professional experience do you have in your chosen field(s)?',
          sheetColumn: 'Years of Experience',
          type: 'radio',
          required: true,
          options: [
            'Less than 1 year',
            '1 - 2 years',
            '2 - 5 years',
            '5+ years'
          ]
        },
        {
          id: 'uaeExperience',
          label: '12. Have you worked or are you currently working in the UAE?',
          sheetColumn: 'Worked in UAE',
          type: 'radio',
          required: true,
          options: [
            'Yes',
            'No'
          ]
        },
        {
          id: 'availability',
          label: '13. Availability to Join if Selected',
          sheetColumn: 'Availability to Join',
          type: 'radio',
          required: true,
          options: [
            'Immediately',
            'Within 1 Week',
            'Within 2 Weeks',
            'Within 1 Month',
            'More than 1 Month'
          ]
        }
      ]
    },
    {
      title: 'Portfolio & Additional Details',
      description: 'Share your showreels, portfolios, and creative profile links.',
      fields: [
        {
          id: 'cvLink',
          label: '14. Link to your CV/Resume',
          description: 'Required (Google Drive / Behance / Vimeo / Website / Dropbox, etc.)',
          sheetColumn: 'CV / Resume Link',
          type: 'url',
          placeholder: 'https://...',
          required: true
        },
        {
          id: 'portfolioLink',
          label: '15. Please share your portfolio link',
          description: 'Required (Google Drive / Behance / Vimeo / Website / Dropbox, etc.)',
          sheetColumn: 'Portfolio Link',
          type: 'url',
          placeholder: 'https://...',
          required: true
        },
        {
          id: 'socialProfiles',
          label: '16. Social Media / Professional Profiles',
          description: 'Instagram / Behance / Vimeo / LinkedIn / YouTube Profile Links',
          sheetColumn: 'Social Media Profiles',
          type: 'text',
          placeholder: 'e.g. @yourhandle, behance.net/..., linkedin.com/in/...',
          required: false
        },
        {
          id: 'flexibleHours',
          label: '17. Are you comfortable working flexible hours, including evenings or weekends, based on project needs?',
          sheetColumn: 'Flexible Hours',
          type: 'radio',
          required: true,
          options: [
            'Yes, completely flexible',
            'Yes, but with advance notice',
            'No, I require strict business hours'
          ]
        },
        {
          id: 'expectedSalary',
          label: '18. What is your expected monthly salary (in AED)?',
          description: '(Judge yourself based on your experience, skillset and confidence)',
          sheetColumn: 'Expected Monthly Salary (AED)',
          type: 'text',
          placeholder: 'e.g. 12,000 AED',
          required: true
        },
        {
          id: 'goodFit',
          label: '19. Why do you think you are a good fit for Pixelogik?',
          sheetColumn: 'Why Good Fit',
          type: 'paragraph',
          placeholder: 'Share your editing background, post-production experience, and why Pixelogik...',
          required: false
        },
        {
          id: 'recruiterMessage',
          label: '20. Do you want to say or ask something to the recruiters?',
          sheetColumn: 'Message to Recruiters',
          type: 'paragraph',
          placeholder: 'Any questions or notes for our recruitment crew...',
          required: false
        }
      ]
    }
  ],
  confirmation: {
    title: 'Thank you for applying to Pixelogik.',
    message: 'Our recruitment team will review your application and portfolio. Shortlisted candidates will be contacted for the next steps.\n\nFor any communication or queries, feel free to reach out to us at careers@pixelogik.ae or connect with us through our social media handles.',
    contactEmail: 'careers@pixelogik.ae'
  }
};

export const PRODUCTION_TEAM_FORM: CustomFormSchema = {
  id: 'production-team',
  sheetName: 'Production Team',
  badge: 'HIRING APPLICATION FORM',
  formTitle: 'Production Team Recruitment',
  subtitle: 'Pixelogik Media & Advertising',
  importantNotes: [
    'Job Location: Abu Dhabi, UAE',
    'Employment Type: Full-time',
    'Open Positions: Producer, Creative Director, Associate Producer, Content Creator, Production Coordinator.',
    'Candidates with relevant experience in media production, creative projects, and event production will be prioritised.',
    'Shortlisted applicants may be contacted for an interview and further evaluation.',
    'Salary will be determined based on skills, experience, and overall suitability for the role.',
    'Preference will be given to candidates currently available in the UAE.',
    'Good English communication skills are preferred. Arabic language proficiency is an added advantage.',
    'Please upload your updated resume and portfolio (where applicable) to Google Drive or another cloud platform and share an accessible link. Ensure the permission is set to Anyone with the link can view.',
    "Review Our Work Before Applying: We encourage you to explore Pixelogik's previous projects to understand our creative approach, production standards, and the kind of work our team delivers."
  ],
  sections: [
    {
      title: 'Personal Information',
      description: 'Please provide your personal contact and location details.',
      fields: [
        {
          id: 'fullName',
          label: '1. Full Name',
          sheetColumn: 'Full Name',
          type: 'text',
          placeholder: 'Your full name as per passport',
          required: true
        },
        {
          id: 'dob',
          label: '2. Date of Birth',
          sheetColumn: 'Date of Birth',
          type: 'date',
          required: true
        },
        {
          id: 'email',
          label: '3. Email Address',
          sheetColumn: 'Email Address',
          type: 'email',
          placeholder: 'name@example.com',
          required: true
        },
        {
          id: 'phone',
          label: '4. Phone Number (including country code)',
          sheetColumn: 'Phone Number',
          type: 'tel',
          placeholder: '+971 50 123 4567',
          required: true
        },
        {
          id: 'whatsapp',
          label: '5. WhatsApp Number',
          sheetColumn: 'WhatsApp Number',
          type: 'radio',
          required: false,
          options: ['Same as Phone Number'],
          hasOther: true,
          otherLabel: 'Other: (Specify number)'
        },
        {
          id: 'nationality',
          label: '6. Nationality',
          description: 'Which passport do you hold?',
          sheetColumn: 'Nationality',
          type: 'text',
          placeholder: 'e.g. Emirati, Lebanese, Indian, British, etc.',
          required: true
        },
        {
          id: 'currentLocation',
          label: '7. Current Location (City, Country)',
          sheetColumn: 'Current Location',
          type: 'text',
          placeholder: 'e.g. Abu Dhabi, UAE',
          required: true
        },
        {
          id: 'willingToRelocate',
          label: '8. Are you willing to relocate if required?',
          description: 'This position is based in Abu Dhabi, UAE. Please select the option that best describes your current situation.',
          sheetColumn: 'Willing to Relocate',
          type: 'radio',
          required: true,
          options: [
            'Yes, I am already based at the job location.',
            'Yes, I am willing to relocate.'
          ]
        },
        {
          id: 'referralSource',
          label: '9. How did you hear about this opening?',
          sheetColumn: 'How Did You Hear',
          type: 'radio',
          required: true,
          options: [
            'Instagram',
            'LinkedIn',
            'Indeed',
            'Referral (from Pixelogik)',
            'Other Sources'
          ]
        },
        {
          id: 'primaryRole',
          label: '10. Which role(s) are you primarily applying for?',
          description: 'Select only the role(s) you have experience in. Ensure your portfolio showcases relevant work for the role(s) you choose.',
          sheetColumn: 'Role(s) Applying For',
          type: 'checkbox',
          required: true,
          options: [
            'Producer',
            'Associate Producer',
            'Creative Director',
            'Content Creator',
            'Production Coordinator'
          ]
        }
      ]
    },
    {
      title: 'Work Eligibility & Experience',
      description: 'Tell us about your production background and experience timeline.',
      fields: [
        {
          id: 'experienceYears',
          label: '11. How many years of professional experience do you have in your chosen field(s)?',
          sheetColumn: 'Years of Experience',
          type: 'radio',
          required: true,
          options: [
            'Less than 1 year',
            '1 - 2 years',
            '2 - 5 years',
            '5+ years'
          ]
        },
        {
          id: 'uaeExperience',
          label: '12. Have you worked or are you currently working in the UAE?',
          sheetColumn: 'Worked in UAE',
          type: 'radio',
          required: true,
          options: [
            'Yes',
            'No'
          ]
        },
        {
          id: 'availability',
          label: '13. Availability to Join if Selected',
          sheetColumn: 'Availability to Join',
          type: 'radio',
          required: true,
          options: [
            'Immediately',
            'Within 1 Week',
            'Within 2 Weeks',
            'Within 1 Month',
            'More than 1 Month'
          ]
        }
      ]
    },
    {
      title: 'Portfolio & Additional Details',
      description: 'Share your portfolio, showreels, and expectations.',
      fields: [
        {
          id: 'cvLink',
          label: '14. Link to your CV/Resume',
          description: 'Required (Google Drive / Behance / Vimeo / Website / Dropbox, etc.)',
          sheetColumn: 'CV / Resume Link',
          type: 'url',
          placeholder: 'https://...',
          required: true
        },
        {
          id: 'portfolioLink',
          label: '15. Please share your portfolio link',
          description: 'Required (Google Drive / Behance / Vimeo / Website / Dropbox, etc.)',
          sheetColumn: 'Portfolio Link',
          type: 'url',
          placeholder: 'https://...',
          required: true
        },
        {
          id: 'socialProfiles',
          label: '16. Social Media / Professional Profiles',
          description: 'Instagram / Behance / Vimeo / LinkedIn / YouTube Profile Links',
          sheetColumn: 'Social Media Profiles',
          type: 'text',
          placeholder: 'e.g. @yourhandle, behance.net/..., linkedin.com/in/...',
          required: false
        },
        {
          id: 'flexibleHours',
          label: '17. Are you comfortable working flexible hours, including evenings or weekends, based on project needs?',
          sheetColumn: 'Flexible Hours',
          type: 'radio',
          required: true,
          options: [
            'Yes, completely flexible',
            'Yes, but with advance notice',
            'No, I require strict business hours'
          ]
        },
        {
          id: 'expectedSalary',
          label: '18. What is your expected monthly salary (in AED)?',
          description: '(Judge yourself based on your experience, skillset and confidence)',
          sheetColumn: 'Expected Monthly Salary (AED)',
          type: 'text',
          placeholder: 'e.g. 15,000 AED',
          required: true
        },
        {
          id: 'goodFit',
          label: '19. Why do you think you are a good fit for Pixelogik?',
          sheetColumn: 'Why Good Fit',
          type: 'paragraph',
          placeholder: 'Share your production background, project management skills, and why Pixelogik...',
          required: false
        },
        {
          id: 'recruiterMessage',
          label: '20. Do you want to say or ask something to the recruiters?',
          sheetColumn: 'Message to Recruiters',
          type: 'paragraph',
          placeholder: 'Any questions or notes for our recruitment crew...',
          required: false
        }
      ]
    }
  ],
  confirmation: {
    title: 'Thank you for applying to Pixelogik.',
    message: 'Our recruitment team will review your application and portfolio. Shortlisted candidates will be contacted for the next steps.\n\nFor any communication or queries, feel free to reach out to us at careers@pixelogik.ae or connect with us through our social media handles.',
    contactEmail: 'careers@pixelogik.ae'
  }
};

export const FREELANCERS_CIRCLE_FORM: CustomFormSchema = {
  id: 'freelancers-circle',
  sheetName: 'Freelancers Circle',
  badge: 'JOIN OUR CREATIVE NETWORK',
  formTitle: 'Creative Freelancers Circle',
  subtitle: 'Pixelogik Media & Advertising',
  importantNotes: [
    'We are building a network of talented creative freelancers across the UAE and GCC.',
    "Whether you're a photographer, videographer, editor, graphic designer, motion graphics artist, or creative professional, we'd love to connect with you.",
    "Register your details and portfolio to become part of the Pixelogik Creative Freelancers Circle. We'll reach out when relevant projects and collaboration opportunities arise.",
    'Please upload your resume and portfolio to Google Drive or any cloud platform and ensure sharing permission is set to "Anyone with the link can view."'
  ],
  sections: [
    {
      title: 'Basic Information',
      description: 'Please provide your personal contact and location details.',
      fields: [
        {
          id: 'fullName',
          label: '1. Full Name',
          sheetColumn: 'Full Name',
          type: 'text',
          placeholder: 'Your full name as per passport',
          required: true
        },
        {
          id: 'dob',
          label: '2. Date of Birth',
          sheetColumn: 'Date of Birth',
          type: 'date',
          required: true
        },
        {
          id: 'email',
          label: '3. Email Address',
          sheetColumn: 'Email Address',
          type: 'email',
          placeholder: 'name@example.com',
          required: true
        },
        {
          id: 'phone',
          label: '4. Phone Number (including country code)',
          sheetColumn: 'Phone Number',
          type: 'tel',
          placeholder: '+971 50 123 4567',
          required: true
        },
        {
          id: 'whatsapp',
          label: '5. WhatsApp Number',
          sheetColumn: 'WhatsApp Number',
          type: 'radio',
          required: false,
          options: ['Same as Phone Number'],
          hasOther: true,
          otherLabel: 'Other: (Specify number)'
        },
        {
          id: 'nationality',
          label: '6. Nationality',
          description: 'Which passport do you hold?',
          sheetColumn: 'Nationality',
          type: 'text',
          placeholder: 'e.g. Emirati, Lebanese, Indian, British, etc.',
          required: true
        },
        {
          id: 'currentLocation',
          label: '7. Current Location (City, Country)',
          description: 'Where are you currently based? Eg- Dubai, UAE',
          sheetColumn: 'Current Location',
          type: 'text',
          placeholder: 'e.g. Dubai, UAE',
          required: true
        }
      ]
    },
    {
      title: 'Roles, Experience & Skills',
      description: 'Tell us about your creative specialties, professional roles, and key skills.',
      fields: [
        {
          id: 'primaryRole',
          label: '8. Primary Role',
          description: 'Choose the role you are most experienced in.',
          sheetColumn: 'Primary Role',
          type: 'radio',
          required: true,
          options: [
            'Photographer',
            'Videographer / Cinematographer',
            'Graphic Designer',
            'Video Editor',
            'Motion Graphics Artist',
            'Creative Producer'
          ],
          hasOther: true,
          otherLabel: 'Other'
        },
        {
          id: 'secondaryRole',
          label: '9. Secondary Role (If Any)',
          description: 'Choose other roles in which you have professional experience.',
          sheetColumn: 'Secondary Role(s)',
          type: 'checkbox',
          required: false,
          options: [
            'Photographer',
            'Videographer / Cinematographer',
            'Graphic Designer',
            'Video Editor',
            'Motion Graphics Artist',
            'Creative Producer'
          ],
          hasOther: true,
          otherLabel: 'Other'
        },
        {
          id: 'supportingSkills',
          label: '10. Supporting Skills (If Any)',
          description: 'Select supporting skills relevant to your role.',
          sheetColumn: 'Supporting Skills',
          type: 'checkbox',
          required: false,
          options: [
            'Color Grading',
            'Sound Design',
            'VFX',
            'Illustration',
            'Photo Editing & Retouching',
            'Live Event Coverage',
            'Multi camera switching'
          ],
          hasOther: true,
          otherLabel: 'Other'
        },
        {
          id: 'experienceYears',
          label: '11. Years of Experience',
          description: 'Select your years of experience in your primary role.',
          sheetColumn: 'Years of Experience',
          type: 'radio',
          required: true,
          options: [
            '0–1 Year',
            '1–3 Years',
            '3–5 Years',
            '5+ Years'
          ]
        }
      ]
    },
    {
      title: 'Portfolio & Additional Details',
      description: 'Share your work and any additional details with our team.',
      fields: [
        {
          id: 'portfolioLink',
          label: '12. Please share your portfolio link',
          description: 'Required (Google Drive / Behance / Vimeo / Website / Dropbox, etc.)',
          sheetColumn: 'Portfolio Link',
          type: 'url',
          placeholder: 'https://...',
          required: true
        },
        {
          id: 'socialProfiles',
          label: '13. Social Media / Professional Profiles',
          description: 'Instagram / Behance / Vimeo / LinkedIn / YouTube Profile Links',
          sheetColumn: 'Social Media Profiles',
          type: 'text',
          placeholder: 'e.g. @yourhandle, behance.net/..., linkedin.com/in/...',
          required: false
        },
        {
          id: 'additionalInfo',
          label: "14. Anything Else You'd Like Us to Know?",
          sheetColumn: 'Additional Information',
          type: 'paragraph',
          placeholder: 'Tell us about your passions, equipment, availability, or past projects...',
          required: false
        }
      ]
    }
  ],
  confirmation: {
    title: 'Thank you for taking the time to share your details.',
    message: "You are now part of the Creative Freelancers Circle.\nWe'll connect with you when relevant freelance projects and collaboration opportunities arise.",
    contactEmail: 'careers@pixelogik.ae'
  }
};

export const CONTACT_CTA_FORM: CustomFormSchema = {
  id: 'contact-cta',
  sheetName: 'Contact & Inquiries',
  badge: "LET'S TALK",
  formTitle: 'Start Your Project',
  subtitle: 'Pixelogik Media & Advertising',
  importantNotes: [],
  sections: [
    {
      title: 'Project Inquiry',
      description: 'Tell us a little about your project, requirements, and expectations.',
      fields: [
        {
          id: 'fullName',
          label: '1. Full Name',
          sheetColumn: 'Full Name',
          type: 'text',
          placeholder: 'Enter your name',
          required: true
        },
        {
          id: 'company',
          label: '2. Company / Organisation',
          sheetColumn: 'Company / Organisation',
          type: 'text',
          placeholder: 'Enter company / organisation',
          required: false
        },
        {
          id: 'email',
          label: '3. Email Address',
          sheetColumn: 'Email Address',
          type: 'email',
          placeholder: 'you@example.com',
          required: true
        },
        {
          id: 'phone',
          label: '4. Phone Number with country code',
          sheetColumn: 'Phone Number',
          type: 'tel',
          placeholder: '+971 50 123 4567',
          required: true
        },
        {
          id: 'projectTypes',
          label: '5. Project Type',
          description: 'What type of project are you looking for?',
          sheetColumn: 'Project Type(s)',
          type: 'checkbox',
          required: true,
          options: [
            'Video Production',
            'Photography',
            'Commercial Productions',
            'Events & Exhibition Coverage',
            'Live Event Production',
            'Post-Production',
            'Animation / Motion Graphics',
            'Podcast Production',
            'Social Media Content Creation',
            'AI Visual Production'
          ],
          hasOther: true,
          otherLabel: 'Other'
        },
        {
          id: 'projectDetails',
          label: '6. Project Details',
          description: 'Tell us a little about your project, requirements, and expectations.',
          sheetColumn: 'Project Details',
          type: 'paragraph',
          placeholder: 'Tell us about your project details...',
          required: false
        }
      ]
    }
  ],
  confirmation: {
    title: 'Thank you for contacting Pixelogik.',
    message: "We've received your enquiry. Our team will review your request and get back to you shortly.",
    contactEmail: 'hello@pixelogik.ae'
  }
};

export const DEFAULT_CUSTOM_FORMS: CustomFormSchema[] = [
  PHOTOGRAPHER_VIDEOGRAPHER_FORM,
  VIDEO_EDITOR_MOTION_FORM,
  PRODUCTION_TEAM_FORM,
  FREELANCERS_CIRCLE_FORM,
  CONTACT_CTA_FORM,
];

export const CUSTOM_FORMS_REGISTRY: Record<string, CustomFormSchema> = {
  'photographer': PHOTOGRAPHER_VIDEOGRAPHER_FORM,
  'videographer': PHOTOGRAPHER_VIDEOGRAPHER_FORM,
  'photographer-videographer': PHOTOGRAPHER_VIDEOGRAPHER_FORM,
  'video-editor': VIDEO_EDITOR_MOTION_FORM,
  'video editor': VIDEO_EDITOR_MOTION_FORM,
  'editor': VIDEO_EDITOR_MOTION_FORM,
  'motion': VIDEO_EDITOR_MOTION_FORM,
  'motion-graphics': VIDEO_EDITOR_MOTION_FORM,
  'producer': PRODUCTION_TEAM_FORM,
  'creative director': PRODUCTION_TEAM_FORM,
  'creative-director': PRODUCTION_TEAM_FORM,
  'director': PRODUCTION_TEAM_FORM,
  'associate producer': PRODUCTION_TEAM_FORM,
  'associate-producer': PRODUCTION_TEAM_FORM,
  'content creator': PRODUCTION_TEAM_FORM,
  'content-creator': PRODUCTION_TEAM_FORM,
  'production coordinator': PRODUCTION_TEAM_FORM,
  'production-coordinator': PRODUCTION_TEAM_FORM,
  'production': PRODUCTION_TEAM_FORM,
  'production-team': PRODUCTION_TEAM_FORM,
  'freelanc': FREELANCERS_CIRCLE_FORM,
  'freelance': FREELANCERS_CIRCLE_FORM,
  'freelancer': FREELANCERS_CIRCLE_FORM,
  'circle': FREELANCERS_CIRCLE_FORM,
  'network': FREELANCERS_CIRCLE_FORM,
  'community': FREELANCERS_CIRCLE_FORM,
  'talent': FREELANCERS_CIRCLE_FORM,
  'contact': CONTACT_CTA_FORM,
  'inquiry': CONTACT_CTA_FORM,
  'enquiry': CONTACT_CTA_FORM,
  'cta': CONTACT_CTA_FORM,
  'project': CONTACT_CTA_FORM,
};

export const ROLE_KEYWORD_FORM_MAP: Record<string, string> = {
  // Post-Production & Motion (Specific phrases first)
  'video-editor': 'video-editor',
  'video editor': 'video-editor',
  'editor': 'video-editor',
  'motion-graphics': 'video-editor',
  'motion graphics': 'video-editor',
  'motion': 'video-editor',
  'animator': 'video-editor',
  'animation': 'video-editor',
  'colorist': 'video-editor',

  // Production & Creative Direction
  'creative director': 'production-team',
  'creative-director': 'production-team',
  'associate producer': 'production-team',
  'production coordinator': 'production-team',
  'content creator': 'production-team',
  'producer': 'production-team',
  'director': 'production-team',
  'production-team': 'production-team',
  'production': 'production-team',

  // Photography & Camera Crew
  'photographer-videographer': 'photographer-videographer',
  'photographer': 'photographer-videographer',
  'videographer': 'photographer-videographer',
  'photography': 'photographer-videographer',
  'videography': 'photographer-videographer',
  'photo': 'photographer-videographer',

  // Freelancer & Network
  'freelancer': 'freelancers-circle',
  'freelance': 'freelancers-circle',
  'freelanc': 'freelancers-circle',
  'circle': 'freelancers-circle',
  'network': 'freelancers-circle',
  'community': 'freelancers-circle',

  // Contact / Project
  'contact': 'contact-cta',
  'inquiry': 'contact-cta',
  'enquiry': 'contact-cta',
  'project': 'contact-cta',
};

export function resolveFormIdForRole(roleTitleOrId?: string): string {
  if (!roleTitleOrId) return 'photographer-videographer';
  const raw = roleTitleOrId.toLowerCase().trim();
  const clean = raw.replace(/[^a-z0-9]/g, ' ');

  // Sort keywords by length descending so longer/more specific phrases match first
  const sortedKeywords = Object.keys(ROLE_KEYWORD_FORM_MAP).sort((a, b) => b.length - a.length);

  for (const kw of sortedKeywords) {
    const cleanKw = kw.replace(/[^a-z0-9]/g, ' ');
    if (clean.includes(cleanKw) || raw.includes(kw)) {
      return ROLE_KEYWORD_FORM_MAP[kw];
    }
  }
  return 'photographer-videographer';
}

export function getCustomFormSchema(
  roleOrKey?: string,
  formId?: string,
  dynamicForms?: CustomFormSchema[]
): CustomFormSchema | null {
  const formsPool = dynamicForms && dynamicForms.length > 0 ? dynamicForms : DEFAULT_CUSTOM_FORMS;

  // 1. Explicit formId lookup
  if (formId) {
    const match = formsPool.find((f) => f.id === formId);
    if (match) return match;
  }

  // 2. Intelligent keyword resolution by role title or key
  if (roleOrKey) {
    const resolvedId = resolveFormIdForRole(roleOrKey);
    const resolvedMatch = formsPool.find((f) => f.id === resolvedId);
    if (resolvedMatch) return resolvedMatch;

    // Fuzzy title fallback in dynamic pool
    const lower = roleOrKey.toLowerCase().replace(/[^a-z0-9]/g, '');
    const titleMatch = formsPool.find((f) => {
      const fClean = (f.formTitle + ' ' + f.id).toLowerCase().replace(/[^a-z0-9]/g, '');
      return fClean.includes(lower) || lower.includes(f.id.replace(/[^a-z0-9]/g, ''));
    });
    if (titleMatch) return titleMatch;
  }

  // 3. Fallback to static registry
  if (!roleOrKey) return formsPool[0] || PHOTOGRAPHER_VIDEOGRAPHER_FORM;
  const lower = roleOrKey.toLowerCase();
  for (const [key, schema] of Object.entries(CUSTOM_FORMS_REGISTRY)) {
    if (lower.includes(key)) {
      return schema;
    }
  }
  return formsPool[0] || PHOTOGRAPHER_VIDEOGRAPHER_FORM;
}

export function convertCustomFormToParsedForm(schema: CustomFormSchema): ParsedGoogleForm {
  return {
    formTitle: schema.formTitle,
    formDescription: schema.subtitle,
    actionUrl: '',
    steps: schema.sections.map((section) => ({
      title: section.title,
      description: section.description,
      fields: section.fields.map((f) => ({
        id: f.id,
        title: f.label.replace(/^\d+\.\s*/, '').trim(),
        description: f.description,
        type: (f.type === 'tel' || f.type === 'email' || f.type === 'url' || f.type === 'paragraph')
          ? (f.type === 'paragraph' ? 'paragraph' : 'text')
          : f.type,
        options: f.options,
        hasOtherOption: f.hasOther,
        otherOptionLabel: f.otherLabel,
        required: f.required,
        scaleConfig: (f as any).scaleConfig,
      })),
    })),
  };
}
