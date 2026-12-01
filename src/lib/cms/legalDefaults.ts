import { p, ul, type LegalPageData, type LegalSection } from "@/types/legal";

const PRIVACY_SECTIONS: LegalSection[] = [
  {
    id: "who-we-are",
    title: "1. Who we are",
    blocks: [
      p(
        "Pixelogik Media & Advertising (“Pixelogik”, “we”, “us”) is a media production company based in Abu Dhabi, United Arab Emirates. This policy explains how we handle personal data collected through pixelogik.ae (the “Website”), our enquiry and careers forms, and our work with clients."
      ),
      p(
        "We comply with UAE Federal Decree-Law No. 45 of 2021 on the Protection of Personal Data (PDPL) and the other data protection and privacy laws that apply in the Emirate of Abu Dhabi and the UAE. Pixelogik is the controller of the personal data described here."
      ),
    ],
  },
  {
    id: "data-we-collect",
    title: "2. What data we collect",
    blocks: [
      ul(
        "Details you give us: name, company, job title, email, phone number, services of interest and project details submitted through our forms or by email.",
        "Job applications: contact details, location, experience, CV, portfolio and links.",
        "Project data: images, video and audio recorded on productions and events, and contact details of client representatives.",
        "Automatic data: IP address, browser, device, pages visited and referring page, collected through server logs and cookies."
      ),
      p("Please don’t send sensitive data (such as health or financial account details) through the Website."),
    ],
  },
  {
    id: "how-we-use",
    title: "3. How we use your data and why",
    blocks: [
      ul(
        "To reply to enquiries, prepare proposals and deliver our services (performance of a contract).",
        "To review and respond to job and freelance applications (your consent).",
        "For invoicing, accounting and record-keeping, and to comply with UAE law (legal obligation).",
        "To keep the Website secure and working properly (our legitimate interests)."
      ),
      p(
        "We only send marketing messages if you ask for them or consent to them, and you can opt out at any time. We do not sell your personal data."
      ),
    ],
  },
  {
    id: "sharing",
    title: "4. Who we share your data with",
    blocks: [
      ul(
        "Service providers that run the Website and our systems: Supabase (database), Google Sheets and Firebase (form entries and uploaded files) and Vimeo (video hosting).",
        "Accountants, legal advisers and freelancers or production partners working with us on a project.",
        "UAE government entities, courts and regulators, where the law requires or permits it."
      ),
      p("We share data only on a need-to-know basis and require our providers to keep it confidential and secure."),
    ],
  },
  {
    id: "filming",
    title: "5. Filming and photography",
    blocks: [
      p(
        "We aim to obtain consent from the people we film or photograph, or from the organisation that commissioned the work, and we use footage only for the agreed purposes. If you appear in our published work and want it changed or removed, contact us and we will review your request promptly."
      ),
    ],
  },
  {
    id: "cookies",
    title: "6. Cookies",
    blocks: [
      p(
        "We use only the cookies needed for the Website to work, such as keeping our staff signed in to the admin area. We do not use advertising or tracking cookies. Embedded videos (Vimeo) and social media links may set their own cookies under their own policies. You can block or delete cookies in your browser settings, though parts of the Website may then not work as intended."
      ),
    ],
  },
  {
    id: "security",
    title: "7. How we protect your data",
    blocks: [
      p(
        "We use encrypted connections (HTTPS), restricted access, authenticated admin areas and confidentiality obligations to protect personal data. If a breach is likely to harm you, we will notify you and the UAE Data Office as the PDPL requires."
      ),
    ],
  },
  {
    id: "retention",
    title: "8. How long we keep your data",
    blocks: [
      ul(
        "Enquiries: up to 24 months from our last contact.",
        "Job applications: up to 12 months after the role is filled, unless you ask us to keep or delete them sooner.",
        "Client, project and accounting records: for the period UAE law requires."
      ),
      p("After that, we delete or anonymise the data."),
    ],
  },
  {
    id: "transfers",
    title: "9. Transfers outside the UAE",
    blocks: [
      p(
        "Some of our providers store data outside the UAE. When we transfer data abroad, we do so in line with the PDPL, to providers that give your data an adequate level of protection."
      ),
    ],
  },
  {
    id: "your-rights",
    title: "10. Your rights",
    blocks: [
      p(
        "Under the PDPL you can ask to access your personal data, correct it, delete it, restrict or object to how we use it, and withdraw your consent at any time. Contact us using the details below and we will respond within the time the law requires. We may decline requests that are unfounded or that the law does not allow."
      ),
      p("If you are not satisfied with our response, you may complain to the UAE Data Office."),
    ],
  },
  {
    id: "third-party",
    title: "11. Third-party websites",
    blocks: [
      p(
        "The Website links to services such as Instagram, YouTube, Vimeo and Facebook. We do not control their privacy practices and are not responsible for them."
      ),
    ],
  },
  {
    id: "changes",
    title: "12. Changes to this policy",
    blocks: [
      p(
        "We may update this policy from time to time. The latest version is always on this page, and the “Last updated” date shows when it changed. It is governed by the laws of the Emirate of Abu Dhabi and the federal laws of the UAE."
      ),
    ],
  },
  {
    id: "contact",
    title: "13. Contact us",
    blocks: [p("For any privacy question, request or complaint, contact us:")],
  },
];

const TERMS_SECTIONS: LegalSection[] = [
  {
    id: "introduction",
    title: "1. Introduction",
    blocks: [
      p(
        "These terms apply to your use of pixelogik.ae (the “Website”) and to the photography, video, production and related services provided by Pixelogik Media & Advertising (“Pixelogik”, “we”, “us”), based in Abu Dhabi, United Arab Emirates."
      ),
      p(
        "By using the Website or engaging us, you agree to these terms. If we sign a separate written agreement or proposal with you, that document prevails where it differs from these terms. We may update these terms from time to time, and the latest version is always on this page."
      ),
    ],
  },
  {
    id: "website-ip",
    title: "2. Our intellectual property",
    blocks: [
      p(
        "The Website’s design, text, images, videos, logos and trademarks belong to Pixelogik or its licensors and are protected by UAE copyright and trademark law. You may view the Website for personal or business reference, but you may not copy, reproduce or reuse its content without our written permission."
      ),
    ],
  },
  {
    id: "website-use",
    title: "3. Website access and permitted use",
    blocks: [
      p(
        "We do not guarantee the Website will always be available or error-free, and we may change or suspend it at any time. You agree not to:"
      ),
      ul(
        "attempt to gain unauthorised access to our systems or disrupt the Website;",
        "scrape, copy or harvest content or data at scale;",
        "send false information or spam through our forms."
      ),
      p(
        "Such conduct may be an offence under UAE cybercrime law (Federal Decree-Law No. 34 of 2021), and we may report it to the authorities."
      ),
    ],
  },
  {
    id: "links",
    title: "4. Links to other websites",
    blocks: [
      p(
        "The Website links to third-party services such as Vimeo, Instagram, YouTube and Facebook. We do not control or endorse them and are not responsible for their content or policies."
      ),
    ],
  },
  {
    id: "submissions",
    title: "5. Your enquiries and submissions",
    blocks: [
      p(
        "Information you send through our forms, such as enquiries and job applications, must be accurate and lawful. We use it to respond to you as described in our Privacy Policy, and we may keep the materials you send for that purpose."
      ),
    ],
  },
  {
    id: "services",
    title: "6. Services and quotations",
    blocks: [
      p(
        "Each project is defined by a written proposal or quotation setting out the scope, deliverables, schedule and fee. Quotations are valid for 30 days unless stated otherwise. A project starts when you accept our proposal in writing (email is sufficient) and pay any deposit due. Work outside the agreed scope is quoted and agreed separately."
      ),
    ],
  },
  {
    id: "fees",
    title: "7. Fees and payment",
    blocks: [
      ul(
        "Fees are quoted in UAE dirhams (AED) and exclude 5% UAE VAT, which is added to invoices where applicable.",
        "Unless the proposal says otherwise, a deposit is due before work begins and the balance is due within 30 days of invoice, or before final files are released.",
        "We may pause work or withhold final deliverables while an invoice is overdue."
      ),
    ],
  },
  {
    id: "client-responsibilities",
    title: "8. Permits, consents and content standards",
    blocks: [
      p(
        "Filming and photography in the UAE can require permits, such as location approvals and drone permissions. Unless the proposal says we will arrange them, you are responsible for the permits and access your project needs, and we will guide you where we can."
      ),
      p(
        "You confirm that you have the right to use the logos, music, footage and other materials you give us, and that people who appear in the project have given the consents UAE law requires. All content must comply with UAE law and media content standards, and we may decline or stop work that would breach them."
      ),
    ],
  },
  {
    id: "project-ip",
    title: "9. Ownership of project work",
    blocks: [
      p(
        "Under UAE copyright law (Federal Law No. 38 of 2021), copyright in the work we create belongs to Pixelogik until we have been paid in full. On full payment, we grant you the licence described in the proposal, normally the right to use the final delivered files for the agreed purposes and channels."
      ),
      ul(
        "Unless agreed in writing, we keep the raw footage, project files and working materials.",
        "Your own materials and brand assets remain yours.",
        "Unless you tell us otherwise in writing before the project starts, we may show the finished work in our portfolio, Website and social channels. We will not publish confidential or unreleased work without your approval."
      ),
    ],
  },
  {
    id: "revisions-cancellation",
    title: "10. Revisions and cancellation",
    blocks: [
      p(
        "Proposals include the number of review rounds stated in them (two if not stated). Delivery dates depend on you providing feedback, approvals and materials on time. If you cancel or postpone a project, deposits are non-refundable and you will pay for the work done and costs we have already committed. Late changes to confirmed shoot dates may incur extra charges."
      ),
    ],
  },
  {
    id: "liability",
    title: "11. Disclaimer, liability and indemnity",
    blocks: [
      p(
        "The Website’s content is for general information and is provided “as is”. We provide our services with reasonable skill and care. To the extent UAE law allows, we are not liable for indirect or consequential losses, such as lost profit or business, and our total liability for any project is limited to the fees you paid us for it. Nothing in these terms limits liability that cannot be limited under UAE law."
      ),
      p(
        "You agree to compensate us for losses arising from materials you supply that infringe someone’s rights, or from your breach of these terms. Neither party is liable for delays caused by events beyond its reasonable control, such as severe weather, government restrictions, illness or equipment failure."
      ),
    ],
  },
  {
    id: "privacy",
    title: "12. Privacy and cookies",
    blocks: [
      p("We handle personal data and cookies as described in our Privacy Policy at pixelogik.ae/privacy."),
    ],
  },
  {
    id: "general",
    title: "13. General and governing law",
    blocks: [
      ul(
        "Governing law: these terms are governed by the laws of the Emirate of Abu Dhabi and the federal laws of the United Arab Emirates.",
        "Disputes: we will try to resolve any dispute through good-faith discussion first. If that fails, the courts of Abu Dhabi have exclusive jurisdiction.",
        "Entire agreement: these terms and any signed proposal are the whole agreement between us on their subject.",
        "Severability: if any part of these terms is unenforceable, the rest remains in effect.",
        "Assignment: you may not transfer your rights under these terms without our written consent.",
        "Language: if these terms are translated into Arabic, the Arabic text prevails in case of conflict before UAE courts."
      ),
    ],
  },
  {
    id: "contact",
    title: "14. Contact us",
    blocks: [p("For any question about these terms, or to send us a legal notice, contact us:")],
  },
];

export const DEFAULT_PRIVACY_CONTENT: LegalPageData = {
  is_active: true,
  hero: {
    titlePrefix: "Our",
    title: "Privacy Policy",
    subtitle:
      "How Pixelogik Media & Advertising collects, uses and protects your personal data, in line with the laws of the United Arab Emirates.",
  },
  updated: "5 November 2026",
  sections: PRIVACY_SECTIONS,
  seo: {
    metaTitle: "Privacy Policy | Pixelogik Media & Advertising",
    metaDescription:
      "How Pixelogik Media & Advertising, Abu Dhabi, UAE, collects, uses, stores and protects personal data in line with UAE Federal Decree-Law No. 45 of 2021 (PDPL).",
  },
};

export const DEFAULT_TERMS_CONTENT: LegalPageData = {
  is_active: true,
  hero: {
    titlePrefix: "Terms &",
    title: "Conditions",
    subtitle:
      "The terms for using our website and working with Pixelogik Media & Advertising, governed by the laws of the United Arab Emirates.",
  },
  updated: "5 November 2026",
  sections: TERMS_SECTIONS,
  seo: {
    metaTitle: "Terms & Conditions | Pixelogik Media & Advertising",
    metaDescription:
      "Terms for using pixelogik.ae and for working with Pixelogik Media & Advertising, an Abu Dhabi, UAE media production company. Governed by UAE law.",
  },
};

export const LEGAL_DEFAULTS = { privacy: DEFAULT_PRIVACY_CONTENT, terms: DEFAULT_TERMS_CONTENT } as const;
