"use client";

import { formatRichText } from "@/lib/text/richText";

import { useState } from "react";
import { Plus, Minus } from "lucide-react";
import Link from "next/link";
import Button from "@/components/ui/Button";

const faqs = [
  {
    question: "What media production services does Pixelogik provide in Abu Dhabi?",
    answer: "Pixelogik provides video production, photography, event and exhibition coverage, live streaming, post-production, podcast production, motion graphics and animation, social media content creation, and AI visual production services in Abu Dhabi and across the UAE."
  },
  {
    question: "Can Pixelogik manage a complete media production from concept to final delivery?",
    answer: "Yes, our team handles the entire production lifecycle. From creative conceptualization and pre-production planning to filming, post-production editing, and final asset delivery, we ensure a seamless and high-quality process."
  },
  {
    question: "What types of organisations does Pixelogik work with?",
    answer: "We partner with a diverse range of organizations, including government entities, corporate enterprises, creative agencies, and independent brands across various industries to deliver compelling visual narratives."
  },
  {
    question: "Does Pixelogik provide media production services across the UAE?",
    answer: "Absolutely. While our headquarters are in Abu Dhabi, our production teams are fully equipped and routinely mobilized to manage projects and events across all emirates in the UAE."
  },
  {
    question: "How can I start a media production project with Pixelogik?",
    answer: "You can reach out to our team via the contact form on our website or by calling us directly. We will schedule an initial consultation to discuss your specific requirements and develop a tailored production proposal."
  }
];

interface ServicesFAQProps {
  contactHref?: string;
  data?: {
    eyebrow?: string;
    title?: string;
    items?: Array<{
      question: string;
      answer: string;
    }>;
    helpCard?: {
      title?: string;
      description?: string;
      btnText?: string;
      btnLink?: string;
    };
  };
}

export default function ServicesFAQ({ contactHref, data }: ServicesFAQProps = {}) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const faqItems = data?.items && data.items.length > 0 ? data.items : faqs;
  const eyebrow = data?.eyebrow || "FAQ'S";
  const title = data?.title || "Frequently Asked Questions About Media Production Services in UAE";
  const helpCard = data?.helpCard || {};
  const helpTitle = helpCard.title || "Have questions?\nLet's talk";
  const helpDescription = helpCard.description || "Find answers to common questions about our services, process, and production capabilities.";
  const helpBtnText = helpCard.btnText || "Discuss Your Project";
  const helpBtnLink = contactHref || helpCard.btnLink || "/contact";

  const toggleFAQ = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <section className="w-full bg-white pt-14 sm:pt-16 md:pt-20 lg:pt-24 xl:pt-28 pb-16 sm:pb-20 md:pb-24 px-5 sm:px-8 md:px-[50px] font-dm-sans">
      <div className="w-full flex flex-col items-center">
        
        {/* Header */}
        <div className="flex flex-col items-center mb-10 md:mb-16 text-center">
          <div 
            className="px-4 py-1.5 bg-[#F9F9F9] border border-gray-200 text-gray-500 text-[12px] sm:text-[11px] font-medium rounded-md mb-4 sm:mb-6 uppercase tracking-wider"
            dangerouslySetInnerHTML={{ __html: formatRichText(eyebrow) }}
          />
          <h2 
            className="text-[25px] sm:text-3xl md:text-4xl lg:text-[42px] font-medium tracking-tight max-w-4xl text-center leading-[1.25] sm:leading-[1.25] md:leading-[1.3] text-black"
            dangerouslySetInnerHTML={{ __html: formatRichText(title) }}
          />
        </div>

        {/* Content Wrapper */}
        <div className="w-full flex flex-col min-[960px]:flex-row min-[960px]:items-start border-t border-gray-200">
          
          {/* FAQ Accordion */}
          <div className="flex-1 w-full flex flex-col min-[960px]:border-r min-[960px]:border-gray-200 min-[960px]:pr-8 xl:pr-16">
            {faqItems.map((faq, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div key={idx} className="border-b border-gray-200">
                  <button 
                    onClick={() => toggleFAQ(idx)}
                    className="w-full flex justify-between items-center py-5 sm:py-7 text-left focus:outline-none group"
                  >
                    <h3 
                      className="text-[17px] sm:text-[19px] md:text-[21px] font-medium text-black pr-4 sm:pr-8 leading-snug group-hover:text-gray-600 transition-colors"
                      dangerouslySetInnerHTML={{ __html: formatRichText(faq.question) }}
                    />
                    <div className="flex-shrink-0 text-black">
                      {isOpen ? (
                        <Minus className="w-6 h-6 stroke-[1.5]" />
                      ) : (
                        <Plus className="w-6 h-6 stroke-[1.5]" />
                      )}
                    </div>
                  </button>
                  
                  <div 
                    className={`overflow-hidden transition-all duration-300 ease-in-out ${
                      isOpen ? "max-h-[500px] pb-8 opacity-100" : "max-h-0 opacity-0"
                    }`}
                  >
                    <div 
                      className="text-gray-500 text-[15px] sm:text-[15px] leading-[1.65] max-w-2xl pr-4"
                      dangerouslySetInnerHTML={{ __html: formatRichText(faq.answer) }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Sticky Card */}
          <div className="w-full min-[960px]:w-[320px] lg:w-[360px] flex-shrink-0 min-[960px]:pl-8 xl:pl-16 pt-8 min-[960px]:pt-8 min-[960px]:sticky min-[960px]:top-24">
            <div className="bg-[#E4E9EC] rounded-xl p-8 md:p-10 flex flex-col items-start">
              <h3 
                className="text-[19px] md:text-[22px] font-medium text-black mb-4 leading-snug whitespace-pre-line"
                dangerouslySetInnerHTML={{ __html: formatRichText(helpTitle) }}
              />
              <div 
                className="text-[#6B7280] text-[14.5px] sm:text-[15px] leading-relaxed mb-8 whitespace-pre-line"
                dangerouslySetInnerHTML={{ __html: formatRichText(helpDescription) }}
              />
              <Button 
                href={helpBtnLink} 
                variant="solid-light"
                size="md"
                html={helpBtnText}
              />
            </div>
          </div>
          
        </div>
      </div>
    </section>
  );
}
