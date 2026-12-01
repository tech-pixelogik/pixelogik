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

export interface ContactPhoneFieldProps {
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

export default function ContactPhoneField({
  id,
  name,
  value,
  hasError = false,
  required = false,
  placeholder,
  onChange,
  onBlur,
  defaultCountryCode = "AE",
}: ContactPhoneFieldProps) {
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
  const [openUpward, setOpenUpward] = useState<boolean>(false);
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

  // Focus search input when dropdown opens and calculate available space to avoid overflow
  useEffect(() => {
    if (isOpen && containerRef.current) {
      setSearchQuery("");
      const timer = setTimeout(() => {
        searchInputRef.current?.focus();
      }, 60);

      const rect = containerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;

      // Determine whether opening upwards or downwards has more room
      const shouldOpenUp = spaceBelow < 320 && spaceAbove > spaceBelow;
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
    return raw.replace(/[^\d\s\-()]/g, "");
  };

  // Helper to compute single combined number for database / Google sheets
  const computeCombinedNumber = (country: CountryCode, national: string): string => {
    const digits = national.replace(/\D/g, "");
    if (!digits) return "";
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
    <div className="relative w-full" ref={containerRef} onKeyDown={handleKeyDown}>
      {/* Hidden input to ensure native form submission sends single combined string */}
      <input type="hidden" name={name || id} value={combinedValue} />

      {/* Main Single Rounded Input Field Container matching Contact Form Style */}
      <div
        className={`w-full h-12 px-3 sm:px-4 rounded-[12px] font-dm-sans text-[16px] sm:text-sm text-slate-900 flex items-center transition-all relative ${
          hasError
            ? "bg-red-50/50 border border-red-400 focus-within:bg-white focus-within:border-red-500 focus-within:ring-2 focus-within:ring-red-500/15"
            : isFocused || isOpen
            ? "bg-white border border-[#1E5A78]/40 ring-2 ring-[#1E5A78]/15 shadow-sm"
            : "bg-[#EAF0F4] border border-transparent hover:bg-[#dfe7ec]"
        }`}
      >
        {/* Country Code Trigger Button */}
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className="h-full flex items-center gap-1.5 cursor-pointer text-slate-900 focus:outline-none shrink-0 group select-none pr-2.5 transition-opacity hover:opacity-85"
          aria-label={`Select country code (currently ${selectedCountry.name} ${selectedCountry.dialCode})`}
          aria-expanded={isOpen}
          aria-haspopup="listbox"
        >
          <span
            className="inline-flex items-center justify-center text-[16px] sm:text-[17px] leading-none shrink-0 -translate-y-[1.5px]"
            role="img"
            aria-label={selectedCountry.name}
          >
            {selectedCountry.flag}
          </span>
          <span className="font-dm-sans font-medium text-[15px] sm:text-sm text-slate-900 leading-none">
            {selectedCountry.dialCode}
          </span>
          <ChevronDown
            size={14}
            className={`text-slate-500 group-hover:text-slate-800 transition-transform duration-300 shrink-0 ${
              isOpen ? "rotate-180 text-[#1E5A78]" : ""
            }`}
          />
        </button>

        {/* Minimalist Vertical Divider */}
        <div className="h-5 w-px bg-slate-300/80 shrink-0 mr-3 select-none" />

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
          className="w-full h-full bg-transparent border-none text-slate-900 placeholder:text-slate-400 focus:outline-none font-dm-sans text-[16px] sm:text-sm p-0"
        />
      </div>

      {/* Country Code Dropdown Menu matching Contact Page Light Theme Design DNA */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: openUpward ? -6 : 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: openUpward ? -4 : 4, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className={`absolute left-0 w-full sm:w-[380px] max-w-[calc(100vw-32px)] bg-white/98 backdrop-blur-xl border border-slate-200/90 rounded-[16px] overflow-hidden z-50 shadow-[0_16px_40px_rgba(0,0,0,0.12)] flex flex-col ${
              openUpward ? "bottom-full mb-2" : "top-full mt-2"
            }`}
          >
            {/* Search Input Bar */}
            <div className="p-2.5 border-b border-slate-100 bg-slate-50/80 shrink-0 relative">
              <Search
                size={15}
                className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search country or code…"
                className="w-full h-9 pl-8 pr-8 text-[13.5px] sm:text-[14px] bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 font-dm-sans focus:outline-none focus:border-[#1E5A78]/40 focus:ring-2 focus:ring-[#1E5A78]/15 transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Scrollable Country List */}
            <div
              className="overflow-y-auto overflow-x-hidden p-1.5 scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-transparent"
              style={{
                maxHeight: `${maxListHeight}px`,
                scrollbarWidth: "thin",
                scrollbarColor: "rgba(100, 116, 139, 0.25) transparent",
              }}
            >
              {filteredCountries.length === 0 ? (
                <div className="py-7 text-center text-slate-400 font-dm-sans text-[14px]">
                  No country found matching &ldquo;{searchQuery}&rdquo;
                </div>
              ) : (
                filteredCountries.map((country) => {
                  const isSelected = country.code === selectedCountry.code;

                  return (
                    <button
                      type="button"
                      key={country.code + country.dialCode}
                      onClick={() => handleCountrySelect(country)}
                      className={`w-full px-3.5 py-2.5 rounded-[10px] text-left text-[14px] sm:text-[13px] font-dm-sans transition-all flex items-center justify-between gap-3 group cursor-pointer ${
                        isSelected
                          ? "bg-[#1E5A78]/10 text-[#1E5A78] font-semibold"
                          : "text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                      }`}
                      role="option"
                      aria-selected={isSelected}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 pr-2">
                        <span
                          className="inline-flex items-center justify-center text-[16px] sm:text-[17px] leading-none shrink-0 -translate-y-[1px]"
                          role="img"
                          aria-label={country.name}
                        >
                          {country.flag}
                        </span>
                        <span className="truncate">
                          {country.name}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-mono text-slate-400 group-hover:text-slate-600 transition-colors">
                          {country.dialCode}
                        </span>
                        {isSelected && (
                          <div className="flex items-center gap-1.5 shrink-0 text-[#1E5A78]">
                            <Check size={15} strokeWidth={2.5} />
                          </div>
                        )}
                      </div>
                    </button>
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
