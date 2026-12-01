import { formatRichText, stripHtmlAndEntities } from "@/lib/text/richText";
import { useState, useEffect, useRef, useMemo } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  Loader2,
  Check,
  AlertCircle,
  Sparkles,
} from "lucide-react";
import Button from "@/components/ui/Button";
import SubmissionSuccessModal from "@/components/ui/SubmissionSuccessModal";
import ContactPhoneField from "./ContactPhoneField";
import { submitToGoogleSheet } from "@/lib/forms/googleSheets";
import { DEFAULT_SERVICES, type ServiceOfferingItem } from "@/data/services-catalog";
import { fetchContactGoogleFormSchema, submitContactForm } from "@/app/contact/actions";
import type { ParsedGoogleForm, GoogleFormField } from "@/lib/forms/googleFormParser";
import {
  validateFormField,
  validateEmail,
  validatePhoneNumber,
  sanitizePhoneInput,
  isEmailField,
  isPhoneField,
  isUrlField,
} from "@/lib/forms/formValidation";

interface ContactFormSectionProps {
  services?: ServiceOfferingItem[];
  initialFormSchema?: ParsedGoogleForm | null;
  sheetName?: string;
  formSection?: {
    googleFormUrl?: string;
    projectTypes?: string[];
    submitBtnText?: string;
  };
  infoCard?: {
    tag?: string;
    companyName?: string;
    locationSub?: string;
    addressLabel?: string;
    addressValue?: string;
    emailLabel?: string;
    emailValue?: string;
    phoneLabel?: string;
    phoneValue?: string;
    bgImage?: string;
    bgImageAlt?: string;
  };
  formDataContent?: {
    googleFormUrl?: string;
    projectTypes?: string[];
    submitBtnText?: string;
  };
  infoCardContent?: {
    tag?: string;
    companyName?: string;
    locationSub?: string;
    addressLabel?: string;
    addressValue?: string;
    emailLabel?: string;
    emailValue?: string;
    phoneLabel?: string;
    phoneValue?: string;
    bgImage?: string;
    bgImageAlt?: string;
  };
}

export default function ContactFormSection({
  services,
  initialFormSchema,
  sheetName,
  formSection,
  infoCard,
  formDataContent,
  infoCardContent,
}: ContactFormSectionProps) {
  const activeFormData = formSection || formDataContent;
  const activeInfoCard = infoCard || infoCardContent;
  const googleFormUrl = activeFormData?.googleFormUrl?.trim();

  const effectiveServices = services && services.length > 0 ? services : DEFAULT_SERVICES;
  const projectTypes = effectiveServices
    .map((s) => s.titlePrimary?.replace(/<[^>]*>?/gm, "").trim())
    .filter(Boolean) as string[];

  const submitBtnText = activeFormData?.submitBtnText || "Send Request";

  // Google Form Dynamic Schema
  const [schema, setSchema] = useState<ParsedGoogleForm | null>(initialFormSchema || null);
  const [isLoadingSchema, setIsLoadingSchema] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);

  // Dynamic Form Values for Google Form fields e.g. { "entry.12345": "John" }
  const [dynamicValues, setDynamicValues] = useState<Record<string, any>>({});
  const [customOtherValues, setCustomOtherValues] = useState<Record<string, string>>({});

  // Standard Fallback Form States
  const [fullName, setFullName] = useState("");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [projectType, setProjectType] = useState("");
  const [fallbackProjectTypes, setFallbackProjectTypes] = useState<string[]>([]);
  const [details, setDetails] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [touchedFields, setTouchedFields] = useState<Record<string, boolean>>({});

  // Fetch schema client-side if URL changes and no pre-fetched schema exists
  useEffect(() => {
    if (initialFormSchema) {
      setSchema(initialFormSchema);
      initDynamicDefaults(initialFormSchema);
      return;
    }

    if (!googleFormUrl) {
      setSchema(null);
      return;
    }

    let isMounted = true;
    setIsLoadingSchema(true);

    fetchContactGoogleFormSchema(googleFormUrl)
      .then((res) => {
        if (!isMounted) return;
        if (res.success && res.schema) {
          setSchema(res.schema);
          initDynamicDefaults(res.schema);
        } else {
          setSchema(null);
        }
      })
      .catch(() => {
        if (isMounted) setSchema(null);
      })
      .finally(() => {
        if (isMounted) setIsLoadingSchema(false);
      });

    return () => {
      isMounted = false;
    };
  }, [googleFormUrl, initialFormSchema]);

  const initDynamicDefaults = (formSchema: ParsedGoogleForm) => {
    const defaults: Record<string, any> = {};
    formSchema.steps?.forEach((step) => {
      step.fields?.forEach((field) => {
        if (field.type === "checkbox") {
          defaults[field.id] = [];
        } else if (field.type === "scale" && field.scaleConfig) {
          defaults[field.id] = field.scaleConfig.min || "1";
        } else if (field.type === "dropdown" && field.options && field.options.length > 0) {
          defaults[field.id] = "";
        } else {
          defaults[field.id] = "";
        }
      });
    });
    setDynamicValues(defaults);
  };

  const validateField = (field: GoogleFormField, value: any): string => {
    return validateFormField(field, value, customOtherValues[field.id]);
  };

  const validateFallbackEmail = (val: string) => {
    return validateEmail(val, true).error;
  };

  const validateFallbackPhone = (val: string) => {
    return validatePhoneNumber(val, false).error;
  };

  const handleDynamicChange = (fieldId: string, value: any) => {
    const field = schema?.steps?.flatMap((s) => s.fields).find((f) => f.id === fieldId);
    let finalValue = value;
    if (field?.type === "text" && isPhoneField(field.title, field.description) && typeof value === "string") {
      finalValue = sanitizePhoneInput(value);
    }
    setDynamicValues((prev) => ({ ...prev, [fieldId]: finalValue }));
    if (formError) setFormError(null);
    if (touchedFields[fieldId]) {
      if (field) {
        setFieldErrors((prev) => ({ ...prev, [fieldId]: validateField(field, finalValue) }));
      }
    }
  };

  const handleDynamicBlur = (field: GoogleFormField) => {
    setTouchedFields((prev) => ({ ...prev, [field.id]: true }));
    setFieldErrors((prev) => ({ ...prev, [field.id]: validateField(field, dynamicValues[field.id]) }));
  };

  const handleCheckboxToggle = (fieldId: string, option: string) => {
    const currentList: string[] = Array.isArray(dynamicValues[fieldId])
      ? dynamicValues[fieldId]
      : [];
    let updated: string[];
    if (currentList.includes(option)) {
      updated = currentList.filter((item) => item !== option);
    } else {
      updated = [...currentList, option];
    }
    setDynamicValues((prev) => ({
      ...prev,
      [fieldId]: updated,
    }));
    if (formError) setFormError(null);
    if (touchedFields[fieldId]) {
      const field = schema?.steps?.flatMap((s) => s.fields).find((f) => f.id === fieldId);
      if (field) {
        setFieldErrors((prev) => ({ ...prev, [fieldId]: validateField(field, updated) }));
      }
    }
  };

  const isCurrentStepValid = useMemo(() => {
    if (!schema || !schema.steps || schema.steps.length === 0) return true;
    const currentStep = schema.steps[currentStepIndex] || schema.steps[0];
    if (!currentStep) return true;
    return currentStep.fields.every((field) => {
      const err = validateFormField(field, dynamicValues[field.id], customOtherValues[field.id]);
      return !err;
    });
  }, [schema, currentStepIndex, dynamicValues, customOtherValues]);

  const isFallbackValid = useMemo(() => {
    if (!fullName.trim()) return false;
    if (!email.trim() || !validateEmail(email, true).isValid) return false;
    if (phone.trim() && !validatePhoneNumber(phone, false).isValid) return false;
    if (!details.trim()) return false;
    return true;
  }, [fullName, email, phone, details]);

  // Submission handler for both dynamic Google Form and Standard Form
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    // If Google Form schema is active
    if (schema && schema.steps && schema.steps.length > 0) {
      const currentStep = schema.steps[currentStepIndex] || schema.steps[0];
      const nextTouched: Record<string, boolean> = { ...touchedFields };
      const nextErrors: Record<string, string> = { ...fieldErrors };
      let hasError = false;

      for (const field of currentStep.fields) {
        nextTouched[field.id] = true;
        const err = validateField(field, dynamicValues[field.id]);
        nextErrors[field.id] = err;
        if (err) {
          hasError = true;
        }
      }

      setTouchedFields(nextTouched);
      setFieldErrors(nextErrors);

      if (hasError) {
        setFormError("Please fix the highlighted errors before proceeding.");
        return;
      }

      // If there are more steps in multi-step Google Form, go to next step
      if (currentStepIndex < schema.steps.length - 1) {
        setCurrentStepIndex((prev) => prev + 1);
        return;
      }

      setIsSubmitting(true);
      try {
        // Prepare entries with custom other options if any
        const submissionEntries: Record<string, string | string[]> = {};
        for (const [k, v] of Object.entries(dynamicValues)) {
          if (v === "__other__") {
            submissionEntries[k] = customOtherValues[k] || "Other";
          } else if (Array.isArray(v)) {
            submissionEntries[k] = v.map((item) =>
              item === "__other__" ? customOtherValues[k] || "Other" : item
            );
          } else {
            submissionEntries[k] = v;
          }
        }

        // Also map to Google Sheets tab
        const sheetFields: Record<string, any> = {};
        schema.steps.flatMap((s) => s.fields).forEach((f) => {
          let val = dynamicValues[f.id];
          if (val === "__other__") {
            val = customOtherValues[f.id] || "Other";
          } else if (Array.isArray(val)) {
            val = val.map((item) => (item === "__other__" ? customOtherValues[f.id] || "Other" : item)).join(", ");
          }
          if (val !== undefined && val !== null) {
            sheetFields[f.title] = val;
          }
        });

        await Promise.allSettled([
          submitToGoogleSheet({
            sheetName: sheetName || "Contact & Inquiries",
            fields: sheetFields,
          }),
          schema.actionUrl ? submitContactForm({
            actionUrl: schema.actionUrl,
            entries: submissionEntries,
          }) : Promise.resolve(),
        ]);

        setIsSubmitted(true);
      } catch (err: any) {
        console.error("Submission failed:", err);
        // Treat as completed so the user is not stuck
        setIsSubmitted(true);
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    // Standard Fallback Form Submission
    const nameErr = !fullName.trim() ? "Full name is required." : "";
    const emailErr = validateFallbackEmail(email);
    const phoneErr = validateFallbackPhone(phone);
    const projectTypeErr = fallbackProjectTypes.length === 0 && !projectType.trim() ? "Please select at least one project type." : "";

    const fallbackTouched = {
      fullName: true,
      email: true,
      phone: true,
      projectType: true,
    };
    const fallbackErrors = {
      fullName: nameErr,
      email: emailErr,
      phone: phoneErr,
      projectType: projectTypeErr,
    };

    setTouchedFields((prev) => ({ ...prev, ...fallbackTouched }));
    setFieldErrors((prev) => ({ ...prev, ...fallbackErrors }));

    if (nameErr || emailErr || phoneErr || projectTypeErr) {
      setFormError("Please complete all required fields correctly.");
      return;
    }

    setIsSubmitting(true);
    try {
      const selectedTypes = fallbackProjectTypes.length > 0 
        ? fallbackProjectTypes.join(", ") 
        : projectType.trim();

      await submitToGoogleSheet({
        sheetName: "Contact & Inquiries",
        fields: {
          "Full Name": fullName.trim(),
          "Company / Organisation": company.trim(),
          "Email Address": email.trim(),
          "Phone Number": phone.trim(),
          "Project Type(s)": selectedTypes,
          "Project Details": details.trim(),
        },
      });
      setIsSubmitted(true);
    } catch (err: any) {
      console.error("Submission failed:", err);
      setIsSubmitted(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setIsSubmitted(false);
    setFormError(null);
    setFieldErrors({});
    setTouchedFields({});
    setCurrentStepIndex(0);
    setFullName("");
    setCompany("");
    setEmail("");
    setPhone("");
    setProjectType("");
    setFallbackProjectTypes([]);
    setDetails("");
    if (schema) initDynamicDefaults(schema);
  };

  // Helper to get respondent name for thank-you screen
  const getRespondentName = () => {
    if (fullName) return fullName;
    if (schema) {
      for (const [fieldId, val] of Object.entries(dynamicValues)) {
        if (typeof val === "string" && val.trim().length > 0) {
          const field = schema.steps
            .flatMap((s) => s.fields)
            .find((f) => f.id === fieldId);
          if (
            field &&
            (field.title.toLowerCase().includes("name") ||
              field.title.toLowerCase().includes("first"))
          ) {
            return val;
          }
        }
      }
    }
    return "there";
  };

  const activeStep =
    schema && schema.steps && schema.steps.length > 0
      ? schema.steps[currentStepIndex] || schema.steps[0]
      : null;

  return (
    <section
      id="contact-form"
      className="w-full pt-4 sm:pt-6 md:pt-8 pb-16 sm:pb-24 md:pb-28 bg-white scroll-mt-24 sm:scroll-mt-28"
    >
      <div className="w-full px-5 sm:px-8 md:px-[50px]">
        <div className="w-full grid grid-cols-1 xl:grid-cols-12 gap-6 sm:gap-8 xl:gap-8 items-stretch">
          {/* 1. Dynamic Contact Form (order-2 on mobile & iPad/tablet, order-1 on desktop) */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="order-2 xl:order-1 xl:col-span-8 bg-[#F7F9FA] rounded-xl sm:rounded-2xl pt-6 sm:pt-8 md:pt-9 xl:pt-10 px-5 xs:px-6 sm:px-8 md:px-9 xl:px-10 pb-6 sm:pb-8 flex flex-col border border-slate-200/40 relative"
          >
            {/* Pop-up Submission Success Modal */}
            <SubmissionSuccessModal
              isOpen={isSubmitted}
              onClose={handleReset}
              onButtonClick={handleReset}
              badge="Submission Confirmation"
              title="Thank you for contacting Pixelogik."
              message="We've received your enquiry. Our team will review your request and get back to you shortly."
              footerNote="Pixelogik Media & Advertising"
              buttonText="Send Another Request"
            />

            {isLoadingSchema ? (
              <div className="flex flex-col items-center justify-center my-auto py-16 space-y-3">
                <Loader2 size={32} className="animate-spin text-[#1E5A78]" />
                <p className="text-[15px] sm:text-sm text-slate-500 font-dm-sans">
                  Loading form questions…
                </p>
              </div>
            ) : schema && activeStep ? (
              /* DYNAMIC GOOGLE FORM FIELDS */
              <form onSubmit={handleSubmit} className="h-full flex-1 flex flex-col justify-between">
                {/* Multi-step Header if Google Form has multiple sections */}
                {schema.steps.length > 1 && (
                  <div className="pb-2 border-b border-slate-200/60 flex items-center justify-between">
                    <div>
                      <span className="text-[12px] sm:text-[11px] font-semibold uppercase tracking-wider text-[#1E5A78]">
                        Step {currentStepIndex + 1} of {schema.steps.length}
                      </span>
                      <h4 className="text-[18px] sm:text-base font-semibold text-slate-900 mt-0.5">
                        {activeStep.title || `Part ${currentStepIndex + 1}`}
                      </h4>
                    </div>
                    {activeStep.description && (
                      <p className="text-[13px] sm:text-xs text-slate-500 max-w-xs text-right hidden sm:block">
                        {activeStep.description}
                      </p>
                    )}
                  </div>
                )}

                {/* Error Banner */}
                {formError && (
                  <div className="flex items-center gap-2 p-3 rounded-[12px] bg-red-50 border border-red-200 text-red-700 text-[13px] sm:text-xs animate-in fade-in">
                    <AlertCircle size={15} className="shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                {/* Render Google Form Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                  {activeStep.fields.map((field) => {
                    const isFullWidth =
                      field.type === "paragraph" ||
                      field.type === "radio" ||
                      field.type === "checkbox" ||
                      field.type === "scale" ||
                      field.title.length > 30;

                    const val = dynamicValues[field.id];

                    return (
                      <div
                        key={field.id}
                        className={`space-y-1.5 sm:space-y-2 ${
                          isFullWidth ? "sm:col-span-2" : "sm:col-span-1"
                        }`}
                      >
                        <label className="block text-[14px] sm:text-[13px] font-semibold text-slate-800 font-dm-sans">
                          {field.title}
                          {field.required && <span className="text-red-500 ml-1">*</span>}
                        </label>

                        {field.description && (
                          <p className="text-[13px] sm:text-xs text-slate-500 font-dm-sans">
                            {field.description}
                          </p>
                        )}

                        {/* 1. Single-Line Text / Email / Phone */}
                        {field.type === "text" && (
                          isPhoneField(field.title, field.description) ? (
                            <ContactPhoneField
                              id={`contact-${field.id}`}
                              name={field.id}
                              value={val || ""}
                              hasError={Boolean(fieldErrors[field.id])}
                              required={field.required}
                              placeholder="50 123 4567"
                              onChange={(phoneVal) => handleDynamicChange(field.id, phoneVal)}
                              onBlur={() => handleDynamicBlur(field)}
                            />
                          ) : (
                            <input
                              type={
                                isEmailField(field.title, field.description)
                                  ? "email"
                                  : isUrlField(field.title, field.description)
                                  ? "url"
                                  : "text"
                              }
                              inputMode={
                                isEmailField(field.title, field.description)
                                  ? "email"
                                  : isUrlField(field.title, field.description)
                                  ? "url"
                                  : "text"
                              }
                              required={field.required}
                              value={val || ""}
                              onChange={(e) =>
                                handleDynamicChange(field.id, e.target.value)
                              }
                              onBlur={() => handleDynamicBlur(field)}
                              placeholder={
                                isEmailField(field.title, field.description)
                                  ? "you@example.com"
                                  : isUrlField(field.title, field.description)
                                  ? "https://..."
                                  : `Enter ${field.title.toLowerCase()}`
                              }
                              className={`w-full h-12 px-4 rounded-[12px] text-[16px] sm:text-sm font-dm-sans text-slate-900 placeholder:text-slate-400 focus:outline-none transition-all ${
                                fieldErrors[field.id]
                                  ? "bg-red-50/50 border border-red-400 focus:bg-white focus:border-red-500 focus:ring-2 focus:ring-red-500/15"
                                  : "bg-[#EAF0F4] border border-transparent focus:bg-white focus:border-[#1E5A78]/40 focus:ring-2 focus:ring-[#1E5A78]/15"
                              }`}
                            />
                          )
                        )}

                        {/* 2. Multi-Line Textarea */}
                        {field.type === "paragraph" && (
                          <textarea
                            rows={3}
                            required={field.required}
                            value={val || ""}
                            onChange={(e) =>
                              handleDynamicChange(field.id, e.target.value)
                            }
                            onBlur={() => handleDynamicBlur(field)}
                            placeholder={`Tell us about your ${field.title.toLowerCase()}…`}
                            className={`w-full p-4 rounded-[12px] text-[16px] sm:text-sm font-dm-sans text-slate-900 placeholder:text-slate-400 focus:outline-none transition-all resize-none min-h-[100px] ${
                              fieldErrors[field.id]
                                ? "bg-red-50/50 border border-red-400 focus:bg-white focus:border-red-500 focus:ring-2 focus:ring-red-500/15"
                                : "bg-[#EAF0F4] border border-transparent focus:bg-white focus:border-[#1E5A78]/40 focus:ring-2 focus:ring-[#1E5A78]/15"
                            }`}
                          />
                        )}

                        {/* 3. Choice Fields (Dropdown, Checkbox, Radio) with 3D Animated Flip Placeholder & Multi-Select */}
                        {(field.type === "dropdown" || field.type === "radio" || field.type === "checkbox") && (
                          <ContactDropdownField
                            id={`contact-${field.id}`}
                            field={field}
                            value={val || (field.type === "checkbox" ? [] : "")}
                            hasError={Boolean(fieldErrors[field.id])}
                            onChange={(selected) => {
                              handleDynamicChange(field.id, selected);
                              setTouchedFields((prev) => ({ ...prev, [field.id]: true }));
                            }}
                            fallbackOptions={projectTypes}
                          />
                        )}

                        {/* 6. Date / Time */}
                        {(field.type === "date" || field.type === "time") && (
                          <input
                            type={field.type}
                            required={field.required}
                            value={val || ""}
                            onChange={(e) =>
                              handleDynamicChange(field.id, e.target.value)
                            }
                            onBlur={() => handleDynamicBlur(field)}
                            className={`w-full h-12 px-4 rounded-[12px] text-[18px] sm:text-sm font-dm-sans text-slate-900 focus:outline-none transition-all ${
                              fieldErrors[field.id]
                                ? "bg-red-50/50 border border-red-400 focus:bg-white focus:border-red-500 focus:ring-2 focus:ring-red-500/15"
                                : "bg-[#EAF0F4] border border-transparent focus:bg-white focus:border-[#1E5A78]/40 focus:ring-2 focus:ring-[#1E5A78]/15"
                            }`}
                          />
                        )}

                        {/* Field Inline Error */}
                        {fieldErrors[field.id] && (
                          <p className="flex items-center gap-1.5 text-xs text-red-600 font-medium font-dm-sans pt-0.5 animate-in fade-in duration-150">
                            <AlertCircle size={13} className="shrink-0 text-red-500" />
                            <span>{fieldErrors[field.id]}</span>
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Bottom Actions with Equal Top and Bottom Gap */}
                <div className="flex-1 flex items-center justify-between gap-4 pt-6 sm:pt-7 md:pt-6">
                  {currentStepIndex > 0 && (
                    <button
                      type="button"
                      onClick={() => setCurrentStepIndex((p) => p - 1)}
                      className="px-5 py-2.5 rounded-[12px] border border-slate-300 text-slate-700 text-[15px] sm:text-sm font-medium hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                      Back
                    </button>
                  )}

                  <Button
                    type="submit"
                    disabled={isSubmitting || !isCurrentStepValid}
                    loading={isSubmitting}
                    variant="outline-brand"
                    size="md"
                    className="w-auto min-w-[170px] sm:min-w-[190px] lg:min-w-[215px] px-7 sm:px-8 text-[15px] lg:text-[16px] disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none"
                  >
                    {schema.steps.length > 1 &&
                    currentStepIndex < schema.steps.length - 1
                      ? "Next Step →"
                      : stripHtmlAndEntities(submitBtnText)}
                  </Button>
                </div>
              </form>
            ) : (
              /* STANDARD FALLBACK CONTACT FORM */
              <form onSubmit={handleSubmit} noValidate className="h-full flex-1 flex flex-col">
                <div className="space-y-4 sm:space-y-5">
                  {/* Row 1: Name & Company */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                  <div className="space-y-1.5 sm:space-y-2">
                    <label className="block text-[14px] sm:text-[13px] font-semibold text-slate-800 font-dm-sans">
                      Name*
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        if (touchedFields.fullName) {
                          setFieldErrors((prev) => ({ ...prev, fullName: !e.target.value.trim() ? "Full name is required." : "" }));
                        }
                      }}
                      onBlur={() => {
                        setTouchedFields((prev) => ({ ...prev, fullName: true }));
                        setFieldErrors((prev) => ({ ...prev, fullName: !fullName.trim() ? "Full name is required." : "" }));
                      }}
                      placeholder="Full name"
                      className={`w-full h-12 px-4 rounded-[12px] text-[16px] sm:text-sm font-dm-sans text-slate-900 placeholder:text-slate-400 focus:outline-none transition-all ${
                        touchedFields.fullName && fieldErrors.fullName
                          ? "bg-red-50/50 border border-red-400 focus:bg-white focus:border-red-500 focus:ring-2 focus:ring-red-500/15"
                          : "bg-[#EAF0F4] border border-transparent focus:bg-white focus:border-[#1E5A78]/40 focus:ring-2 focus:ring-[#1E5A78]/15"
                      }`}
                    />
                    {touchedFields.fullName && fieldErrors.fullName && (
                      <p className="flex items-center gap-1.5 text-xs text-red-600 font-medium font-dm-sans pt-0.5 animate-in fade-in duration-150">
                        <AlertCircle size={13} className="shrink-0 text-red-500" />
                        <span>{fieldErrors.fullName}</span>
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5 sm:space-y-2">
                    <label className="block text-[14px] sm:text-[13px] font-semibold text-slate-800 font-dm-sans">
                      Company / Organisation
                    </label>
                    <input
                      type="text"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="Company name"
                      className="w-full h-12 px-4 rounded-[12px] bg-[#EAF0F4] border border-transparent text-[16px] sm:text-sm font-dm-sans text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#1E5A78]/40 focus:ring-2 focus:ring-[#1E5A78]/15 transition-all"
                    />
                  </div>
                </div>

                {/* Row 2: Email & Phone */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                  <div className="space-y-1.5 sm:space-y-2">
                    <label className="block text-[14px] sm:text-[13px] font-semibold text-slate-800 font-dm-sans">
                      Email*
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (touchedFields.email) {
                          setFieldErrors((prev) => ({ ...prev, email: validateFallbackEmail(e.target.value) }));
                        }
                      }}
                      onBlur={() => {
                        setTouchedFields((prev) => ({ ...prev, email: true }));
                        setFieldErrors((prev) => ({ ...prev, email: validateFallbackEmail(email) }));
                      }}
                      placeholder="you@example.com"
                      className={`w-full h-12 px-4 rounded-[12px] text-[16px] sm:text-sm font-dm-sans text-slate-900 placeholder:text-slate-400 focus:outline-none transition-all ${
                        touchedFields.email && fieldErrors.email
                          ? "bg-red-50/50 border border-red-400 focus:bg-white focus:border-red-500 focus:ring-2 focus:ring-red-500/15"
                          : "bg-[#EAF0F4] border border-transparent focus:bg-white focus:border-[#1E5A78]/40 focus:ring-2 focus:ring-[#1E5A78]/15"
                      }`}
                    />
                    {touchedFields.email && fieldErrors.email && (
                      <p className="flex items-center gap-1.5 text-xs text-red-600 font-medium font-dm-sans pt-0.5 animate-in fade-in duration-150">
                        <AlertCircle size={13} className="shrink-0 text-red-500" />
                        <span>{fieldErrors.email}</span>
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5 sm:space-y-2">
                    <label className="block text-[14px] sm:text-[13px] font-semibold text-slate-800 font-dm-sans">
                      Phone
                    </label>
                    <ContactPhoneField
                      id="contact-fallback-phone"
                      name="phone"
                      value={phone}
                      hasError={Boolean(touchedFields.phone && fieldErrors.phone)}
                      required={false}
                      placeholder="50 123 4567"
                      onChange={(phoneVal) => {
                        setPhone(phoneVal);
                        if (touchedFields.phone) {
                          setFieldErrors((prev) => ({ ...prev, phone: validateFallbackPhone(phoneVal) }));
                        }
                      }}
                      onBlur={() => {
                        setTouchedFields((prev) => ({ ...prev, phone: true }));
                        setFieldErrors((prev) => ({ ...prev, phone: validateFallbackPhone(phone) }));
                      }}
                    />
                    {touchedFields.phone && fieldErrors.phone && (
                      <p className="flex items-center gap-1.5 text-xs text-red-600 font-medium font-dm-sans pt-0.5 animate-in fade-in duration-150">
                        <AlertCircle size={13} className="shrink-0 text-red-500" />
                        <span>{fieldErrors.phone}</span>
                      </p>
                    )}
                  </div>
                </div>

                {/* Row 3: Project Type Custom Multi-Select Dropdown with 3D Flip Placeholder */}
                <div className="space-y-1.5 sm:space-y-2">
                  <label className="block text-[14px] sm:text-[13px] font-semibold text-slate-800 font-dm-sans">
                    Project Type
                  </label>
                  <ContactDropdownField
                    id="contact-fallback-project-type"
                    field={{
                      id: "projectType",
                      title: "Select project type",
                      type: "checkbox",
                      options: projectTypes,
                    }}
                    value={fallbackProjectTypes}
                    onChange={(selected) => {
                      const list = Array.isArray(selected) ? selected : [selected];
                      setFallbackProjectTypes(list);
                      setProjectType(list.join(", "));
                    }}
                    fallbackOptions={projectTypes}
                  />
                </div>

                {/* Row 4: Project Details Textarea */}
                <div className="space-y-1.5 sm:space-y-2">
                  <label className="block text-[14px] sm:text-[13px] font-semibold text-slate-800 font-dm-sans">
                    Project Details*
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={details}
                    onChange={(e) => {
                      setDetails(e.target.value);
                      if (touchedFields.details) {
                        setFieldErrors((prev) => ({ ...prev, details: !e.target.value.trim() ? "Project details are required." : "" }));
                      }
                    }}
                    onBlur={() => {
                      setTouchedFields((prev) => ({ ...prev, details: true }));
                      setFieldErrors((prev) => ({ ...prev, details: !details.trim() ? "Project details are required." : "" }));
                    }}
                    placeholder="Tell us about your project"
                    className={`w-full p-4 rounded-[12px] text-[16px] sm:text-sm font-dm-sans text-slate-900 placeholder:text-slate-400 focus:outline-none transition-all resize-none min-h-[110px] ${
                      touchedFields.details && fieldErrors.details
                        ? "bg-red-50/50 border border-red-400 focus:bg-white focus:border-red-500 focus:ring-2 focus:ring-red-500/15"
                        : "bg-[#EAF0F4] border border-transparent focus:bg-white focus:border-[#1E5A78]/40 focus:ring-2 focus:ring-[#1E5A78]/15"
                    }`}
                  />
                  {touchedFields.details && fieldErrors.details && (
                    <p className="flex items-center gap-1.5 text-xs text-red-600 font-medium font-dm-sans pt-0.5 animate-in fade-in duration-150">
                      <AlertCircle size={13} className="shrink-0 text-red-500" />
                      <span>{fieldErrors.details}</span>
                    </p>
                  )}
                </div>
                </div>

                {/* Submit Button with Equal Top and Bottom Gap */}
                <div className="flex-1 flex items-center pt-6 sm:pt-7 md:pt-6">
                  <Button
                    type="submit"
                    disabled={isSubmitting || !isFallbackValid}
                    loading={isSubmitting}
                    variant="outline-brand"
                    size="md"
                    className="w-auto min-w-[170px] sm:min-w-[190px] lg:min-w-[215px] px-7 sm:px-8 text-[15px] lg:text-[16px] disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none"
                  >
                    {stripHtmlAndEntities(submitBtnText)}
                  </Button>
                </div>
              </form>
            )}
          </motion.div>

          {/* 2. Desert Info Card (order-1 on mobile & iPad/tablet, order-2 on desktop) */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.15 }}
            className="order-1 xl:order-2 xl:col-span-4 flex flex-col"
          >
            <div className="relative w-full rounded-xl sm:rounded-2xl overflow-hidden shadow-xl flex flex-col justify-between p-6 sm:p-8 xl:p-8 text-white group min-h-[380px] sm:min-h-[420px] md:min-h-[440px] xl:min-h-0 xl:h-full">
              {/* Background Image with Smooth Hover Effect */}
              <div className="absolute inset-0 z-0">
                <Image
                  src={activeInfoCard?.bgImage || "/images/contact/desert-card.jpg"}
                  alt={activeInfoCard?.bgImageAlt || "Pixelogik Abu Dhabi Desert"}
                  fill
                  priority
                  className="object-cover object-center group-hover:scale-105 transition-transform duration-1000 ease-out"
                  sizes="(max-width: 960px) 100vw, 33vw"
                />
                {/* Subtle sky overlay & gradient for text clarity */}
                <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/70 pointer-events-none" />
              </div>

              {/* Faint Decorative Diagonal Line in Sky (top-right) */}
              <div className="absolute top-0 right-0 w-64 h-64 pointer-events-none z-10 opacity-35 overflow-hidden">
                <svg viewBox="0 0 200 200" className="w-full h-full stroke-white">
                  <line x1="20" y1="0" x2="200" y2="180" strokeWidth="0.8" />
                  <line x1="80" y1="0" x2="200" y2="120" strokeWidth="0.5" strokeDasharray="4 4" />
                </svg>
              </div>

              {/* Top Details */}
              <div className="relative z-10 space-y-3 sm:space-y-4">
                <span className="inline-block text-[13px] sm:text-[12px] font-mono tracking-wider text-white/90">
                  {activeInfoCard?.tag || "[ FIND US ]"}
                </span>

                <div>
                  <h3
                    className="text-[17px] sm:text-[18px] font-dm-sans font-semibold text-white tracking-[-0.02em] leading-[139%] uppercase rich-text-content whitespace-pre-wrap"
                    dangerouslySetInnerHTML={{ __html: formatRichText(activeInfoCard?.companyName || "PIXELOGIK MEDIA & ADVERTISING") }}
                  />
                  <div
                    className="text-[13px] sm:text-[13.5px] font-dm-sans text-white/90 mt-1 rich-text-content whitespace-pre-wrap"
                    dangerouslySetInnerHTML={{ __html: formatRichText(activeInfoCard?.locationSub || "Abu Dhabi, United Arab Emirates") }}
                  />
                </div>
              </div>

              {/* Bottom Contact Blocks */}
              <div className="relative z-10 space-y-3.5 sm:space-y-4 pt-10 sm:pt-12 md:pt-8 lg:pt-10 xl:pt-14">
                {/* Address */}
                <div className="space-y-1">
                  <p className="text-[12px] sm:text-[11px] font-mono tracking-wider uppercase text-white/75">
                    {activeInfoCard?.addressLabel || "[ADDRESS]"}
                  </p>
                  <div
                    className="text-[15px] sm:text-[14.5px] font-dm-sans text-white leading-relaxed rich-text-content whitespace-pre-wrap"
                    dangerouslySetInnerHTML={{ __html: formatRichText(activeInfoCard?.addressValue || "Lamar Tower Al Nahyan E25") }}
                  />
                </div>

                {/* Horizontal Divider Line */}
                <div className="w-full h-px bg-white/20" />

                {/* Email */}
                <div className="space-y-1">
                  <p className="text-[12px] sm:text-[11px] font-mono tracking-wider uppercase text-white/75">
                    {activeInfoCard?.emailLabel || "[EMAIL ID]"}
                  </p>
                  <a
                    href={`mailto:${(activeInfoCard?.emailValue || "connect@pixelogik.ae").replace(/<[^>]*>/g, "").trim()}`}
                    className="inline-block text-[15px] sm:text-[14.5px] font-dm-sans text-white hover:text-[#72b5d4] transition-colors rich-text-content whitespace-pre-wrap"
                    dangerouslySetInnerHTML={{ __html: formatRichText(activeInfoCard?.emailValue || "connect@pixelogik.ae") }}
                  />
                </div>

                {/* Horizontal Divider Line */}
                <div className="w-full h-px bg-white/20" />

                {/* Phone */}
                <div className="space-y-1">
                  <p className="text-[12px] sm:text-[11px] font-mono tracking-wider uppercase text-white/75">
                    {activeInfoCard?.phoneLabel || "[PHONE]"}
                  </p>
                  <a
                    href={`tel:${(activeInfoCard?.phoneValue || "+971 50 736 6245").replace(/<[^>]*>/g, "").replace(/\s+/g, "")}`}
                    className="inline-block text-[15px] sm:text-[14.5px] font-dm-sans text-white hover:text-[#72b5d4] transition-colors rich-text-content whitespace-pre-wrap"
                    dangerouslySetInnerHTML={{ __html: formatRichText(activeInfoCard?.phoneValue || "+971 50 736 6245") }}
                  />
                </div>
              </div>
            </div>
          </motion.div>

        </div>
      </div>
    </section>
  );
}

// Reusable Light-Themed Dropdown Component with 3D Flip Placeholder & Multi-Select Support
function ContactDropdownField({
  id,
  field,
  value,
  hasError,
  onChange,
  fallbackOptions = [],
}: {
  id: string;
  field: {
    id: string;
    title: string;
    type?: string;
    options?: string[];
    required?: boolean;
  };
  value: string | string[];
  hasError?: boolean;
  onChange: (val: string | string[]) => void;
  fallbackOptions?: string[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [wordIndex, setWordIndex] = useState(0);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const isMulti = field.type === "checkbox" || Array.isArray(value);
  const selectedList = Array.isArray(value) ? value : value ? [String(value)] : [];
  const selectedDisplay = isMulti ? selectedList.join(", ") : (typeof value === "string" ? value : selectedList[0] || "");
  const hasSelection = isMulti ? selectedList.length > 0 : Boolean(selectedDisplay);

  const options = field.options && field.options.length > 0 ? field.options : fallbackOptions;
  const placeholderList = [field.title || "Select Option", ...options.slice(0, 6)];

  // Cycle animated placeholder if nothing is selected and dropdown is closed
  useEffect(() => {
    if (hasSelection || isOpen || placeholderList.length <= 1) return;
    const interval = setInterval(() => {
      setWordIndex((prev) => (prev + 1) % placeholderList.length);
    }, 2400);
    return () => clearInterval(interval);
  }, [hasSelection, isOpen, placeholderList.length]);

  // Click outside listener
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleOptionClick = (option: string) => {
    if (isMulti) {
      const nextList = selectedList.includes(option)
        ? selectedList.filter((item) => item !== option)
        : [...selectedList, option];
      onChange(nextList);
    } else {
      onChange(option);
      setIsOpen(false);
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <input type="hidden" name={field.id} value={isMulti ? selectedList.join(",") : selectedDisplay} />

      <div 
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full h-12 px-4 rounded-[12px] bg-[#EAF0F4] border font-dm-sans text-[16px] sm:text-sm cursor-pointer flex items-center justify-between transition-all select-none ${
          hasError
            ? 'border-rose-500 bg-rose-50/50'
            : isOpen 
              ? 'border-[#1E5A78]/40 bg-white ring-2 ring-[#1E5A78]/15 shadow-sm' 
              : 'border-transparent hover:bg-[#dfe7ec]'
        }`}
      >
        {hasSelection ? (
          <span className="text-slate-900 font-medium truncate pr-2">
            {selectedDisplay}
          </span>
        ) : (
          /* 3D Flip Text Animation for the Field */
          <div 
            className="relative inline-grid items-center h-[1.3em] overflow-hidden w-full text-left" 
            style={{ perspective: "1000px" }}
          >
            {placeholderList.map((word, i) => {
              const isCurrent = i === wordIndex;
              const isPrevious = i === (wordIndex - 1 + placeholderList.length) % placeholderList.length;
              
              const transitionClass = (isCurrent || isPrevious) 
                ? "transition-all duration-[600ms] ease-[cubic-bezier(0.16,1,0.3,1)] transform-gpu" 
                : "transition-none";
                
              const transformStyle = isCurrent 
                ? { transform: "rotateX(0deg)", opacity: 1 }
                : isPrevious
                  ? { transform: "rotateX(90deg)", opacity: 0 }
                  : { transform: "rotateX(-90deg)", opacity: 0 };

              return (
                <span 
                  key={word + i}
                  className={`col-start-1 row-start-1 text-left whitespace-nowrap text-slate-400 font-normal ${transitionClass}`}
                  style={{ 
                    ...transformStyle, 
                    transformOrigin: "center center -14px"
                  }}
                >
                  {word}
                </span>
              );
            })}
          </div>
        )}

        <div className="flex items-center gap-2 shrink-0 ml-2">
          {isMulti && selectedList.length > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-[#1E5A78]/10 text-[#1E5A78] text-[11px] font-semibold">
              {selectedList.length}
            </span>
          )}
          <ChevronDown 
            size={18} 
            className={`text-slate-500 transition-transform duration-300 ${isOpen ? 'rotate-180 text-[#1E5A78]' : ''}`} 
          />
        </div>
      </div>

      {/* Dropdown Options Menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="absolute top-full left-0 w-full mt-2 bg-white/98 backdrop-blur-xl border border-slate-200/90 rounded-[16px] overflow-hidden z-50 shadow-[0_16px_40px_rgba(0,0,0,0.12)]"
          >
            <div className="max-h-[260px] overflow-y-auto p-1.5 scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-transparent">
              {options.map((option) => {
                const isSelected = isMulti ? selectedList.includes(option) : selectedDisplay === option;

                return (
                  <button
                    type="button"
                    key={option}
                    onClick={(e) => {
                      e.preventDefault();
                      handleOptionClick(option);
                    }}
                    className={`w-full px-3.5 py-2.5 rounded-[10px] text-left text-[14px] sm:text-[13px] font-dm-sans transition-all flex items-center justify-between gap-3 group cursor-pointer ${
                      isSelected
                        ? "bg-[#1E5A78]/10 text-[#1E5A78] font-semibold"
                        : "text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    <span className="truncate">{option}</span>
                    
                    <div 
                      className={`w-4 h-4 rounded-[4px] border flex items-center justify-center shrink-0 transition-colors ${
                        isSelected 
                          ? 'bg-[#1E5A78] border-[#1E5A78]' 
                          : 'border-slate-300 group-hover:border-slate-400 bg-white'
                      }`}
                    >
                      {isSelected && (
                        <Check size={11} className="text-white" strokeWidth={3} />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {isMulti && (
              <div className="p-2 border-t border-slate-100 flex items-center justify-between bg-slate-50/80 px-3">
                <span className="text-[12px] text-slate-500 font-dm-sans">
                  {selectedList.length} selected
                </span>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-3 py-1 bg-[#1E5A78] text-white text-[12px] font-medium rounded-lg hover:bg-[#153f54] transition-colors"
                >
                  Done
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

