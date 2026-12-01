"use client";

import React, { useState, useRef, useEffect, useId } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Check, Plus, Search } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export interface CustomSelectOptionObject {
  label: string;
  value: string;
  icon?: React.ReactNode;
  description?: string;
}

export type CustomSelectOption = string | CustomSelectOptionObject;

export interface CustomSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: CustomSelectOption[];
  placeholder?: string;
  label?: string;
  helperText?: string;
  error?: string | boolean;
  disabled?: boolean;
  className?: string;
  buttonClassName?: string;
  menuClassName?: string;
  optionClassName?: string;
  name?: string;
  id?: string;
  size?: "sm" | "md" | "lg";
  variant?: "default" | "admin" | "modal" | "form";
  portal?: boolean;
  align?: "left" | "right";
  allowCustom?: boolean;
  customPlaceholder?: string;
  enableSearch?: boolean;
  searchThreshold?: number;
  onBlur?: () => void;
  onFocus?: () => void;
  /** Multi-select mode: pick several options; menu stays open. */
  multiple?: boolean;
  values?: string[];
  onChangeMultiple?: (values: string[]) => void;
}

export function CustomSelect({
  value,
  onChange,
  options,
  placeholder = "Select an option...",
  label,
  helperText,
  error,
  disabled = false,
  className = "",
  buttonClassName = "",
  menuClassName = "",
  optionClassName = "",
  name,
  id: customId,
  size = "md",
  variant = "default",
  portal,
  align = "left",
  allowCustom = false,
  customPlaceholder = "Enter custom value...",
  enableSearch,
  searchThreshold = 8,
  onBlur,
  onFocus,
  multiple = false,
  values = [],
  onChangeMultiple,
}: CustomSelectProps) {
  const autoId = useId();
  const selectId = customId || autoId;
  const isPortal = portal ?? (variant === "modal");
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isEnteringCustom, setIsEnteringCustom] = useState(false);
  const [customInputValue, setCustomInputValue] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);
  const [coords, setCoords] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    width: number;
    openUp: boolean;
  } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const customInputRef = useRef<HTMLInputElement>(null);
  const listboxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Calculate dynamic floating position for portaled popover
  const updateCoords = () => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openUp = spaceBelow < 280 && spaceAbove > spaceBelow;

    setCoords({
      top: openUp ? undefined : Math.round(rect.bottom + 6),
      bottom: openUp ? Math.round(window.innerHeight - rect.top + 6) : undefined,
      left: Math.round(rect.left),
      width: Math.round(rect.width),
      openUp,
    });
  };

  useEffect(() => {
    if (!isPortal || !isOpen) return;

    updateCoords();

    window.addEventListener("resize", updateCoords);
    window.addEventListener("scroll", updateCoords, true);

    return () => {
      window.removeEventListener("resize", updateCoords);
      window.removeEventListener("scroll", updateCoords, true);
    };
  }, [isPortal, isOpen]);

  // Normalize options to uniform object structure
  const normalizedOptions: CustomSelectOptionObject[] = React.useMemo(() => {
    return options.map((opt) => {
      if (typeof opt === "string") {
        return { label: opt, value: opt };
      }
      return opt;
    });
  }, [options]);

  // Current selected option object
  const selectedOption = normalizedOptions.find((opt) => opt.value === value);

  // Check if current value is custom (not in options list)
  const isCustomValue = Boolean(value && !selectedOption && allowCustom);

  // Filtered options based on search query
  const filteredOptions = React.useMemo(() => {
    if (!searchQuery.trim()) return normalizedOptions;
    const q = searchQuery.toLowerCase().trim();
    return normalizedOptions.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        opt.value.toLowerCase().includes(q) ||
        opt.description?.toLowerCase().includes(q)
    );
  }, [normalizedOptions, searchQuery]);

  // Should we show search bar?
  const shouldShowSearch =
    enableSearch ?? (normalizedOptions.length >= searchThreshold);

  // Handle outside clicks to close dropdown
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        (!menuRef.current || !menuRef.current.contains(target))
      ) {
        setIsOpen(false);
        setSearchQuery("");
        if (onBlur && isOpen) {
          onBlur();
        }
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleOutsideClick);
      document.addEventListener("touchstart", handleOutsideClick);
    }

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("touchstart", handleOutsideClick);
    };
  }, [isOpen, onBlur]);

  // Focus search input when opening
  useEffect(() => {
    if (isOpen) {
      setHighlightedIndex(-1);
      if (shouldShowSearch && searchInputRef.current) {
        setTimeout(() => searchInputRef.current?.focus(), 50);
      }
    }
  }, [isOpen, shouldShowSearch]);

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;

    if (e.key === "Escape") {
      setIsOpen(false);
      setSearchQuery("");
      return;
    }

    if (!isOpen) {
      if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (isPortal && containerRef.current) {
          updateCoords();
        }
        setIsOpen(true);
        onFocus?.();
      }
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        prev < filteredOptions.length - 1 ? prev + 1 : 0
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        prev > 0 ? prev - 1 : filteredOptions.length - 1
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (highlightedIndex >= 0 && highlightedIndex < filteredOptions.length) {
        const targetOpt = filteredOptions[highlightedIndex];
        handleSelect(targetOpt.value);
      }
    }
  };

  const handleSelect = (val: string) => {
    if (multiple) {
      const next = values.includes(val)
        ? values.filter((v) => v !== val)
        : [...values, val];
      onChangeMultiple?.(next);
      return;
    }
    onChange(val);
    setIsOpen(false);
    setSearchQuery("");
    setIsEnteringCustom(false);
    onBlur?.();
  };

  const handleCustomSubmit = () => {
    if (customInputValue.trim()) {
      onChange(customInputValue.trim());
      setIsEnteringCustom(false);
      setCustomInputValue("");
      setIsOpen(false);
      onBlur?.();
    }
  };

  // Size styling tokens
  const sizeClasses = {
    sm: "h-9 text-xs px-3 rounded-xl",
    md: "h-11 text-[15px] sm:text-sm px-3.5 rounded-xl",
    lg: "h-12 text-[16px] sm:text-base px-4 rounded-xl",
  }[size];

  // Variant styling tokens
  const hasError = Boolean(error);
  const errorBorder = hasError
    ? "border-red-400 bg-red-50/30 text-red-900 focus:border-red-500 focus:ring-4 focus:ring-red-500/15"
    : "";

  const variantButtonStyles = {
    default: `bg-zinc-50 hover:bg-white text-zinc-900 border border-zinc-200 hover:border-zinc-300 focus:bg-white focus:border-[#267298] focus:ring-2 focus:ring-[#267298]/15 ${errorBorder}`,
    admin: `bg-zinc-50 hover:bg-white text-zinc-900 border border-zinc-200 hover:border-zinc-300 focus:bg-white focus:border-[#267298] focus:ring-2 focus:ring-[#267298]/15 ${errorBorder}`,
    modal: `bg-zinc-50/90 hover:bg-white text-zinc-900 border border-zinc-200/90 hover:border-zinc-300 focus:bg-white focus:border-[#267298] focus:ring-2 focus:ring-[#267298]/15 ${errorBorder}`,
    form: `bg-zinc-50/80 hover:bg-zinc-50 text-zinc-900 border border-zinc-200 focus:bg-white focus:border-[#267298] focus:ring-4 focus:ring-[#267298]/10 ${errorBorder}`,
  }[variant];

  const displayText = multiple
    ? values
        .map((v) => normalizedOptions.find((o) => o.value === v)?.label || v)
        .join(", ")
    : selectedOption
    ? selectedOption.label
    : isCustomValue
    ? value
    : "";

  return (
    <div className={`relative ${label ? "space-y-1.5" : ""} font-dm-sans ${className}`} ref={containerRef}>
      {/* Hidden input for standard form submission */}
      {name && <input type="hidden" name={name} value={value || ""} />}

      {/* Label */}
      {label && (
        <label
          htmlFor={selectId}
          className="block text-xs font-semibold uppercase tracking-wider text-zinc-600"
        >
          {label}
        </label>
      )}

      {/* Trigger Button or Custom Input */}
      {isEnteringCustom ? (
        <div className="flex items-center gap-2">
          <input
            ref={customInputRef}
            type="text"
            value={customInputValue}
            onChange={(e) => setCustomInputValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleCustomSubmit();
              } else if (e.key === "Escape") {
                setIsEnteringCustom(false);
              }
            }}
            placeholder={customPlaceholder}
            autoFocus
            className={`w-full ${sizeClasses} bg-white border border-[#267298] ring-2 ring-[#267298]/15 text-zinc-900 focus:outline-none transition-all`}
          />
          <button
            type="button"
            onClick={handleCustomSubmit}
            className="h-10 px-3.5 bg-[#267298] text-white text-xs font-medium rounded-xl hover:bg-[#1a4f6a] transition-colors shrink-0 shadow-sm"
          >
            Apply
          </button>
          <button
            type="button"
            onClick={() => setIsEnteringCustom(false)}
            className="h-10 px-3 text-zinc-500 text-xs font-medium hover:bg-zinc-100 rounded-xl transition-colors shrink-0"
          >
            Cancel
          </button>
        </div>
      ) : (
        <button
          id={selectId}
          type="button"
          disabled={disabled}
          onClick={() => {
            if (disabled) return;
            if (!isOpen && isPortal && containerRef.current) {
              updateCoords();
            }
            setIsOpen(!isOpen);
            if (!isOpen) onFocus?.();
            else onBlur?.();
          }}
          onKeyDown={handleKeyDown}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          className={`w-full flex items-center justify-between gap-3 text-left transition-all cursor-pointer select-none focus:outline-none ${sizeClasses} ${variantButtonStyles} ${
            isOpen ? "border-[#267298] ring-2 ring-[#267298]/15 bg-white shadow-xs" : ""
          } ${disabled ? "opacity-60 cursor-not-allowed bg-zinc-100" : ""} ${buttonClassName}`}
        >
          {/* Selected Option Content */}
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            {selectedOption?.icon && (
              <span className="shrink-0 text-zinc-500">{selectedOption.icon}</span>
            )}
            {displayText ? (
              <span className="font-medium text-zinc-900 truncate">
                {displayText}
              </span>
            ) : (
              <span className="text-zinc-400 font-normal truncate">
                {placeholder}
              </span>
            )}
          </div>

          {/* Chevron Icon */}
          <div className="shrink-0 flex items-center text-zinc-400 pointer-events-none transition-transform duration-200">
            <ChevronDown
              size={size === "sm" ? 14 : 16}
              className={`transition-transform duration-200 text-zinc-500 ${
                isOpen ? "rotate-180 text-[#267298]" : ""
              }`}
            />
          </div>
        </button>
      )}

      {/* Error Message */}
      {typeof error === "string" && error && (
        <p className="text-xs text-red-500 font-medium">{error}</p>
      )}

      {/* Helper Text */}
      {helperText && !error && (
        <p className="text-xs text-zinc-400 leading-normal">{helperText}</p>
      )}

      {/* Dropdown Popover */}
      {(() => {
        const menuContent = (
          <AnimatePresence>
            {isOpen && (
              <motion.div
                ref={menuRef}
                initial={{ opacity: 0, y: coords?.openUp ? -6 : 6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: coords?.openUp ? -4 : 4, scale: 0.98 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                style={
                  isPortal && coords
                    ? {
                        position: "fixed",
                        top: coords.top !== undefined ? `${coords.top}px` : undefined,
                        bottom: coords.bottom !== undefined ? `${coords.bottom}px` : undefined,
                        left: `${coords.left}px`,
                        width: `${coords.width}px`,
                        zIndex: 99999999,
                      }
                    : undefined
                }
                className={`${
                  isPortal
                    ? "bg-white border border-zinc-200/90 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.22)] overflow-hidden"
                    : `absolute top-full ${align === "right" ? "right-0" : "left-0"} mt-1.5 bg-white border border-zinc-200/90 ${
                        size === "sm"
                          ? "rounded-xl shadow-[0_12px_32px_rgba(0,0,0,0.12)] min-w-full"
                          : "rounded-2xl shadow-[0_16px_40px_rgba(0,0,0,0.12)] min-w-full"
                      } z-[999999] overflow-hidden`
                } ${menuClassName}`}
              >
                {/* Search Bar if long options list */}
                {shouldShowSearch && (
                  <div className="p-2 border-b border-zinc-100 bg-zinc-50/50">
                    <div className="relative flex items-center">
                      <Search
                        size={14}
                        className="absolute left-3 text-zinc-400 pointer-events-none"
                      />
                      <input
                        ref={searchInputRef}
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search options..."
                        className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-zinc-200 rounded-lg text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-[#267298] focus:ring-1 focus:ring-[#267298]/20 transition-all"
                        onClick={(e) => e.stopPropagation()}
                      />
                    </div>
                  </div>
                )}

                {/* Options List */}
                <div
                  ref={listboxRef}
                  role="listbox"
                  className="max-h-80 overflow-y-auto p-1.5 space-y-0.5 scrollbar-thin scrollbar-thumb-zinc-200 scrollbar-track-transparent"
                >
                  {filteredOptions.length === 0 ? (
                    <div className="py-6 px-4 text-center text-xs text-zinc-400">
                      No matching options found
                    </div>
                  ) : (
                    filteredOptions.map((opt, idx) => {
                      const isSelected = multiple ? values.includes(opt.value) : opt.value === value;
                      const isHighlighted = idx === highlightedIndex;
                      const isSmall = size === "sm";

                      return (
                        <button
                          key={opt.value + idx}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleSelect(opt.value);
                          }}
                          onMouseEnter={() => setHighlightedIndex(idx)}
                          className={`w-full ${
                            isSmall
                              ? "px-3 py-2 rounded-lg text-xs"
                              : "px-3.5 py-2.5 rounded-xl text-[14px] sm:text-[13.5px]"
                          } text-left font-medium transition-all flex items-center justify-between gap-2.5 group cursor-pointer select-none ${
                            isSelected
                              ? "bg-[#267298]/10 text-[#267298] font-semibold"
                              : isHighlighted
                              ? "bg-zinc-100 text-zinc-900"
                              : "text-zinc-700 hover:bg-zinc-50 hover:text-zinc-900"
                          } ${optionClassName}`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            {opt.icon && (
                              <span
                                className={`shrink-0 ${
                                  isSelected ? "text-[#267298]" : "text-zinc-400 group-hover:text-zinc-600"
                                }`}
                              >
                                {opt.icon}
                              </span>
                            )}
                            <div className="truncate">
                              <p className="truncate leading-snug">{opt.label}</p>
                              {opt.description && (
                                <p
                                  className={`text-[11px] truncate mt-0.5 ${
                                    isSelected ? "text-[#267298]/80" : "text-zinc-400"
                                  }`}
                                >
                                  {opt.description}
                                </p>
                              )}
                            </div>
                          </div>

                          {isSelected && (
                            <div
                              className={`shrink-0 rounded-full bg-[#267298]/15 flex items-center justify-center ${
                                isSmall ? "w-4 h-4" : "w-5 h-5"
                              }`}
                            >
                              <Check size={isSmall ? 10 : 12} className="text-[#267298] stroke-[3]" />
                            </div>
                          )}
                        </button>
                      );
                    })
                  )}

                  {/* Custom Value Option if allowed */}
                  {allowCustom && (
                    <div className="pt-1 mt-1 border-t border-zinc-100">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setIsEnteringCustom(true);
                          setIsOpen(false);
                          setCustomInputValue(isCustomValue ? value : "");
                          setTimeout(() => customInputRef.current?.focus(), 50);
                        }}
                        className="w-full px-3.5 py-2 rounded-xl text-left text-xs font-semibold text-[#267298] hover:bg-[#267298]/5 transition-colors flex items-center gap-2 cursor-pointer"
                      >
                        <Plus size={14} />
                        <span>+ Enter Custom Value...</span>
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        );

        if (isPortal && mounted && typeof document !== "undefined") {
          return createPortal(menuContent, document.body);
        }
        return menuContent;
      })()}
    </div>
  );
}
