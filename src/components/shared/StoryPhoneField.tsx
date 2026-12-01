"use client";

import { useState, useRef, useEffect, useMemo, type ChangeEvent, type KeyboardEvent } from "react";
import { ChevronDown, Check, Search, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  COUNTRIES,
  DEFAULT_COUNTRY,
  type CountryCode,
  parsePhoneNumber,
  searchCountries,
} from "@/lib/forms/countryCodes";

export interface StoryPhoneFieldProps {
  id: string;
  name?: string;
  value: string;
  hasError?: boolean;
  required?: boolean;
  placeholder?: string;
  onChange: (fullPhoneNumber: string) => void;
  onBlur?: () => void;
  defaultCountryCode?: string;
}

export default function StoryPhoneField({
  id,
  name,
  value,
  hasError = false,
  required = false,
  placeholder,
  onChange,
  onBlur,
  defaultCountryCode = "AE",
}: StoryPhoneFieldProps) {
  const initialCountry = useMemo(() => {
    return (
      COUNTRIES.find((c) => c.code.toUpperCase() === defaultCountryCode.toUpperCase()) ||
      DEFAULT_COUNTRY
    );
  }, [defaultCountryCode]);

  const [selectedCountry, setSelectedCountry] = useState<CountryCode>(initialCountry);
  const [nationalNumber, setNationalNumber] = useState<string>("");
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isFocused, setIsFocused] = useState<boolean>(false);
  const [openUpward, setOpenUpward] = useState<boolean>(true);
  const [maxListHeight, setMaxListHeight] = useState<number>(240);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const isTypingRef = useRef<boolean>(false);

  // Synchronize internal state when `value` prop changes externally (e.g. form reset or pre-fill)
  useEffect(() => {
    if (isTypingRef.current) {
      isTypingRef.current = false;
      return;
    }

    if (!value || !value.trim()) {
      setNationalNumber("");
      return;
    }

    const parsed = parsePhoneNumber(value, selectedCountry);
    if (parsed.country.code !== selectedCountry.code) {
      setSelectedCountry(parsed.country);
    }
    setNationalNumber(parsed.nationalNumber);
  }, [value, selectedCountry]);

  // Focus search input and determine vertical direction to avoid overflow
  useEffect(() => {
    if (isOpen && containerRef.current) {
      setSearchQuery("");
      const timer = setTimeout(() => {
        searchInputRef.current?.focus();
      }, 60);

      const rect = containerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;

      // In this form, Phone Number is located near the bottom of the section.
      // Opening upward ensures it never gets cut off by section boundaries (overflow-hidden) or the viewport bottom.
      const shouldOpenUp = spaceBelow < 340 || spaceAbove > spaceBelow;
      setOpenUpward(shouldOpenUp);

      const availableSpace = shouldOpenUp ? spaceAbove : spaceBelow;
      const calculatedMax = Math.max(150, Math.min(260, availableSpace - 90));
      setMaxListHeight(calculatedMax);

      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // Handle click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Filter countries according to search query
  const filteredCountries = useMemo(() => {
    return searchCountries(searchQuery, COUNTRIES);
  }, [searchQuery]);

  // Helper to sanitize national number digits & formatting
  const sanitizeNational = (raw: string): string => {
    // Keep numbers, spaces, hyphens, parentheses
    return raw.replace(/[^\d\s\-()]/g, "");
  };

  // Helper to compute single combined number for database / Google sheets
  const computeCombinedNumber = (country: CountryCode, national: string): string => {
    const digits = national.replace(/\D/g, "");
    if (!digits) return "";
    // Normalize trunk prefix (remove leading zero if entered with international country code)
    const normalized = national.trim().replace(/^0+/, "");
    return `${country.dialCode} ${normalized || national.trim()}`;
  };

  const handleNumberChange = (e: ChangeEvent<HTMLInputElement>) => {
    isTypingRef.current = true;
    const rawVal = e.target.value;

    // Intelligent check: if user pastes full international number starting with '+'
    if (rawVal.trim().startsWith("+")) {
      const parsed = parsePhoneNumber(rawVal, selectedCountry);
      setSelectedCountry(parsed.country);
      const cleaned = sanitizeNational(parsed.nationalNumber);
      setNationalNumber(cleaned);
      const combined = computeCombinedNumber(parsed.country, cleaned);
      onChange(combined);
      return;
    }

    const cleaned = sanitizeNational(rawVal);
    setNationalNumber(cleaned);
    const combined = computeCombinedNumber(selectedCountry, cleaned);
    onChange(combined);
  };

  const handleCountrySelect = (country: CountryCode) => {
    setSelectedCountry(country);
    setIsOpen(false);
    setSearchQuery("");

    // Recalculate combined number with new dial code
    const combined = computeCombinedNumber(country, nationalNumber);
    onChange(combined);

    // Return focus to phone input so user can type seamlessly
    inputRef.current?.focus();
  };

  const handleInputBlur = () => {
    setIsFocused(false);
    onBlur?.();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      setIsOpen(false);
      inputRef.current?.focus();
    }
  };

  const effectivePlaceholder = placeholder || selectedCountry.format || "50 123 4567";
  const combinedValue = computeCombinedNumber(selectedCountry, nationalNumber);

  return (
    <div className="relative" ref={containerRef} onKeyDown={handleKeyDown}>
      {/* Hidden input to ensure native form submission sends single combined string */}
      <input type="hidden" name={name || id} value={combinedValue} />

      {/* Main Single Underline Field Container */}
      <div
        className={`w-full h-11 sm:h-[47px] bg-transparent border-b flex items-center transition-colors relative ${
          hasError
            ? "border-rose-500/80 text-rose-100"
            : isFocused || isOpen
            ? "border-white text-white"
            : "border-white/[0.35] text-white"
        }`}
      >
        {/* Country Code Trigger Button */}
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className="h-full flex items-center gap-1.5 sm:gap-2 pr-2.5 sm:pr-3 cursor-pointer text-white hover:text-white focus:outline-none shrink-0 group select-none transition-opacity hover:opacity-90"
          aria-label={`Selected country code: ${selectedCountry.name} (${selectedCountry.dialCode})`}
          aria-expanded={isOpen}
          aria-haspopup="listbox"
        >
          <span
            className="inline-flex items-center justify-center text-[18px] sm:text-[20px] leading-none shrink-0 -translate-y-[1.5px]"
            role="img"
            aria-label={selectedCountry.name}
          >
            {selectedCountry.flag}
          </span>
          <span className="font-dm-sans font-light font-[300] text-[16px] sm:text-xl md:text-[22px] leading-[1.22] tracking-[-0.02em] text-white">
            {selectedCountry.dialCode}
          </span>
          <ChevronDown
            size={16}
            className={`text-white/60 group-hover:text-white transition-transform duration-300 shrink-0 ${
              isOpen ? "rotate-180 text-white" : ""
            }`}
          />
        </button>

        {/* Minimalist Vertical Divider */}
        <div className="h-4 sm:h-5 w-px bg-white/25 shrink-0 mr-2.5 sm:mr-3 select-none" />

        {/* National Number Input */}
        <input
          ref={inputRef}
          id={id}
          type="tel"
          inputMode="tel"
          value={nationalNumber}
          onChange={handleNumberChange}
          onFocus={() => setIsFocused(true)}
          onBlur={handleInputBlur}
          placeholder={effectivePlaceholder}
          required={required}
          className={`w-full h-full bg-transparent border-none text-white focus:outline-none font-dm-sans font-light font-[300] placeholder:font-light placeholder:font-[300] text-[16px] sm:text-xl md:text-[22px] leading-[1.22] tracking-[-0.02em] transition-colors p-0 ${
            hasError
              ? "text-rose-100 placeholder:text-rose-300/50"
              : "text-white placeholder:text-white/40"
          }`}
        />
      </div>

      {/* Country Code Dropdown Menu matching Pixelogik Design DNA */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: openUpward ? -8 : 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: openUpward ? -6 : 6, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className={`absolute left-0 w-full bg-[#141414]/95 backdrop-blur-xl border border-white/15 rounded-[16px] overflow-hidden z-50 shadow-[0_20px_50px_rgba(0,0,0,0.7)] flex flex-col ${
              openUpward ? "bottom-full mb-2" : "top-full mt-2"
            }`}
          >
            {/* Search Input Bar */}
            <div className="p-2.5 border-b border-white/10 bg-[#141414]/90 shrink-0 relative">
              <Search
                size={15}
                className="absolute left-5 top-1/2 -translate-y-1/2 text-white/40 pointer-events-none"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search country or code…"
                className="w-full h-9 pl-8 pr-8 text-[13.5px] sm:text-[14px] bg-white/[0.07] border border-white/10 rounded-xl text-white placeholder:text-white/40 font-dm-sans font-light focus:outline-none focus:border-white/40 transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-5 top-1/2 -translate-y-1/2 text-white/40 hover:text-white transition-colors"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Scrollable Country List with Custom Dark Scrollbar and No Horizontal Overflow */}
            <div
              className="overflow-y-auto overflow-x-hidden py-1.5 custom-dropdown-scrollbar"
              style={{
                maxHeight: `${maxListHeight}px`,
                scrollbarWidth: "thin",
                scrollbarColor: "rgba(255, 255, 255, 0.25) transparent",
              }}
            >
              {filteredCountries.length === 0 ? (
                <div className="py-7 text-center text-white/40 font-dm-sans font-light text-[14px]">
                  No country found matching &ldquo;{searchQuery}&rdquo;
                </div>
              ) : (
                filteredCountries.map((country, index) => {
                  const isSelected = country.code === selectedCountry.code;

                  return (
                    <motion.div
                      key={country.code + country.dialCode}
                      initial={{ opacity: 0, x: -6, y: 3 }}
                      animate={{ opacity: 1, x: 0, y: 0 }}
                      transition={{
                        delay: Math.min(index * 0.015, 0.18),
                        duration: 0.18,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      onClick={() => handleCountrySelect(country)}
                      className={`px-4 py-2.5 cursor-pointer transition-colors duration-150 font-dm-sans font-light font-[300] text-[15px] sm:text-[16px] flex items-center justify-between group ${
                        isSelected
                          ? "bg-white/15 text-white font-normal"
                          : "text-white/75 hover:bg-white/10 hover:text-white"
                      }`}
                      role="option"
                      aria-selected={isSelected}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 pr-2">
                        <span className="inline-flex items-center justify-center text-[17px] sm:text-[19px] leading-none shrink-0 -translate-y-[1px]" role="img" aria-label={country.name}>
                          {country.flag}
                        </span>
                        <span className="truncate text-white/90 group-hover:text-white">
                          {country.name}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs sm:text-[13px] font-mono text-white/45 group-hover:text-white/80 transition-colors">
                          {country.dialCode}
                        </span>
                        {isSelected && (
                          <div className="flex items-center gap-1.5 shrink-0 text-cyan-400">
                            <Check size={15} strokeWidth={2.5} />
                          </div>
                        )}
                      </div>
                    </motion.div>
                  );
                })
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
