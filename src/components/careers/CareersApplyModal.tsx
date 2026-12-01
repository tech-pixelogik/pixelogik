"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  X, CheckCircle2, ArrowRight, ArrowLeft, Loader2, Sparkles,
  User, Briefcase, FileText, Check, AlertCircle, Calendar,
  Globe, MapPin, Phone, Mail, Link as LinkIcon, Clock,
  Info, ChevronDown, ChevronUp
} from "lucide-react";
import { submitToGoogleSheet } from "@/lib/forms/googleSheets";
import CareersPhoneField from "./CareersPhoneField";
import { 
  getCustomFormSchema, 
  CustomFormSchema, 
  CustomFormField 
} from "@/lib/forms/customFormSchemas";
import {
  validateEmail,
  validatePhoneNumber,
  validateUrl,
  sanitizePhoneInput,
  isPhoneField,
} from "@/lib/forms/formValidation";

interface CareersApplyModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialRole?: string;
  googleFormUrl?: string;
  formId?: string;
  customSchema?: CustomFormSchema | null;
  dynamicForms?: CustomFormSchema[];
}

export default function CareersApplyModal({
  isOpen,
  onClose,
  initialRole = "Photographer & Videographer Recruitment",
  googleFormUrl,
  formId,
  customSchema,
  dynamicForms,
}: CareersApplyModalProps) {
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [schema, setSchema] = useState<CustomFormSchema | null>(null);
  const [showNotes, setShowNotes] = useState<boolean>(true);

  // Form field values keyed by field id
  const [formValues, setFormValues] = useState<Record<string, any>>({});
  // Custom 'Other' text input values keyed by field id
  const [customOtherValues, setCustomOtherValues] = useState<Record<string, string>>({});
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [touchedFields, setTouchedFields] = useState<Record<string, boolean>>({});
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Load custom form schema whenever modal opens
  useEffect(() => {
    if (!isOpen) return;

    let matchedSchema: CustomFormSchema | null = null;
    if (customSchema) {
      matchedSchema = customSchema;
    } else {
      matchedSchema = getCustomFormSchema(initialRole || googleFormUrl, formId, dynamicForms);
    }
    setSchema(matchedSchema);
    setCurrentStep(1);
    setValidationError(null);
    setFieldErrors({});
    setTouchedFields({});
    setIsSuccess(false);
    setShowNotes(true);

    if (matchedSchema) {
      const defaults: Record<string, any> = {};
      const others: Record<string, string> = {};

      matchedSchema.sections.forEach((section) => {
        section.fields.forEach((f) => {
          if (f.id === "primaryRole") {
            const lowerRole = (initialRole || "").toLowerCase();
            const matchingOpt = (f.options || []).find((opt) =>
              lowerRole.includes(opt.toLowerCase())
            );

            if (f.type === "checkbox") {
              defaults[f.id] = matchingOpt ? [matchingOpt] : [];
            } else {
              defaults[f.id] = matchingOpt || "";
            }
          } else if (f.type === "checkbox") {
            defaults[f.id] = [];
          } else {
            defaults[f.id] = "";
          }
        });
      });

      setFormValues(defaults);
      setCustomOtherValues(others);
    }
  }, [isOpen, initialRole, googleFormUrl, formId, customSchema, dynamicForms]);

  // Lock body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  // Esc key listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleResetAndClose();
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const handleResetAndClose = () => {
    setCurrentStep(1);
    setIsSuccess(false);
    setIsSubmitting(false);
    setValidationError(null);
    setFieldErrors({});
    setTouchedFields({});
    setFormValues({});
    setCustomOtherValues({});
    onClose();
  };

  const validateField = (field: CustomFormField, val: any): string => {
    if (field.required) {
      if (val === undefined || val === null) {
        return "This field is required.";
      }
      if (typeof val === "string" && val.trim() === "") {
        return "This field is required.";
      }
      if (Array.isArray(val) && val.length === 0) {
        return "Please select at least one option.";
      }
    }

    if (val && typeof val === "string" && val.trim() !== "") {
      const trimmed = val.trim();

      // Email validation
      if (field.type === "email" || field.id === "email") {
        const emailRes = validateEmail(trimmed, field.required);
        if (!emailRes.isValid) return emailRes.error;
      }

      // Phone validation
      if (field.type === "tel" || field.id === "phone") {
        const phoneRes = validatePhoneNumber(trimmed, field.required);
        if (!phoneRes.isValid) return phoneRes.error;
      }

      // URL validation for CV/Portfolio
      if (field.type === "url" || field.id === "cvLink" || field.id === "portfolioLink") {
        const urlRes = validateUrl(trimmed, field.required);
        if (!urlRes.isValid) return urlRes.error;
      }
    }

    // Check if 'Other' was selected and requires input
    if (val === "__other__") {
      const otherVal = customOtherValues[field.id];
      if (!otherVal || !otherVal.trim()) {
        return "Please specify your details for 'Other'.";
      }
      if (field.id === "whatsapp") {
        const phoneRes = validatePhoneNumber(otherVal.trim());
        if (!phoneRes.isValid) return phoneRes.error;
      }
    }

    if (Array.isArray(val) && val.includes("__other__")) {
      const otherVal = customOtherValues[field.id];
      if (!otherVal || !otherVal.trim()) {
        return "Please specify your details for 'Other'.";
      }
    }

    return "";
  };

  const isFieldComplete = (field: CustomFormField): boolean => {
    const val = formValues[field.id];
    const otherVal = customOtherValues[field.id];

    if (!field.required) {
      if (val === undefined || val === null || val === "") return true;
      if (typeof val === "string" && val.trim() === "") return true;
      if (Array.isArray(val) && val.length === 0) return true;
      if (val === "__other__") {
        if (!otherVal || !otherVal.trim()) return false;
        if (field.id === "whatsapp" || field.type === "tel") {
          return validatePhoneNumber(otherVal.trim()).isValid;
        }
        return true;
      }
      if (Array.isArray(val) && val.includes("__other__")) {
        if (!otherVal || !otherVal.trim()) return false;
      }
      return validateField(field, val) === "";
    }

    // Required field:
    if (val === undefined || val === null) return false;

    if (field.type === "checkbox" || Array.isArray(val)) {
      if (!Array.isArray(val) || val.length === 0) return false;
      if (val.includes("__other__")) {
        if (!otherVal || !otherVal.trim()) return false;
      }
      return true;
    }

    if (typeof val === "string") {
      const trimmed = val.trim();
      if (!trimmed) return false;
      if (val === "__other__") {
        if (!otherVal || !otherVal.trim()) return false;
        if (field.id === "whatsapp" || field.type === "tel") {
          return validatePhoneNumber(otherVal.trim()).isValid;
        }
        return true;
      }
      return validateField(field, val) === "";
    }

    return true;
  };



  const totalSteps = schema?.sections?.length || 1;
  const currentSection = schema?.sections?.[currentStep - 1];

  const isCurrentStepValid = useMemo(() => {
    if (!currentSection || !currentSection.fields) return true;
    return currentSection.fields.every((field) => isFieldComplete(field));
  }, [currentSection, formValues, customOtherValues]);

  const updateFieldValue = (fieldId: string, val: any) => {
    let finalVal = val;
    if (fieldId === "phone" && typeof val === "string") {
      finalVal = sanitizePhoneInput(val);
    }
    setFormValues((prev) => ({ ...prev, [fieldId]: finalVal }));
    if (validationError) setValidationError(null);

    if (touchedFields[fieldId] && schema) {
      const field = schema.sections.flatMap((s) => s.fields).find((f) => f.id === fieldId);
      if (field) {
        setFieldErrors((prev) => ({ ...prev, [fieldId]: validateField(field, finalVal) }));
      }
    }
  };

  const updateOtherValue = (fieldId: string, text: string) => {
    let cleanText = text;
    if (fieldId === "whatsapp") {
      cleanText = sanitizePhoneInput(text);
    }
    setCustomOtherValues((prev) => ({ ...prev, [fieldId]: cleanText }));
    if (validationError) setValidationError(null);

    if (touchedFields[fieldId] && schema) {
      const field = schema.sections.flatMap((s) => s.fields).find((f) => f.id === fieldId);
      if (field) {
        setFieldErrors((prev) => ({ ...prev, [fieldId]: validateField(field, formValues[fieldId]) }));
      }
    }
  };

  const toggleCheckboxValue = (fieldId: string, opt: string) => {
    const currentList: string[] = Array.isArray(formValues[fieldId]) ? formValues[fieldId] : [];
    const updated = currentList.includes(opt)
      ? currentList.filter((item) => item !== opt)
      : [...currentList, opt];
    setFormValues((prev) => ({ ...prev, [fieldId]: updated }));
    if (validationError) setValidationError(null);
    if (touchedFields[fieldId] && schema) {
      const field = schema.sections.flatMap((s) => s.fields).find((f) => f.id === fieldId);
      if (field) {
        setFieldErrors((prev) => ({ ...prev, [fieldId]: validateField(field, updated) }));
      }
    }
  };

  const handleFieldBlur = (field: CustomFormField) => {
    setTouchedFields((prev) => ({ ...prev, [field.id]: true }));
    setFieldErrors((prev) => ({ ...prev, [field.id]: validateField(field, formValues[field.id]) }));
  };



  const validateStep = (stepIdx: number): boolean => {
    if (!schema || !schema.sections[stepIdx]) return true;

    const stepFields = schema.sections[stepIdx].fields;
    const newErrors: Record<string, string> = {};
    const newTouched: Record<string, boolean> = { ...touchedFields };
    let firstErrorMsg: string | null = null;

    for (const field of stepFields) {
      newTouched[field.id] = true;
      const errorMsg = validateField(field, formValues[field.id]);
      if (errorMsg) {
        newErrors[field.id] = errorMsg;
        if (!firstErrorMsg) {
          firstErrorMsg = `${field.label.replace(/^\d+\.\s*/, "")}: ${errorMsg}`;
        }
      }
    }

    setTouchedFields(newTouched);
    setFieldErrors(newErrors);

    if (firstErrorMsg) {
      setValidationError(firstErrorMsg);
      return false;
    }

    setValidationError(null);
    return true;
  };

  const handleNext = () => {
    if (!validateStep(currentStep - 1)) {
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTo({ top: 0, behavior: "smooth" });
      }
      return;
    }
    setValidationError(null);
    setCurrentStep((prev) => Math.min(prev + 1, totalSteps));
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleBack = () => {
    setValidationError(null);
    setCurrentStep((prev) => Math.max(prev - 1, 1));
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleJumpToStep = (targetStep: number) => {
    if (targetStep >= currentStep) return;
    setValidationError(null);
    setCurrentStep(targetStep);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep(currentStep - 1)) {
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTo({ top: 0, behavior: "smooth" });
      }
      return;
    }

    if (!schema) {
      setValidationError("Form configuration is missing.");
      return;
    }

    setIsSubmitting(true);
    setValidationError(null);

    // Map all field values to clean, readable sheet column headers
    const payloadFields: Record<string, any> = {};

    schema.sections.forEach((section) => {
      section.fields.forEach((field) => {
        let val = formValues[field.id];

        if (val === "__other__") {
          val = (customOtherValues[field.id] || "").trim();
        } else if (field.id === "whatsapp" && val === "Same as Phone Number") {
          val = `Same as Phone (${formValues["phone"] || ""})`;
        } else if (Array.isArray(val)) {
          val = val
            .map((item: string) => (item === "__other__" ? (customOtherValues[field.id] || "Other").trim() : item))
            .filter(Boolean)
            .join(", ");
        }

        payloadFields[field.sheetColumn] = val !== undefined ? val : "";
      });
    });

    try {
      const res = await submitToGoogleSheet({
        sheetName: schema.sheetName,
        fields: payloadFields,
      });

      setIsSubmitting(false);
      if (res.success) {
        setIsSuccess(true);
        scrollContainerRef.current?.scrollTo({ top: 0 });
      } else {
        setValidationError(res.error || "Failed to submit application. Please try again.");
      }
    } catch (err: any) {
      console.error("Submission failed:", err);
      setIsSubmitting(false);
      setValidationError(err?.message || "An unexpected error occurred. Please try again.");
    }
  };

  const getFieldIcon = (field: CustomFormField) => {
    const id = field.id.toLowerCase();
    if (id.includes("name")) return <User size={16} className="text-[#267298]" />;
    if (id.includes("email")) return <Mail size={16} className="text-[#267298]" />;
    if (id.includes("phone") || id.includes("whatsapp")) return <Phone size={16} className="text-[#267298]" />;
    if (id.includes("dob") || field.type === "date") return <Calendar size={16} className="text-[#267298]" />;
    if (id.includes("nationality") || id.includes("country")) return <Globe size={16} className="text-[#267298]" />;
    if (id.includes("location") || id.includes("city")) return <MapPin size={16} className="text-[#267298]" />;
    if (id.includes("salary") || id.includes("aed")) return null;
    if (id.includes("link") || field.type === "url") return <LinkIcon size={16} className="text-[#267298]" />;
    if (id.includes("experience") || id.includes("availability") || id.includes("hours")) return <Clock size={16} className="text-[#267298]" />;
    if (id.includes("role")) return <Briefcase size={16} className="text-[#267298]" />;
    return <FileText size={16} className="text-[#267298]" />;
  };

  const progressPercent = totalSteps > 0 ? Math.round((currentStep / totalSteps) * 100) : 0;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[99999] flex items-end sm:items-center justify-center p-0 sm:p-4 md:p-6 overflow-hidden overscroll-none touch-none select-none sm:select-auto">
          {/* Backdrop with Blur */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={handleResetAndClose}
            className="fixed inset-0 bg-black/65 backdrop-blur-md"
          />

          {/* Modal Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 20 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full h-[100dvh] sm:h-auto sm:max-h-[90vh] sm:max-w-2xl md:max-w-3xl lg:max-w-[780px] bg-white rounded-t-2xl sm:rounded-2xl md:rounded-3xl shadow-[0_25px_60px_-15px_rgba(0,0,0,0.3)] border-0 sm:border sm:border-zinc-200/80 z-10 flex flex-col overflow-hidden overscroll-contain max-h-[100dvh]"
          >
            {/* Modal Header */}
            <div className={`px-5 py-4 sm:px-8 sm:pt-6 sm:pb-4 bg-white/95 backdrop-blur-sm shrink-0 pt-[max(1rem,env(safe-area-inset-top))] ${isSuccess ? "" : "border-b border-zinc-100"}`}>
              <div className={`flex items-start gap-3 ${isSuccess ? "justify-end" : "justify-between"}`}>
                {!isSuccess && (
                <div className="min-w-0 flex-1">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#267298]/10 text-[#267298] text-[11px] font-bold uppercase tracking-wider mb-1">
                    <Sparkles size={12} className="shrink-0 text-[#267298]" />
                    <span className="truncate">{schema?.badge || "HIRING APPLICATION FORM"}</span>
                  </div>
                  <h3 className="text-[18px] sm:text-2xl font-schibsted-grotesk font-bold text-zinc-900 leading-snug break-words">
                    {schema?.formTitle || initialRole}
                  </h3>
                  {schema?.subtitle && (
                    <p className="text-[13px] sm:text-xs text-zinc-500 font-medium">
                      {schema.subtitle}
                    </p>
                  )}
                </div>
                )}

                <button
                  type="button"
                  onClick={handleResetAndClose}
                  className="w-9 h-9 rounded-xl bg-zinc-100/80 hover:bg-zinc-200 text-zinc-500 hover:text-zinc-900 transition-all flex items-center justify-center shrink-0 cursor-pointer active:scale-95"
                  aria-label="Close modal"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Progress Stepper */}
              {!isSuccess && schema && totalSteps > 1 && (
                <div className="mt-4 pt-3 border-t border-zinc-100">
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="px-2 py-0.5 rounded-md bg-[#267298] text-white text-[12px] sm:text-[11px] font-bold shrink-0 shadow-xs">
                        Section {currentStep} of {totalSteps}
                      </span>
                      <span className="text-[13px] sm:text-sm font-semibold text-zinc-800 truncate">
                        {currentSection?.title}
                      </span>
                    </div>
                    <span className="text-[12px] sm:text-xs font-semibold text-[#267298] bg-[#267298]/10 px-2 py-0.5 rounded-full shrink-0">
                      {progressPercent}%
                    </span>
                  </div>

                  {/* Segmented Progress Bar */}
                  <div 
                    className="grid gap-1.5 w-full"
                    style={{ gridTemplateColumns: `repeat(${totalSteps}, minmax(0, 1fr))` }}
                  >
                    {Array.from({ length: totalSteps }).map((_, idx) => {
                      const stepNumber = idx + 1;
                      const isCompleted = stepNumber < currentStep;
                      const isActive = stepNumber === currentStep;
                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={!isCompleted}
                          onClick={() => handleJumpToStep(stepNumber)}
                          className={`h-2 rounded-full transition-all duration-300 relative group ${
                            isCompleted
                              ? "bg-[#267298] cursor-pointer hover:brightness-110"
                              : isActive
                              ? "bg-[#267298] shadow-xs"
                              : "bg-zinc-100"
                          }`}
                          title={`Section ${stepNumber}: ${schema.sections[idx]?.title || ""}`}
                          aria-label={`Go to section ${stepNumber}`}
                        >
                          {isActive && (
                            <span className="absolute inset-0 rounded-full bg-[#267298] animate-pulse opacity-40" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Body / Scrollable Content */}
            <div
              ref={scrollContainerRef}
              className="px-5 py-5 sm:px-8 sm:py-6 overflow-y-auto overflow-x-hidden font-dm-sans flex-1 min-h-0 overscroll-contain touch-pan-y [scrollbar-width:thin] [scrollbar-color:theme(colors.zinc.300)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-zinc-300 hover:[&::-webkit-scrollbar-thumb]:bg-zinc-400 [&::-webkit-scrollbar-track]:bg-transparent"
              style={{ WebkitOverflowScrolling: "touch" }}
            >
              {isSuccess ? (
                /* Inline success state rendered within the white modal body */
                <div className="py-6 sm:py-10 text-center flex flex-col items-center animate-in fade-in zoom-in-95 duration-300">
                  {/* Success Badge Icon matching Pixelogik Blue DNA */}
                  <div className="relative mb-5 sm:mb-6 flex items-center justify-center">
                    <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-[#267298]/10 border border-[#267298]/25 flex items-center justify-center shadow-[0_0_25px_rgba(38,114,152,0.18)]">
                      <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#267298] flex items-center justify-center">
                        <Check className="w-4 h-4 sm:w-5 sm:h-5 text-white stroke-[2.8]" />
                      </div>
                    </div>
                  </div>

                  {/* Heading */}
                  <h3 className="font-schibsted-grotesk font-bold text-2xl sm:text-[27px] md:text-[29px] text-zinc-900 tracking-[-0.02em] leading-snug mb-3 max-w-[460px]">
                    {schema?.confirmation.title || "Thank you for applying to Pixelogik."}
                  </h3>

                  {/* Body Description */}
                  <div className="font-dm-sans text-[14.5px] sm:text-[15.5px] text-zinc-600 font-normal leading-[1.6] max-w-[480px] mb-6 whitespace-pre-line">
                    {schema?.confirmation.message ||
                      "Our recruitment team will review your application and portfolio. Shortlisted candidates will be contacted for the next steps.\n\nFor any communication or queries, feel free to reach out to us at careers@pixelogik.ae or connect with us through our social media handles."}
                  </div>

                  {/* Footer Organization Note */}
                  <p className="text-[12.5px] sm:text-[13px] text-zinc-500 font-dm-sans font-medium mb-7 tracking-wide">
                    Pixelogik Media & Advertising
                  </p>

                  {/* Action Pill Button */}
                  <button
                    type="button"
                    onClick={handleResetAndClose}
                    className="w-full sm:w-auto min-w-[210px] px-8 py-3.5 rounded-full bg-[#267298] hover:bg-[#1a4f6a] text-white font-dm-sans font-semibold text-[14px] sm:text-[15px] tracking-tight transition-all duration-200 shadow-md shadow-[#267298]/20 hover:shadow-lg hover:shadow-[#267298]/25 active:scale-95 cursor-pointer"
                  >
                    Done & Close
                  </button>
                </div>
              ) : currentSection ? (
                <form
                  onSubmit={currentStep === totalSteps ? handleSubmit : (e) => { e.preventDefault(); handleNext(); }}
                  className="space-y-6 pb-6"
                >
                  {/* Step 1: Collapsible Important Notes Box */}
                  {currentStep === 1 && schema?.importantNotes && schema.importantNotes.length > 0 && (
                    <div className="bg-[#267298]/5 border border-[#267298]/20 rounded-2xl overflow-hidden transition-all shadow-2xs">
                      <button
                        type="button"
                        onClick={() => setShowNotes(!showNotes)}
                        className="w-full px-4 py-3 flex items-center justify-between text-left cursor-pointer hover:bg-[#267298]/10 transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          <Info size={16} className="text-[#267298] shrink-0" />
                          <span className="text-[13px] sm:text-sm font-bold text-[#267298]">
                            Please Read Carefully Before Filling In Your Details
                          </span>
                        </div>
                        {showNotes ? (
                          <ChevronUp size={16} className="text-[#267298]" />
                        ) : (
                          <ChevronDown size={16} className="text-[#267298]" />
                        )}
                      </button>

                      {showNotes && (
                        <div className="px-4 pb-4 pt-1 border-t border-[#267298]/10 text-[12px] sm:text-[13px] text-zinc-700 space-y-1.5 leading-relaxed">
                          <div className="font-semibold text-zinc-900 pb-1">Important Notes:</div>
                          <ul className="list-disc pl-4 space-y-1 text-zinc-600">
                            {schema.importantNotes.map((note, idx) => (
                              <li key={idx}>
                                {note.startsWith("Job Location:") || note.startsWith("Employment Type:") ? (
                                  <strong>{note}</strong>
                                ) : (
                                  note
                                )}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Section Title Header */}
                  <div className="border-b border-zinc-100 pb-3">
                    <h4 className="text-[16px] sm:text-xl font-bold font-schibsted-grotesk text-zinc-900">
                      SECTION {currentStep} — {currentSection.title}
                    </h4>
                    {currentSection.description && (
                      <p className="text-[13px] sm:text-sm text-zinc-500 mt-1 leading-relaxed">
                        {currentSection.description}
                      </p>
                    )}
                  </div>

                  {/* Validation Alert */}
                  {validationError && (
                    <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2.5 text-[13px] sm:text-sm text-red-700 font-medium animate-in fade-in duration-200">
                      <AlertCircle size={16} className="shrink-0 text-red-500" />
                      <span>{validationError}</span>
                    </div>
                  )}

                  {/* Section Fields */}
                  <div className="space-y-5">
                    {currentSection.fields.map((field) => {
                      const val = formValues[field.id];
                      const isOtherSelected = val === "__other__";

                      return (
                        <div key={field.id} className="space-y-1.5">
                          <label className="block text-[13px] font-semibold uppercase tracking-wider text-zinc-700">
                            {field.label}{" "}
                            {field.required && <span className="text-red-500 font-bold">*</span>}
                          </label>

                          {field.description && (
                            <p className="text-[12px] sm:text-xs text-zinc-500 italic mb-1 leading-snug">
                              {field.description}
                            </p>
                          )}

                          {/* 1. Text / Email / Tel / URL */}
                          {(field.type === "text" || field.type === "email" || field.type === "tel" || field.type === "url") && (
                            field.type === "tel" || field.id === "phone" || isPhoneField(field.label, field.description || "") ? (
                              <CareersPhoneField
                                id={`careers-${field.id}`}
                                name={field.id}
                                value={val || ""}
                                hasError={Boolean(fieldErrors[field.id])}
                                required={field.required}
                                placeholder="50 123 4567"
                                onChange={(phoneVal) => updateFieldValue(field.id, phoneVal)}
                                onBlur={() => handleFieldBlur(field)}
                              />
                            ) : (
                              <div className="relative">
                                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                                  {getFieldIcon(field)}
                                </div>
                                <input
                                  type={field.type}
                                  inputMode={
                                    field.type === "email"
                                      ? "email"
                                      : field.type === "url"
                                      ? "url"
                                      : "text"
                                  }
                                  value={val || ""}
                                  onChange={(e) => updateFieldValue(field.id, e.target.value)}
                                  onBlur={() => handleFieldBlur(field)}
                                  placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}...`}
                                  className={`w-full ${getFieldIcon(field) ? "pl-10" : "px-4"} pr-4 py-2.5 sm:py-3 min-h-[46px] rounded-xl text-base sm:text-sm font-medium transition-all shadow-2xs appearance-none [-webkit-appearance:none] ${
                                    fieldErrors[field.id]
                                      ? "bg-red-50/40 border border-red-400 text-zinc-900 focus:bg-white focus:outline-none focus:border-red-500 focus:ring-4 focus:ring-red-500/15"
                                      : "bg-zinc-50/80 hover:bg-zinc-50 border border-zinc-200 text-zinc-900 focus:bg-white focus:outline-none focus:border-[#267298] focus:ring-4 focus:ring-[#267298]/10"
                                  } placeholder:text-zinc-400`}
                                />
                              </div>
                            )
                          )}

                          {/* 2. Date Input */}
                          {field.type === "date" && (
                            <div className="relative">
                              <div className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                                <Calendar size={16} className="text-[#267298]" />
                              </div>
                              <input
                                type="date"
                                value={val || ""}
                                onChange={(e) => updateFieldValue(field.id, e.target.value)}
                                onBlur={() => handleFieldBlur(field)}
                                className={`w-full pl-10 pr-4 py-2.5 sm:py-3 min-h-[46px] rounded-xl text-base sm:text-sm font-medium transition-all shadow-2xs cursor-pointer appearance-none [-webkit-appearance:none] text-left ${
                                  fieldErrors[field.id]
                                    ? "bg-red-50/40 border border-red-400 text-zinc-900 focus:bg-white focus:outline-none focus:border-red-500 focus:ring-4 focus:ring-red-500/15"
                                    : "bg-zinc-50/80 hover:bg-zinc-50 border border-zinc-200 text-zinc-900 focus:bg-white focus:outline-none focus:border-[#267298] focus:ring-4 focus:ring-[#267298]/10"
                                }`}
                              />
                            </div>
                          )}

                          {/* 3. Paragraph / Textarea */}
                          {field.type === "paragraph" && (
                            <textarea
                              rows={3}
                              value={val || ""}
                              onChange={(e) => updateFieldValue(field.id, e.target.value)}
                              onBlur={() => handleFieldBlur(field)}
                              placeholder={field.placeholder || "Enter details..."}
                              className={`w-full px-4 py-2.5 sm:py-3 rounded-xl text-base sm:text-sm font-medium transition-all resize-none leading-relaxed min-h-[96px] shadow-2xs appearance-none [-webkit-appearance:none] ${
                                fieldErrors[field.id]
                                  ? "bg-red-50/40 border border-red-400 text-zinc-900 focus:bg-white focus:outline-none focus:border-red-500 focus:ring-4 focus:ring-red-500/15"
                                  : "bg-zinc-50/80 hover:bg-zinc-50 border border-zinc-200 text-zinc-900 focus:bg-white focus:outline-none focus:border-[#267298] focus:ring-4 focus:ring-[#267298]/10"
                              } placeholder:text-zinc-400`}
                            />
                          )}

                          {/* 4. Dropdown Select */}
                          {field.type === "dropdown" && (
                            <div className="space-y-2">
                              <div className="relative">
                                <select
                                  value={val || ""}
                                  onChange={(e) => updateFieldValue(field.id, e.target.value)}
                                  onBlur={() => handleFieldBlur(field)}
                                  className={`w-full px-4 py-2.5 sm:py-3 pr-10 rounded-xl text-base sm:text-sm font-medium transition-all shadow-2xs appearance-none cursor-pointer ${
                                    fieldErrors[field.id]
                                      ? "bg-red-50/40 border border-red-400 text-zinc-900 focus:bg-white focus:outline-none focus:border-red-500 focus:ring-4 focus:ring-red-500/15"
                                      : "bg-zinc-50/80 hover:bg-zinc-50 border border-zinc-200 text-zinc-900 focus:bg-white focus:outline-none focus:border-[#267298] focus:ring-4 focus:ring-[#267298]/10"
                                  }`}
                                >
                                  <option value="">
                                    {field.placeholder || "Select an option..."}
                                  </option>
                                  {(field.options || []).map((opt) => (
                                    <option key={opt} value={opt}>
                                      {opt}
                                    </option>
                                  ))}
                                  {field.hasOther && (
                                    <option value="__other__">
                                      {field.otherLabel || "Other (specify below)"}
                                    </option>
                                  )}
                                </select>
                                <ChevronDown
                                  size={16}
                                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
                                />
                              </div>

                              {field.hasOther && val === "__other__" && (
                                <div className="pt-1 animate-in fade-in duration-150">
                                  <input
                                    type="text"
                                    value={customOtherValues[field.id] || ""}
                                    onChange={(e) => updateOtherValue(field.id, e.target.value)}
                                    onBlur={() => handleFieldBlur(field)}
                                    placeholder="Please specify your response..."
                                    className="w-full px-4 py-2 sm:py-2.5 rounded-xl text-base sm:text-sm bg-white border border-[#267298] focus:ring-2 focus:ring-[#267298]/20 focus:outline-none"
                                  />
                                </div>
                              )}
                            </div>
                          )}

                          {/* 4. Radio Group */}
                          {field.type === "radio" && (
                            <div className="space-y-2 pt-1">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                {(field.options || []).map((opt) => {
                                  const isSelected = val === opt;
                                  return (
                                    <button
                                      key={opt}
                                      type="button"
                                      onClick={() => updateFieldValue(field.id, isSelected && !field.required ? "" : opt)}
                                      className={`p-3 sm:p-3.5 rounded-xl border text-left text-[14px] sm:text-sm font-medium transition-all flex items-center gap-3 cursor-pointer min-h-[48px] w-full select-none ${
                                        isSelected
                                          ? "bg-[#267298]/10 border-[#267298] text-[#267298] shadow-sm ring-1 ring-[#267298]"
                                          : fieldErrors[field.id]
                                          ? "bg-red-50/20 border-red-300 text-zinc-700 hover:border-red-400 hover:bg-red-50/40"
                                          : "bg-white border-zinc-200 text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50/80 active:bg-zinc-100 shadow-2xs"
                                      }`}
                                    >
                                      <div
                                        className={`w-4.5 h-4.5 rounded-full border flex items-center justify-center shrink-0 ${
                                          isSelected
                                            ? "border-[#267298] bg-[#267298]"
                                            : "border-zinc-300 bg-white"
                                        }`}
                                      >
                                        {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                                      </div>
                                      <span className="leading-snug break-words flex-1">{opt}</span>
                                    </button>
                                  );
                                })}

                                {/* Other Option */}
                                {field.hasOther && (
                                  <button
                                    type="button"
                                    onClick={() => updateFieldValue(field.id, isOtherSelected && !field.required ? "" : "__other__")}
                                    className={`p-3 sm:p-3.5 rounded-xl border text-left text-[14px] sm:text-sm font-medium transition-all flex items-center gap-3 cursor-pointer min-h-[48px] w-full select-none ${
                                      isOtherSelected
                                        ? "bg-[#267298]/10 border-[#267298] text-[#267298] shadow-sm ring-1 ring-[#267298]"
                                        : fieldErrors[field.id] && !isOtherSelected
                                        ? "bg-red-50/20 border-red-300 text-zinc-700 hover:border-red-400 hover:bg-red-50/40"
                                        : "bg-white border-zinc-200 text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50/80 active:bg-zinc-100 shadow-2xs"
                                    }`}
                                  >
                                    <div
                                      className={`w-4.5 h-4.5 rounded-full border flex items-center justify-center shrink-0 ${
                                        isOtherSelected
                                          ? "border-[#267298] bg-[#267298]"
                                          : "border-zinc-300 bg-white"
                                      }`}
                                    >
                                      {isOtherSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                                    </div>
                                    <span className="leading-snug break-words flex-1">
                                      {field.otherLabel || "Other (Specify)"}
                                    </span>
                                  </button>
                                )}
                              </div>

                              {/* Input for Other */}
                              {field.hasOther && isOtherSelected && (
                                <motion.div
                                  initial={{ opacity: 0, y: -4 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  className="pt-1.5"
                                >
                                  <div className="relative">
                                    {field.id === "whatsapp" ? (
                                      <CareersPhoneField
                                        id={`careers-other-${field.id}`}
                                        name={field.id}
                                        value={customOtherValues[field.id] || ""}
                                        hasError={Boolean(fieldErrors[field.id])}
                                        required={false}
                                        placeholder="50 123 4567"
                                        onChange={(phoneVal) => updateOtherValue(field.id, phoneVal)}
                                        onBlur={() => handleFieldBlur(field)}
                                      />
                                    ) : (
                                      <>
                                        <div className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                                          {getFieldIcon(field)}
                                        </div>
                                        <input
                                          type="text"
                                          value={customOtherValues[field.id] || ""}
                                          onChange={(e) => updateOtherValue(field.id, e.target.value)}
                                          onBlur={() => handleFieldBlur(field)}
                                          placeholder="Please specify number or details..."
                                          autoFocus
                                          className={`w-full ${getFieldIcon(field) ? "pl-10" : "px-4"} pr-4 py-2.5 sm:py-3 min-h-[46px] rounded-xl text-base sm:text-sm font-medium text-zinc-900 shadow-sm appearance-none [-webkit-appearance:none] ${
                                            fieldErrors[field.id]
                                              ? "bg-red-50/40 border border-red-400 focus:outline-none focus:ring-4 focus:ring-red-500/15"
                                              : "bg-white border border-[#267298] focus:outline-none focus:ring-4 focus:ring-[#267298]/15"
                                          }`}
                                        />
                                      </>
                                    )}
                                  </div>
                                </motion.div>
                              )}
                            </div>
                          )}

                          {/* 5. Checkbox Group (Multi-Select) */}
                          {field.type === "checkbox" && (
                            <div className="space-y-2 pt-1">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                {(field.options || []).map((opt) => {
                                  const selectedList: string[] = Array.isArray(val) ? val : [];
                                  const isSelected = selectedList.includes(opt);
                                  return (
                                    <button
                                      key={opt}
                                      type="button"
                                      onClick={() => toggleCheckboxValue(field.id, opt)}
                                      className={`p-3 sm:p-3.5 rounded-xl border text-left text-[14px] sm:text-sm font-medium transition-all flex items-center gap-3 cursor-pointer min-h-[48px] w-full select-none ${
                                        isSelected
                                          ? "bg-[#267298]/10 border-[#267298] text-[#267298] shadow-sm ring-1 ring-[#267298]"
                                          : fieldErrors[field.id]
                                          ? "bg-red-50/20 border-red-300 text-zinc-700 hover:border-red-400 hover:bg-red-50/40"
                                          : "bg-white border-zinc-200 text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50/80 active:bg-zinc-100 shadow-2xs"
                                      }`}
                                    >
                                      <div
                                        className={`w-4.5 h-4.5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                                          isSelected
                                            ? "border-[#267298] bg-[#267298] text-white"
                                            : "border-zinc-300 bg-white"
                                        }`}
                                      >
                                        {isSelected && <Check size={12} className="stroke-[3]" />}
                                      </div>
                                      <span className="leading-snug break-words flex-1">{opt}</span>
                                    </button>
                                  );
                                })}

                                {/* Other Option for Checkboxes */}
                                {field.hasOther && (
                                  <button
                                    type="button"
                                    onClick={() => toggleCheckboxValue(field.id, "__other__")}
                                    className={`p-3 sm:p-3.5 rounded-xl border text-left text-[14px] sm:text-sm font-medium transition-all flex items-center gap-3 cursor-pointer min-h-[48px] w-full select-none ${
                                      Array.isArray(val) && val.includes("__other__")
                                        ? "bg-[#267298]/10 border-[#267298] text-[#267298] shadow-sm ring-1 ring-[#267298]"
                                        : fieldErrors[field.id] && !(Array.isArray(val) && val.includes("__other__"))
                                        ? "bg-red-50/20 border-red-300 text-zinc-700 hover:border-red-400 hover:bg-red-50/40"
                                        : "bg-white border-zinc-200 text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50/80 active:bg-zinc-100 shadow-2xs"
                                    }`}
                                  >
                                    <div
                                      className={`w-4.5 h-4.5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                                        Array.isArray(val) && val.includes("__other__")
                                          ? "border-[#267298] bg-[#267298] text-white"
                                          : "border-zinc-300 bg-white"
                                      }`}
                                    >
                                      {Array.isArray(val) && val.includes("__other__") && <Check size={12} className="stroke-[3]" />}
                                    </div>
                                    <span className="leading-snug break-words flex-1">
                                      {field.otherLabel || "Other"}
                                    </span>
                                  </button>
                                )}
                              </div>

                              {/* Revealed input for Checkbox 'Other' */}
                              {field.hasOther && Array.isArray(val) && val.includes("__other__") && (
                                <motion.div
                                  initial={{ opacity: 0, y: -4 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  className="pt-1.5"
                                >
                                  <input
                                    type="text"
                                    value={customOtherValues[field.id] || ""}
                                    onChange={(e) => updateOtherValue(field.id, e.target.value)}
                                    onBlur={() => handleFieldBlur(field)}
                                    placeholder="Please specify other details..."
                                    autoFocus
                                    className={`w-full px-4 py-2.5 sm:py-3 min-h-[46px] rounded-xl text-base sm:text-sm font-medium text-zinc-900 shadow-sm appearance-none [-webkit-appearance:none] ${
                                      fieldErrors[field.id]
                                        ? "bg-red-50/40 border border-red-400 focus:outline-none focus:ring-4 focus:ring-red-500/15"
                                        : "bg-white border border-[#267298] focus:outline-none focus:ring-4 focus:ring-[#267298]/15"
                                    }`}
                                  />
                                </motion.div>
                              )}
                            </div>
                          )}

                          {/* Field Inline Error */}
                          {fieldErrors[field.id] && (
                            <p className="text-[12px] sm:text-xs font-semibold text-red-600 flex items-center gap-1.5 pt-0.5 animate-in fade-in duration-150">
                              <AlertCircle size={13} className="shrink-0 text-red-500" />
                              <span>{fieldErrors[field.id]}</span>
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </form>
              ) : null}
            </div>

            {/* Modal Footer Controls */}
            {!isSuccess && (
              <div className="px-5 sm:px-8 py-3.5 sm:py-4 bg-zinc-50/95 backdrop-blur-sm border-t border-zinc-100 flex items-center justify-between gap-3 shrink-0 shadow-[0_-4px_16px_rgba(0,0,0,0.02)] pb-[max(0.875rem,env(safe-area-inset-bottom))]">
                {currentStep > 1 ? (
                  <button
                    type="button"
                    onClick={handleBack}
                    disabled={isSubmitting}
                    className="inline-flex items-center justify-center gap-1.5 px-4 sm:px-5 py-2.5 rounded-xl border border-zinc-200 bg-white text-zinc-700 text-[13.5px] sm:text-sm font-semibold hover:bg-zinc-100 transition-all cursor-pointer active:scale-95 disabled:opacity-50 min-h-[44px] shadow-2xs"
                  >
                    <ArrowLeft size={16} />
                    <span>Previous</span>
                  </button>
                ) : (
                  <div />
                )}

                {currentStep < totalSteps ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    disabled={!isCurrentStepValid || isSubmitting}
                    className="inline-flex items-center justify-center gap-2 px-6 sm:px-7 py-2.5 rounded-xl bg-[#267298] hover:bg-[#1a4f6a] text-white text-[13.5px] sm:text-sm font-semibold transition-all shadow-md shadow-[#267298]/20 hover:shadow-lg hover:shadow-[#267298]/25 active:scale-95 cursor-pointer ml-auto min-h-[44px] disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none disabled:shadow-none"
                  >
                    <span>Next Section</span>
                    <ArrowRight size={16} />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={!isCurrentStepValid || isSubmitting}
                    className="inline-flex items-center justify-center gap-2 px-6 sm:px-7 py-2.5 rounded-xl bg-[#267298] hover:bg-[#1a4f6a] text-white text-[13.5px] sm:text-sm font-semibold transition-all shadow-md shadow-[#267298]/20 hover:shadow-lg hover:shadow-[#267298]/25 active:scale-95 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none disabled:shadow-none ml-auto min-h-[44px]"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        <span>Submitting Application...</span>
                      </>
                    ) : (
                      <>
                        <span>Submit Application</span>
                        <Check size={16} className="stroke-[2.5]" />
                      </>
                    )}
                  </button>
                )}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
