"use client";

import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Check, Sparkles } from "lucide-react";

interface SubmissionSuccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  badge?: string;
  title?: string;
  respondentName?: string;
  message?: string;
  footerNote?: string;
  contactEmail?: string;
  buttonText?: string;
  onButtonClick?: () => void;
}

export default function SubmissionSuccessModal({
  isOpen,
  onClose,
  badge = "Submission Confirmation",
  title = "Thank you for contacting Pixelogik.",
  respondentName,
  message = "We've received your enquiry. Our team will review your request and get back to you shortly.",
  footerNote = "Pixelogik Media & Advertising",
  contactEmail,
  buttonText = "Send Another Request",
  onButtonClick,
}: SubmissionSuccessModalProps) {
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

  // Handle ESC key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const handleAction = () => {
    if (onButtonClick) {
      onButtonClick();
    } else {
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[999999] flex items-center justify-center p-4 sm:p-6 overflow-hidden select-none sm:select-auto">
          {/* Backdrop with Blur */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            onClick={onClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-md cursor-pointer"
            aria-hidden="true"
          />

          {/* Modal Pop-up Card matching Pixelogik Blue DNA & Reference Design */}
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0, scale: 0.92, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-[500px] bg-[#14171A] border border-white/10 rounded-[26px] sm:rounded-[30px] px-6 py-9 sm:px-10 sm:py-11 md:px-12 md:py-12 shadow-[0_30px_70px_-15px_rgba(0,0,0,0.85)] z-10 text-center flex flex-col items-center overflow-hidden"
          >
            {/* Subtle Ambient Brand Glow Accent */}
            <div 
              className="absolute -top-20 left-1/2 -translate-x-1/2 w-64 h-36 bg-[#267298]/20 blur-[50px] pointer-events-none rounded-full" 
              aria-hidden="true"
            />

            {/* Pixelogik Decorative Corner Pixel Accent */}
            <div className="absolute top-4 left-4 pointer-events-none select-none opacity-20" aria-hidden="true">
              <div className="w-1.5 h-1.5 bg-[#267298] mb-0.5" />
              <div className="flex gap-0.5">
                <div className="w-1.5 h-1.5 bg-[#267298]" />
                <div className="w-1.5 h-1.5 bg-[#267298]" />
              </div>
            </div>

            {/* Top Close Button */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="absolute top-4 right-4 sm:top-5 sm:right-5 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition-all duration-200 flex items-center justify-center cursor-pointer active:scale-95"
            >
              <X size={17} />
            </button>

            {/* Centered Success Badge Icon matching Pixelogik Blue DNA */}
            <div className="relative mb-5 sm:mb-6 flex items-center justify-center">
              {/* Outer soft brand blue circle */}
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-[#0c2331] border border-[#267298]/40 flex items-center justify-center shadow-[0_0_25px_rgba(38,114,152,0.35)]">
                {/* Inner badge with check icon */}
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#163a4e] border border-[#267298] flex items-center justify-center">
                  <Check className="w-4 h-4 sm:w-5 sm:h-5 text-[#5ec2ec] stroke-[2.8]" />
                </div>
              </div>
            </div>

            {/* Pill Badge */}
            {badge && (
              <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#267298]/15 border border-[#267298]/30 text-[#5ec2ec] text-[11px] font-bold uppercase tracking-wider mb-2.5 font-dm-sans">
                <Sparkles size={11} className="shrink-0 text-[#5ec2ec]" />
                <span>{badge}</span>
              </div>
            )}

            {/* Heading */}
            <h3 
              className="font-schibsted-grotesk font-bold text-2xl sm:text-[27px] md:text-[29px] text-white tracking-[-0.02em] leading-snug mb-3 max-w-[420px]"
              style={{ fontFamily: "var(--font-schibsted-grotesk), sans-serif" }}
            >
              {title}
            </h3>

            {/* Body Description */}
            <div 
              className="font-dm-sans text-[14.5px] sm:text-[15.5px] text-zinc-300/90 font-normal leading-[1.6] max-w-[410px] mb-6 whitespace-pre-line"
              style={{ fontFamily: "var(--font-dm-sans), sans-serif" }}
            >
              {message}
            </div>

            {/* Optional Email / Recruiter Link */}
            {contactEmail && (
              <div className="mb-6 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-[13px] text-zinc-400 font-dm-sans">
                Contact:{" "}
                <a href={`mailto:${contactEmail}`} className="text-cyan-400 hover:underline font-medium">
                  {contactEmail}
                </a>
              </div>
            )}

            {/* Footer Organization Note */}
            {footerNote && (
              <p className="text-[12.5px] sm:text-[13px] text-zinc-400 font-dm-sans font-medium mb-7 tracking-wide">
                {footerNote}
              </p>
            )}

            {/* Action Pill Button */}
            <button
              type="button"
              onClick={handleAction}
              className="w-full sm:w-auto min-w-[210px] px-8 py-3.5 rounded-full bg-white hover:bg-neutral-100 text-zinc-950 font-dm-sans font-semibold text-[14px] sm:text-[15px] tracking-tight transition-all duration-200 shadow-lg hover:shadow-xl active:scale-95 cursor-pointer"
            >
              {buttonText}
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
