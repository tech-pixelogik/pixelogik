import React from "react";
import FormDetailEditor from "@/app/admin/forms/FormDetailEditor";
import { CustomFormSchema } from "@/lib/forms/customFormSchemas";

export const dynamic = "force-dynamic";

export default async function AdminNewFormPage() {
  const newFormTemplate: CustomFormSchema = {
    id: `form-${Date.now()}`,
    sheetName: "Applications",
    badge: "HIRING APPLICATION FORM",
    formTitle: "New Job Application Form",
    subtitle: "Pixelogik Media & Advertising",
    importantNotes: [
      "Job Location: Abu Dhabi, UAE.",
      "Employment Type: Full-time.",
      "Review our work before applying.",
      "Please ensure your portfolio / CV link permissions are set to Anyone with the link can view.",
    ],
    sections: [
      {
        title: "Personal Information",
        description: "Please provide your personal contact and location details.",
        fields: [
          {
            id: "fullName",
            label: "1. Full Name",
            sheetColumn: "Full Name",
            type: "text",
            placeholder: "Your full name as per passport",
            required: true,
          },
          {
            id: "email",
            label: "2. Email Address",
            sheetColumn: "Email Address",
            type: "email",
            placeholder: "name@example.com",
            required: true,
          },
          {
            id: "phone",
            label: "3. Phone Number (including country code)",
            sheetColumn: "Phone Number",
            type: "tel",
            placeholder: "+971 50 123 4567",
            required: true,
          },
        ],
      },
    ],
    confirmation: {
      title: "Thank you for applying to Pixelogik.",
      message:
        "We've received your application. Our recruitment team will review your portfolio and get in touch if your profile matches our requirements.",
      contactEmail: "careers@pixelogik.ae",
    },
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 font-dm-sans animate-in fade-in duration-500 pb-16">
      <FormDetailEditor initialForm={newFormTemplate} isNew={true} />
    </div>
  );
}
