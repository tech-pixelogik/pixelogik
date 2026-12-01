"use client";

import { useState } from "react";
import CareersHero from "./CareersHero";
import CareersOpenRoles, { CareerRoleItem } from "./CareersOpenRoles";
import SpecialtySection from "@/components/shared/SpecialtySection";
import CareersStories from "./CareersStories";
import CareersTalentPool from "./CareersTalentPool";
import CareersApplyModal from "./CareersApplyModal";
import { CareersStoriesSectionData } from "@/types/careers";
import { CustomFormSchema } from "@/lib/forms/customFormSchemas";

interface CareersPageClientProps {
  content: {
    hero?: {
      titlePrefix?: string;
      title?: string;
      subtitle?: string;
      heroImage?: string;
      videoUrl?: string;
      heroVideoUrl?: string;
      badgeTag?: string;
      badgeText?: string;
    };
    rolesSection?: {
      titlePrefix?: string;
      title?: string;
      subtitle?: string;
      roles?: CareerRoleItem[];
    };
    freelancerSection?: {
      title?: string;
      subtitle?: string;
      btnText?: string;
      formId?: string;
    };
    storiesSection?: CareersStoriesSectionData;
    talentPoolSection?: {
      titlePrefix?: string;
      title?: string;
      subtitle?: string;
      email?: string;
    };
    specialty?: {
      title?: string;
      subtitle?: string;
      btn?: string;
      btn_link?: string;
      btnLink?: string;
      googleFormUrl?: string;
      formId?: string;
    };
  };
  customForms?: CustomFormSchema[];
  specialtyImages?: string[];
}

export default function CareersPageClient({ content, customForms = [], specialtyImages }: CareersPageClientProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState("Producer / Creative Director");
  const [selectedGoogleFormUrl, setSelectedGoogleFormUrl] = useState<string | undefined>(undefined);
  const [selectedFormId, setSelectedFormId] = useState<string | undefined>(undefined);

  const handleOpenModal = (role?: string, googleFormUrl?: string, formId?: string) => {
    if (role) setSelectedRole(role);
    setSelectedGoogleFormUrl(googleFormUrl);
    setSelectedFormId(formId);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  return (
    <main className="min-h-screen bg-white">
      {/* 1. Hero Section */}
      <CareersHero data={content.hero} onApplyClick={handleOpenModal} />

      {/* 2. Open Roles Section */}
      <CareersOpenRoles
        data={content.rolesSection}
        onApplyClick={handleOpenModal}
      />

      {/* 3. Specialty / Creative Freelancer Community Parallax Section */}
      <SpecialtySection
        data={content.specialty || content.freelancerSection}
        images={specialtyImages}
        onApplyClick={handleOpenModal}
      />

      {/* 4. Stories From Pixelogik Section */}
      <CareersStories data={content.storiesSection} />

      {/* 5. Talent Pool Section */}
      <CareersTalentPool
        data={content.talentPoolSection}
        onApplyClick={handleOpenModal}
      />

      {/* Interactive Application Modal */}
      <CareersApplyModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        initialRole={selectedRole}
        googleFormUrl={selectedGoogleFormUrl}
        formId={selectedFormId}
        dynamicForms={customForms}
      />
    </main>
  );
}
