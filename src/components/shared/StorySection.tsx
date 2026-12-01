"use client";

import { formatRichText } from "@/lib/text/richText";
import { useState, useRef, useEffect, useMemo, type FormEvent, type ChangeEvent } from "react";
import { ChevronDown, AlertCircle, Loader2, Check } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import DirectVideo from "@/components/media/DirectVideo";
import { useStageReady } from "@/lib/media/videoLoadOrder";
import Button from "@/components/ui/Button";
import SubmissionSuccessModal from "@/components/ui/SubmissionSuccessModal";
import StoryPhoneField from "@/components/shared/StoryPhoneField";
import { submitToGoogleSheet } from "@/lib/forms/googleSheets";
import { fetchContactGoogleFormSchema, submitContactForm } from "@/app/contact/actions";
import type { ParsedGoogleForm, GoogleFormField } from "@/lib/forms/googleFormParser";
import { getCustomFormSchema, convertCustomFormToParsedForm } from "@/lib/forms/customFormSchemas";
import {
  validateFormField,
  validateEmail,
  validatePhoneNumber,
  sanitizePhoneInput,
  isEmailField,
  isPhoneField,
  isUrlField,
} from "@/lib/forms/formValidation";

export const DEFAULT_STORY_GOOGLE_FORM_URL = "https://forms.gle/mCzTCavo3K6AVMM86";

export interface StorySectionData {
  title?: string;
  subtitle?: string;
  btnText?: string;
  btnLink?: string;
  videoUrl?: string;
  poster?: string;
  posterAlt?: string;
  email?: string;
  googleFormUrl?: string;
  formId?: string;
}

export interface StorySectionProps {
  id?: string;
  inquiryEmail?: string;
  data?: StorySectionData;
  initialFormSchema?: ParsedGoogleForm | null;
}

const DEFAULT_SERVICES_FALLBACK = [
  "Video Production",
  "Photography",
  "Productions",
  "Events & Exhibitions",
  "Live Streaming",
  "Post-Production",
  "Podcast Production",
  "Motion Graphics & Animation",
  "Social Media Content Creation",
  "AI Visual Production",
  "Others"
];

export default function StorySection({
  id = "contact",
  inquiryEmail = "hello@pixelogik.ae",
  data,
  initialFormSchema
}: StorySectionProps) {
  const targetEmail = inquiryEmail || data?.email || "hello@pixelogik.ae";
  const title = data?.title !== undefined ? data.title : "Have a Story to Tell?";
  const subtitle = data?.subtitle || "From a single production to a large-scale campaign or event, let's create visual content that connects.";
  const btnText = data?.btnText || "Contact Us";
  const rawVideoUrl = (data?.videoUrl || "").trim();
  const isPlaceholderUrl = !rawVideoUrl || rawVideoUrl === "/videos/hero-bg.mp4" || rawVideoUrl === "/videos/vid2.mp4" || rawVideoUrl.startsWith("/vid/");
  const videoUrl = isPlaceholderUrl ? "https://player.vimeo.com/progressive_redirect/playback/1215468057/rendition/1080p/file.mp4%20%281080p%29.mp4?loc=external&signature=faab7e23303d8558b7cad5caffb1e04da5fccca06f7ea2094851532ee81a9a98" : rawVideoUrl;

  // Video loading: prefetch the start once the services video has buffered (or when the user nears
  // this section, whichever is first); play only while it is on screen
  const videoBoxRef = useRef<HTMLDivElement>(null);
  const servicesReady = useStageReady("services");
  const [isNearVideo, setIsNearVideo] = useState(false);
  const shouldLoadVideo = servicesReady || isNearVideo;
  const [isVideoInView, setIsVideoInView] = useState(false);

  useEffect(() => {
    const el = videoBoxRef.current;
    if (!el) return;
    const loadObserver = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsNearVideo(true);
          loadObserver.disconnect();
        }
      },
      { rootMargin: "300px 0px" }
    );
    const playObserver = new IntersectionObserver(([entry]) => setIsVideoInView(entry.isIntersecting));
    loadObserver.observe(el);
    playObserver.observe(el);
    return () => {
      loadObserver.disconnect();
      playObserver.disconnect();
    };
  }, []);

  // Custom form resolution
  const targetFormId = data?.formId || "contact-cta";
  const customForm = useMemo(() => {
    return getCustomFormSchema(undefined, targetFormId);
  }, [targetFormId]);

  // Google Form URL from data or default published form
  const rawGoogleFormUrl = data?.googleFormUrl !== undefined ? data.googleFormUrl.trim() : DEFAULT_STORY_GOOGLE_FORM_URL;
  const isGoogleFormEnabled = rawGoogleFormUrl !== "" && rawGoogleFormUrl !== "none";
  const googleFormUrl = isGoogleFormEnabled ? (rawGoogleFormUrl || DEFAULT_STORY_GOOGLE_FORM_URL) : "";

  // Schema state
  const [schema, setSchema] = useState<ParsedGoogleForm | null>(initialFormSchema || null);
  const [isLoadingSchema, setIsLoadingSchema] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);

  // Dynamic Google Form values
  const [dynamicValues, setDynamicValues] = useState<Record<string, any>>({});
  const [customOtherValues, setCustomOtherValues] = useState<Record<string, string>>({});
  
  // Validation and Submission states
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Fallback states if no Google Form schema
  const [fallbackName, setFallbackName] = useState("");
  const [fallbackEmail, setFallbackEmail] = useState("");
  const [fallbackPhone, setFallbackPhone] = useState("");
  const [fallbackService, setFallbackService] = useState("");
  const [status, setStatus] = useState<string>("");

  // Initialize dynamic form values from schema
  const initDynamicDefaults = (formSchema: ParsedGoogleForm) => {
    const defaults: Record<string, any> = {};
    formSchema.steps?.forEach((step) => {
      step.fields?.forEach((field) => {
        if (field.type === "checkbox") {
          defaults[field.id] = [];
        } else if (field.type === "scale" && field.scaleConfig) {
          defaults[field.id] = field.scaleConfig.min || "1";
        } else {
          defaults[field.id] = "";
        }
      });
    });
    setDynamicValues(defaults);
    setErrors({});
    setTouched({});
  };

  // Fetch schema client-side
  useEffect(() => {
    if (initialFormSchema) {
      setSchema(initialFormSchema);
      initDynamicDefaults(initialFormSchema);
      return;
    }

    if (customForm) {
      const parsed = convertCustomFormToParsedForm(customForm);
      setSchema(parsed);
      initDynamicDefaults(parsed);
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
  }, [googleFormUrl, initialFormSchema, customForm]);

  // Validation functions
  const validateField = (field: GoogleFormField, value: any): string => {
    return validateFormField(field, value, customOtherValues[field.id]);
  };

  const handleDynamicChange = (fieldId: string, value: any) => {
    const field = schema?.steps?.flatMap((s) => s.fields).find((f) => f.id === fieldId);
    let finalValue = value;
    if (field?.type === "text" && isPhoneField(field.title, field.description) && typeof value === "string") {
      finalValue = sanitizePhoneInput(value);
    }
    setDynamicValues((prev) => ({ ...prev, [fieldId]: finalValue }));
    if (formError) setFormError(null);
    if (touched[fieldId]) {
      if (field) {
        setErrors((prev) => ({ ...prev, [fieldId]: validateField(field, finalValue) }));
      }
    }
  };

  const handleDynamicBlur = (field: GoogleFormField) => {
    setTouched((prev) => ({ ...prev, [field.id]: true }));
    setErrors((prev) => ({ ...prev, [field.id]: validateField(field, dynamicValues[field.id]) }));
  };

  const handleCheckboxToggle = (fieldId: string, option: string) => {
    const currentList: string[] = Array.isArray(dynamicValues[fieldId]) ? dynamicValues[fieldId] : [];
    let updated: string[];
    if (currentList.includes(option)) {
      updated = currentList.filter((item) => item !== option);
    } else {
      updated = [...currentList, option];
    }
    setDynamicValues((prev) => ({ ...prev, [fieldId]: updated }));
    if (formError) setFormError(null);
    if (touched[fieldId]) {
      const field = schema?.steps?.flatMap((s) => s.fields).find((f) => f.id === fieldId);
      if (field) {
        setErrors((prev) => ({ ...prev, [fieldId]: validateField(field, updated) }));
      }
    }
  };

function isExcludedField(field: GoogleFormField): boolean {
  const title = field.title.toLowerCase().trim();
  if (title.includes("company") || title.includes("organisation") || title.includes("organization")) return true;
  if (title.includes("project detail") || title.includes("project details") || title === "details") return true;
  return false;
}

  // Fallback field validation helpers
  const validateFallbackEmail = (email: string) => {
    return validateEmail(email, true).error;
  };

  const validateFallbackPhone = (phone: string) => {
    return validatePhoneNumber(phone, true).error;
  };

  const isCurrentStepValid = useMemo(() => {
    if (!schema || !schema.steps || schema.steps.length === 0) return true;
    const currentStep = schema.steps[currentStepIndex] || schema.steps[0];
    if (!currentStep) return true;
    const visibleFields = currentStep.fields.filter((field) => !isExcludedField(field));
    return visibleFields.every((field) => {
      const err = validateFormField(field, dynamicValues[field.id], customOtherValues[field.id]);
      return !err;
    });
  }, [schema, currentStepIndex, dynamicValues, customOtherValues]);

  const isFallbackValid = useMemo(() => {
    if (!fallbackName.trim()) return false;
    if (!fallbackEmail.trim() || !validateEmail(fallbackEmail, true).isValid) return false;
    if (fallbackPhone.trim() && !validatePhoneNumber(fallbackPhone, false).isValid) return false;
    if (!fallbackService || !fallbackService.trim()) return false;
    return true;
  }, [fallbackName, fallbackEmail, fallbackPhone, fallbackService]);

  // Submit Handler
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    // Dynamic Google Form submission
    if (schema && schema.steps && schema.steps.length > 0) {
      const currentStep = schema.steps[currentStepIndex] || schema.steps[0];
      const newTouched: Record<string, boolean> = { ...touched };
      const newErrors: Record<string, string> = { ...errors };
      let hasError = false;

      const visibleFields = currentStep.fields.filter((field) => !isExcludedField(field));
      for (const field of visibleFields) {
        newTouched[field.id] = true;
        const err = validateField(field, dynamicValues[field.id]);
        newErrors[field.id] = err;
        if (err) {
          hasError = true;
        }
      }

      setTouched(newTouched);
      setErrors(newErrors);

      if (hasError) {
        return;
      }

      // If multi-step form, advance to next step
      if (currentStepIndex < schema.steps.length - 1) {
        setCurrentStepIndex((prev) => prev + 1);
        return;
      }

      // Final step -> Submit to Google Form endpoint
      setIsSubmitting(true);
      try {
        const submissionEntries: Record<string, string | string[]> = {};
        for (const [k, v] of Object.entries(dynamicValues)) {
          if (v === "__other__") {
            submissionEntries[k] = customOtherValues[k] || "Other";
          } else if (Array.isArray(v)) {
            submissionEntries[k] = v.map((item) => (item === "__other__" ? customOtherValues[k] || "Other" : item));
          } else {
            submissionEntries[k] = v;
          }
        }

        // Map dynamic fields to Google Sheet
        const sheetFields: Record<string, any> = {};
        schema.steps.flatMap((s) => s.fields).forEach((f) => {
          let val = dynamicValues[f.id];
          if (val === "__other__") val = customOtherValues[f.id] || "Other";
          else if (Array.isArray(val)) {
            val = val.map((item) => (item === "__other__" ? customOtherValues[f.id] || "Other" : item)).join(", ");
          }
          if (val !== undefined && val !== null) {
            sheetFields[f.title] = val;
          }
        });

        const targetSheetName = customForm?.sheetName || "Contact & Inquiries";
        await Promise.allSettled([
          submitToGoogleSheet({
            sheetName: targetSheetName,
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

    // Fallback standard submission
    const nameErr = !fallbackName.trim() ? "Full name is required." : "";
    const emailErr = validateFallbackEmail(fallbackEmail);
    const phoneErr = validateFallbackPhone(fallbackPhone);
    const serviceErr = !fallbackService.trim() ? "Please select a service." : "";

    setTouched({ name: true, email: true, phone: true, service: true });
    setErrors({ name: nameErr, email: emailErr, phone: phoneErr, service: serviceErr });

    if (nameErr || emailErr || phoneErr || serviceErr) {
      return;
    }

    setIsSubmitting(true);
    try {
      await submitToGoogleSheet({
        sheetName: "Contact & Inquiries",
        fields: {
          "Full Name": fallbackName.trim(),
          "Company / Organisation": "",
          "Email Address": fallbackEmail.trim(),
          "Phone Number": fallbackPhone.trim(),
          "Project Type(s)": fallbackService.trim(),
          "Project Details": "",
        },
      });
      setIsSubmitted(true);
    } catch (err: any) {
      console.error("Submission error:", err);
      setIsSubmitted(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setIsSubmitted(false);
    setFormError(null);
    setCurrentStepIndex(0);
    setFallbackName("");
    setFallbackEmail("");
    setFallbackPhone("");
    setFallbackService("");
    setStatus("");
    if (schema) {
      initDynamicDefaults(schema);
    }
  };

  // Helper to get respondent name for thank-you message
  const getRespondentName = () => {
    if (fallbackName) return fallbackName;
    if (schema) {
      for (const [fieldId, val] of Object.entries(dynamicValues)) {
        if (typeof val === "string" && val.trim().length > 0) {
          const field = schema.steps.flatMap((s) => s.fields).find((f) => f.id === fieldId);
          if (field && (field.title.toLowerCase().includes("name") || field.title.toLowerCase().includes("first"))) {
            return val;
          }
        }
      }
    }
    return "there";
  };

  const activeStep = schema && schema.steps && schema.steps.length > 0 ? schema.steps[currentStepIndex] || schema.steps[0] : null;

  return (
    <section id={id} className="bg-[#111111] text-white py-16 sm:py-24 md:py-32 relative overflow-hidden">
      <div className="w-full px-5 sm:px-8 md:px-[50px]">
        <div className="w-full flex flex-col min-[960px]:flex-row gap-8 sm:gap-12 min-[960px]:gap-8 xl:gap-12 items-stretch justify-between">
          
          {/* Left Column - Form */}
          <div className="flex flex-col justify-start w-full min-[960px]:w-[48%] xl:w-[44%] max-w-[540px] shrink-0">
            {title && title.trim() ? (
              <h2 
                id={`${id}-heading`}
                className="mb-3 sm:mb-4 pb-2 bg-gradient-to-r from-white via-[#3e7286] to-white bg-[length:200%_auto] animate-shimmer bg-clip-text text-transparent text-[26px] sm:text-3xl md:text-[36.89px] lg:text-[42px] font-semibold leading-[122%] tracking-[-0.04em] md:tracking-[-0.05em]"
                style={{
                  fontFamily: "var(--font-schibsted-grotesk)",
                }}
                dangerouslySetInnerHTML={{ __html: formatRichText(title) }}
              />
            ) : null}
            <div 
              className="font-dm-sans font-light text-[15px] sm:text-lg md:text-[23.19px] lg:text-[24px] leading-[1.35] md:leading-[122%] tracking-[-0.02em] text-white/80 max-w-[538px] mb-8 sm:mb-10 whitespace-pre-line"
              dangerouslySetInnerHTML={{ __html: formatRichText(subtitle) }}
            />

            {/* Pop-up Submission Success Modal */}
            <SubmissionSuccessModal
              isOpen={isSubmitted}
              onClose={handleReset}
              onButtonClick={handleReset}
              badge={customForm?.badge || "Submission Confirmation"}
              title={customForm?.confirmation?.title || "Thank you for contacting Pixelogik."}
              message={customForm?.confirmation?.message || "We've received your enquiry. Our team will review your request and get back to you shortly."}
              footerNote={customForm?.subtitle || "Pixelogik Media & Advertising"}
              buttonText="Send Another Request"
            />

            {isLoadingSchema ? (
              /* Schema Loading State */
              <div className="flex flex-col items-center justify-center py-16 space-y-3 my-auto">
                <Loader2 size={30} className="animate-spin text-[#3e7286]" />
                <p className="text-[15px] sm:text-sm text-white/50 font-dm-sans font-light">
                  Loading form questions…
                </p>
              </div>
            ) : schema && activeStep ? (
              /* DYNAMIC GOOGLE FORM FIELDS */
              <form onSubmit={handleSubmit} noValidate className="flex flex-col space-y-4 sm:space-y-6">
                {/* Multi-step Header */}
                {schema.steps.length > 1 && (
                  <div className="pb-3 border-b border-white/10 flex items-center justify-between">
                    <div>
                      <span className="text-[11px] sm:text-[10px] font-semibold uppercase tracking-wider text-cyan-400">
                        Step {currentStepIndex + 1} of {schema.steps.length}
                      </span>
                      <h4 className="text-[17px] sm:text-base font-semibold text-white mt-0.5 font-schibsted-grotesk">
                        {activeStep.title || `Part ${currentStepIndex + 1}`}
                      </h4>
                    </div>
                    {activeStep.description && (
                      <p className="text-[12px] text-white/50 max-w-xs text-right hidden sm:block font-dm-sans font-light">
                        {activeStep.description}
                      </p>
                    )}
                  </div>
                )}

                {/* Form Error Banner */}
                {formError && (
                  <div className="flex items-center gap-2 p-3 rounded-[12px] bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs font-dm-sans animate-in fade-in">
                    <AlertCircle size={15} className="shrink-0 text-rose-400" />
                    <span>{formError}</span>
                  </div>
                )}

                {/* Render Dynamic Fields */}
                {activeStep.fields
                  .filter((field) => !isExcludedField(field))
                  .map((field) => {
                  const hasError = Boolean(touched[field.id] && errors[field.id]);
                  const val = dynamicValues[field.id];

                  return (
                    <div key={field.id} className="relative">
                      {/* 1. Single-Line Text / Email / Phone */}
                      {field.type === "text" && (
                        <div>
                          <label className="sr-only" htmlFor={`${id}-${field.id}`}>{field.title}</label>
                          {isPhoneField(field.title, field.description) ? (
                            <StoryPhoneField
                              id={`${id}-${field.id}`}
                              name={field.id}
                              value={val || ""}
                              hasError={hasError}
                              required={field.required}
                              placeholder="50 123 4567"
                              onChange={(phone) => handleDynamicChange(field.id, phone)}
                              onBlur={() => handleDynamicBlur(field)}
                            />
                          ) : (
                            <input 
                              id={`${id}-${field.id}`}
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
                              name={field.id}
                              value={val || ""}
                              onChange={(e: ChangeEvent<HTMLInputElement>) => handleDynamicChange(field.id, e.target.value)}
                              onBlur={() => handleDynamicBlur(field)}
                              placeholder={
                                isEmailField(field.title, field.description)
                                  ? "you@example.com"
                                  : isUrlField(field.title, field.description)
                                  ? "https://..."
                                  : field.title
                              } 
                              className={`w-full h-11 sm:h-[47px] bg-transparent border-b ${
                                hasError 
                                  ? 'border-rose-500/80 text-rose-100 placeholder:text-rose-300/50' 
                                  : 'border-white/[0.35] text-white placeholder:text-white/40 focus:border-white'
                              } focus:outline-none font-dm-sans font-light font-[300] placeholder:font-light placeholder:font-[300] text-[16px] sm:text-xl md:text-[22px] leading-[1.22] tracking-[-0.02em] transition-colors`}
                            />
                          )}
                        </div>
                      )}

                      {/* 2. Multi-Line Textarea (Paragraph) */}
                      {field.type === "paragraph" && (
                        <div>
                          <label className="sr-only" htmlFor={`${id}-${field.id}`}>{field.title}</label>
                          <textarea 
                            id={`${id}-${field.id}`}
                            rows={3}
                            name={field.id}
                            value={val || ""}
                            onChange={(e: ChangeEvent<HTMLTextAreaElement>) => handleDynamicChange(field.id, e.target.value)}
                            onBlur={() => handleDynamicBlur(field)}
                            placeholder={field.title} 
                            className={`w-full bg-transparent border-b ${
                              hasError 
                                ? 'border-rose-500/80 text-rose-100 placeholder:text-rose-300/50' 
                                : 'border-white/[0.35] text-white placeholder:text-white/40 focus:border-white'
                            } focus:outline-none font-dm-sans font-light font-[300] placeholder:font-light placeholder:font-[300] text-[16px] sm:text-xl md:text-[22px] leading-[1.22] tracking-[-0.02em] transition-colors py-2 resize-none min-h-[90px]`}
                          />
                        </div>
                      )}

                      {/* 3. Dropdown / Radio / Checkbox Choice Fields with 3D Animated Placeholder */}
                      {(field.type === "dropdown" || field.type === "radio" || field.type === "checkbox") && (
                        <StoryDropdownField
                          id={`${id}-${field.id}`}
                          field={field}
                          value={val || (field.type === "checkbox" ? [] : "")}
                          hasError={hasError}
                          onChange={(selected) => {
                            handleDynamicChange(field.id, selected);
                            setTouched((prev) => ({ ...prev, [field.id]: true }));
                          }}
                        />
                      )}

                      {/* 4. Date / Time */}
                      {(field.type === "date" || field.type === "time") && (
                        <div>
                          <label className="block text-[13px] text-white/60 mb-1 font-dm-sans font-light">{field.title}</label>
                          <input 
                            id={`${id}-${field.id}`}
                            type={field.type}
                            name={field.id}
                            value={val || ""}
                            onChange={(e: ChangeEvent<HTMLInputElement>) => handleDynamicChange(field.id, e.target.value)}
                            onBlur={() => handleDynamicBlur(field)}
                            className={`w-full h-11 sm:h-[47px] bg-transparent border-b ${
                              hasError 
                                ? 'border-rose-500/80 text-rose-100' 
                                : 'border-white/[0.35] text-white focus:border-white'
                            } focus:outline-none font-dm-sans font-light text-[16px] sm:text-xl md:text-[22px] transition-colors`}
                          />
                        </div>
                      )}

                      {/* Inline Error Message */}
                      {hasError && (
                        <p className="flex items-center gap-1.5 text-rose-400 text-xs sm:text-sm font-dm-sans font-light mt-1.5 animate-in fade-in duration-200">
                          <AlertCircle size={14} className="shrink-0" />
                          <span>{errors[field.id]}</span>
                        </p>
                      )}
                    </div>
                  );
                })}

                {/* Bottom Actions */}
                <div className="pt-3 sm:pt-4 flex items-center gap-4">
                  {currentStepIndex > 0 && (
                    <button
                      type="button"
                      onClick={() => setCurrentStepIndex((p) => p - 1)}
                      className="px-5 py-2.5 rounded-full border border-white/30 text-white text-[14px] font-dm-sans hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      Back
                    </button>
                  )}

                  <Button 
                    type="submit" 
                    disabled={isSubmitting || !isCurrentStepValid}
                    loading={isSubmitting}
                    variant="solid-light"
                    size="md"
                    className="!text-[#1E5A78] hover:!bg-neutral-100 shadow-lg w-[170px] sm:w-[197.11px] lg:w-[215px] lg:h-[50px] text-[15px] lg:text-[16px] disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none"
                    html={
                      schema.steps.length > 1 && currentStepIndex < schema.steps.length - 1
                        ? "Next Step →"
                        : btnText
                    }
                  />
                </div>
              </form>
            ) : (
              /* STANDARD FALLBACK INQUIRY FORM */
              <form onSubmit={handleSubmit} noValidate className="flex flex-col space-y-4 sm:space-y-6">
                {/* Full Name */}
                <div>
                  <label className="sr-only" htmlFor={`${id}-name`}>Full name</label>
                  <input 
                    id={`${id}-name`}
                    type="text" 
                    name="name"
                    value={fallbackName}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => {
                      setFallbackName(e.target.value);
                      if (touched.name) setErrors((prev) => ({ ...prev, name: !e.target.value.trim() ? "Full name is required." : "" }));
                    }}
                    onBlur={() => {
                      setTouched((prev) => ({ ...prev, name: true }));
                      setErrors((prev) => ({ ...prev, name: !fallbackName.trim() ? "Full name is required." : "" }));
                    }}
                    placeholder="Full name" 
                    className={`w-full h-11 sm:h-[47px] bg-transparent border-b ${
                      touched.name && errors.name ? 'border-rose-500/80 text-rose-100 placeholder:text-rose-300/50' : 'border-white/[0.35] text-white placeholder:text-white/40 focus:border-white'
                    } focus:outline-none font-dm-sans font-light font-[300] placeholder:font-light placeholder:font-[300] text-[16px] sm:text-xl md:text-[22px] leading-[1.22] tracking-[-0.02em] transition-colors`}
                  />
                  {touched.name && errors.name && (
                    <p className="flex items-center gap-1.5 text-rose-400 text-xs sm:text-sm font-dm-sans font-light mt-1.5 animate-in fade-in duration-200">
                      <AlertCircle size={14} className="shrink-0" />
                      <span>{errors.name}</span>
                    </p>
                  )}
                </div>

                {/* Email Address */}
                <div>
                  <label className="sr-only" htmlFor={`${id}-email`}>Email address</label>
                  <input 
                    id={`${id}-email`}
                    type="email" 
                    name="email"
                    value={fallbackEmail}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => {
                      setFallbackEmail(e.target.value);
                      if (touched.email) setErrors((prev) => ({ ...prev, email: validateFallbackEmail(e.target.value) }));
                    }}
                    onBlur={() => {
                      setTouched((prev) => ({ ...prev, email: true }));
                      setErrors((prev) => ({ ...prev, email: validateFallbackEmail(fallbackEmail) }));
                    }}
                    placeholder="Email address" 
                    className={`w-full h-11 sm:h-[47px] bg-transparent border-b ${
                      touched.email && errors.email ? 'border-rose-500/80 text-rose-100 placeholder:text-rose-300/50' : 'border-white/[0.35] text-white placeholder:text-white/40 focus:border-white'
                    } focus:outline-none font-dm-sans font-light font-[300] placeholder:font-light placeholder:font-[300] text-[16px] sm:text-xl md:text-[22px] leading-[1.22] tracking-[-0.02em] transition-colors`}
                  />
                  {touched.email && errors.email && (
                    <p className="flex items-center gap-1.5 text-rose-400 text-xs sm:text-sm font-dm-sans font-light mt-1.5 animate-in fade-in duration-200">
                      <AlertCircle size={14} className="shrink-0" />
                      <span>{errors.email}</span>
                    </p>
                  )}
                </div>

                {/* Phone Number */}
                <div>
                  <label className="sr-only" htmlFor={`${id}-phone`}>Phone number</label>
                  <StoryPhoneField
                    id={`${id}-phone`}
                    name="phone"
                    value={fallbackPhone}
                    hasError={Boolean(touched.phone && errors.phone)}
                    required={true}
                    placeholder="50 123 4567"
                    onChange={(fullPhone) => {
                      setFallbackPhone(fullPhone);
                      if (touched.phone) {
                        setErrors((prev) => ({ ...prev, phone: validateFallbackPhone(fullPhone) }));
                      }
                    }}
                    onBlur={() => {
                      setTouched((prev) => ({ ...prev, phone: true }));
                      setErrors((prev) => ({ ...prev, phone: validateFallbackPhone(fallbackPhone) }));
                    }}
                  />
                  {touched.phone && errors.phone && (
                    <p className="flex items-center gap-1.5 text-rose-400 text-xs sm:text-sm font-dm-sans font-light mt-1.5 animate-in fade-in duration-200">
                      <AlertCircle size={14} className="shrink-0" />
                      <span>{errors.phone}</span>
                    </p>
                  )}
                </div>

                {/* Service Dropdown */}
                <StoryDropdownField
                  id={`${id}-fallback-service`}
                  field={{
                    id: "service",
                    title: "Select your Service",
                    type: "dropdown",
                    options: DEFAULT_SERVICES_FALLBACK,
                    required: true
                  }}
                  value={fallbackService}
                  hasError={Boolean(touched.service && errors.service)}
                  onChange={(selected) => {
                    const valStr = Array.isArray(selected) ? selected.join(", ") : selected;
                    setFallbackService(valStr);
                    setTouched((prev) => ({ ...prev, service: true }));
                    setErrors((prev) => ({ ...prev, service: "" }));
                  }}
                />

                {touched.service && errors.service && (
                  <p className="flex items-center gap-1.5 text-rose-400 text-xs sm:text-sm font-dm-sans font-light -mt-2 animate-in fade-in duration-200">
                    <AlertCircle size={14} className="shrink-0" />
                    <span>{errors.service}</span>
                  </p>
                )}

                {/* Submit Button */}
                <div className="pt-3 sm:pt-4">
                  <Button 
                    type="submit" 
                    disabled={isSubmitting || !isFallbackValid}
                    loading={isSubmitting}
                    variant="solid-light"
                    size="md"
                    className="!text-[#1E5A78] hover:!bg-neutral-100 shadow-lg w-[170px] sm:w-[197.11px] lg:w-[215px] lg:h-[50px] text-[15px] lg:text-[16px] disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none"
                    html={btnText}
                  />
                  {status && (
                    <span role="status" className="block text-[15px] sm:text-sm text-[#b7d5e3] mt-4 font-dm-sans font-light">
                      {status}
                    </span>
                  )}
                </div>
              </form>
            )}
          </div>

          {/* Right Column - Mosaic Video Windows */}
          <div
            ref={videoBoxRef}
            className="w-full min-[960px]:w-[48%] xl:w-[48%] min-[960px]:max-w-[700px] xl:max-w-[760px] 2xl:max-w-[820px] min-[960px]:ml-auto relative overflow-hidden aspect-[4/3] sm:aspect-[16/10] min-[960px]:aspect-auto min-h-[260px] sm:min-h-[360px] min-[960px]:min-h-[500px] bg-[#111111] border border-[#111111] ring-1 ring-[#111111] pointer-events-none self-stretch"
          >
            {/* Background Video */}
            <div className="absolute inset-0 w-full h-full overflow-hidden bg-neutral-950">
              {/* Extracted first frame shown instantly, before the video starts loading, so there is never a black box */}
              {data?.poster && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={data.poster}
                  alt={data?.posterAlt || ""}
                  className="absolute inset-0 w-full h-full object-cover z-0"
                  style={{ objectFit: "cover", objectPosition: "center" }}
                  loading="eager"
                />
              )}
              <DirectVideo
                src={shouldLoadVideo ? videoUrl : ""}
                poster={data?.poster || undefined}
                autoPlay={isVideoInView}
                className="relative z-[1]"
              />
            </div>
            
            {/* CSS Grid Divider Overlay for exact uniform dark spacing gaps */}
            <div className="absolute inset-0 w-full h-full pointer-events-none z-20">
              {/* Outer perimeter mask to seal edges against subpixel video bleed */}
              <div className="absolute inset-0 border-[2px] border-[#111111] pointer-events-none z-30" />

              {/* Horizontal Divider Line 1 (between Row 1 & Row 2) */}
              <div 
                className="absolute -left-1 -right-1 h-[20px] bg-[#111111]" 
                style={{ top: "calc((100% - 40px) / 3)" }} 
              />
              {/* Horizontal Divider Line 2 (between Row 2 & Row 3) */}
              <div 
                className="absolute -left-1 -right-1 h-[20px] bg-[#111111]" 
                style={{ top: "calc(2 * (100% - 40px) / 3 + 20px)" }} 
              />
              {/* Vertical Divider Line 1 (Col 1 separator across Rows 2 & 3) */}
              <div 
                className="absolute -bottom-1 w-[20px] bg-[#111111]" 
                style={{ 
                  left: "calc((100% - 40px) / 3)", 
                  top: "calc((100% - 40px) / 3)" 
                }} 
              />
              {/* Vertical Divider Line 2 (Col 2/3 separator in Row 3 only) */}
              <div 
                className="absolute -bottom-1 w-[20px] bg-[#111111]" 
                style={{ 
                  left: "calc(2 * (100% - 40px) / 3 + 20px)", 
                  top: "calc(2 * (100% - 40px) / 3 + 20px)" 
                }} 
              />
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}

// Reusable Dark-Themed Dropdown Component with Hero 3D Placeholder Flip & Staggered Options
function StoryDropdownField({
  id,
  field,
  value,
  hasError,
  onChange,
}: {
  id: string;
  field: GoogleFormField;
  value: string | string[];
  hasError: boolean;
  onChange: (val: string | string[]) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [wordIndex, setWordIndex] = useState(0);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const isMulti = field.type === "checkbox";
  const selectedList = Array.isArray(value) ? value : value ? [String(value)] : [];
  const selectedDisplay = isMulti ? selectedList.join(", ") : (typeof value === "string" ? value : selectedList[0] || "");
  const hasSelection = isMulti ? selectedList.length > 0 : Boolean(selectedDisplay);

  const options = field.options && field.options.length > 0 ? field.options : DEFAULT_SERVICES_FALLBACK;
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
      <label className="sr-only" htmlFor={id}>{field.title}</label>
      <input type="hidden" name={field.id} value={isMulti ? selectedList.join(",") : selectedDisplay} />

      <div 
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full h-11 sm:h-[47px] bg-transparent border-b font-dm-sans font-light font-[300] text-[16px] sm:text-xl md:text-[22px] leading-[1.22] tracking-[-0.02em] cursor-pointer flex items-center justify-between transition-colors select-none ${
          hasError
            ? 'border-rose-500/80'
            : isOpen 
              ? 'border-white' 
              : 'border-white/[0.35]'
        }`}
      >
        {hasSelection ? (
          <span className="text-white font-light font-[300] truncate pr-2">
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
                  className={`col-start-1 row-start-1 text-left whitespace-nowrap text-white/40 font-light font-[300] ${transitionClass}`}
                  style={{ 
                    ...transformStyle, 
                    transformOrigin: "center center -16px", 
                    fontWeight: 300 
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
            <span className="px-2 py-0.5 rounded-full bg-cyan-950/80 border border-cyan-400/40 text-cyan-300 text-[11px] font-mono">
              {selectedList.length}
            </span>
          )}
          <ChevronDown 
            size={22} 
            className={`text-white/60 transition-transform duration-300 ${isOpen ? 'rotate-180 text-white' : ''}`} 
          />
        </div>
      </div>

      {/* Dropdown Options Menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="absolute bottom-full left-0 w-full mb-2 bg-[#141414]/95 backdrop-blur-xl border border-white/15 rounded-[16px] overflow-hidden z-50 shadow-[0_20px_50px_rgba(0,0,0,0.7)]"
          >
            <div 
              className="max-h-[260px] overflow-y-auto overflow-x-hidden py-2 custom-dropdown-scrollbar"
              style={{
                scrollbarWidth: "thin",
                scrollbarColor: "rgba(255, 255, 255, 0.25) transparent",
              }}
            >
              {options.map((option, index) => {
                const isSelected = isMulti ? selectedList.includes(option) : selectedDisplay === option;

                return (
                  <motion.div
                    key={option}
                    initial={{ opacity: 0, x: -8, y: 4 }}
                    animate={{ opacity: 1, x: 0, y: 0 }}
                    transition={{ 
                      delay: index * 0.02, 
                      duration: 0.2, 
                      ease: [0.16, 1, 0.3, 1] 
                    }}
                    onClick={() => handleOptionClick(option)}
                    className={`px-5 py-2.5 cursor-pointer transition-all duration-150 font-dm-sans font-light font-[300] text-[15.5px] sm:text-lg flex items-center justify-between group ${
                      isSelected 
                        ? 'bg-white/15 text-white font-normal' 
                        : 'text-white/75 hover:bg-white/10 hover:text-white hover:translate-x-1'
                    }`}
                  >
                    <span className="truncate pr-2">{option}</span>
                    {isSelected && (
                      <div className="flex items-center gap-1.5 shrink-0 text-cyan-400">
                        <Check size={16} strokeWidth={2.5} />
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

