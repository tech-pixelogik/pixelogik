'use server'

import { createClient } from '@/lib/supabase/server'
import { inlineMediaError } from '@/lib/cms/inlineMedia'
import { DEFAULT_CONTACT_CONTENT, ContactPageData, ContactSocialItem } from '@/types/contact'
import { revalidatePublicSite } from '@/lib/cms/revalidatePublicSite'
import { persistPageContent, resolveDraft, type SaveMode } from '@/lib/cms/pageDraft'

export async function getContactContent(): Promise<ContactPageData | null> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('page_content')
      .select('content')
      .eq('id', 'contact')
      .single()
      
    if (error) {
      console.warn('Contact content record not found or error, using defaults:', error.message)
      return DEFAULT_CONTACT_CONTENT
    }
    
    const resolved = resolveDraft(data?.content)
    return {
      ...DEFAULT_CONTACT_CONTENT,
      ...(resolved || {}),
      hero: {
        ...DEFAULT_CONTACT_CONTENT.hero,
        ...(resolved?.hero || {}),
      },
      formSection: {
        ...DEFAULT_CONTACT_CONTENT.formSection,
        ...(resolved?.formSection || {}),
      },
      infoCard: {
        ...DEFAULT_CONTACT_CONTENT.infoCard,
        ...(resolved?.infoCard || {}),
      },
      socialSection: {
        ...DEFAULT_CONTACT_CONTENT.socialSection,
        ...(resolved?.socialSection || {}),
        instagramCard: {
          ...DEFAULT_CONTACT_CONTENT.socialSection.instagramCard,
          ...(resolved?.socialSection?.instagramCard || {}),
        },
        socials: (() => {
          const list: ContactSocialItem[] =
            Array.isArray(resolved?.socialSection?.socials)
              ? resolved?.socialSection?.socials
              : DEFAULT_CONTACT_CONTENT.socialSection.socials;
          return list;
        })(),
      },
      mapSection: {
        ...DEFAULT_CONTACT_CONTENT.mapSection,
        ...(resolved?.mapSection || {}),
        locationCard: {
          ...DEFAULT_CONTACT_CONTENT.mapSection.locationCard,
          ...(resolved?.mapSection?.locationCard || {}),
        },
      },
      seo: {
        ...DEFAULT_CONTACT_CONTENT.seo,
        ...(resolved?.seo || {}),
      },
    }
  } catch (err) {
    console.error('Exception fetching contact content:', err)
    return DEFAULT_CONTACT_CONTENT
  }
}

export async function saveContactContent(formData: FormData, mode: SaveMode = 'publish') {
  const supabase = createClient()

  // Fetch existing content to preserve properties like is_active
  const { data: existingData } = await supabase
    .from('page_content')
    .select('content')
    .eq('id', 'contact')
    .single()

  const is_active = existingData?.content?.is_active ?? true

  // 1. Hero
  const heroTitlePrefix = formData.get('heroTitlePrefix') as string
  const heroTitle = formData.get('heroTitle') as string
  const heroSubtitle = formData.get('heroSubtitle') as string
  const heroBtnText = formData.get('heroBtnText') as string

  // 2. Form Section & Info Card
  const formId = (formData.get('formId') as string) || DEFAULT_CONTACT_CONTENT.formSection.formId || 'contact-cta'
  const formSubmitBtnText = formData.get('formSubmitBtnText') as string
  const infoTag = formData.get('infoTag') as string
  const infoCompanyName = formData.get('infoCompanyName') as string
  const infoLocationSub = formData.get('infoLocationSub') as string
  const infoAddressLabel = formData.get('infoAddressLabel') as string
  const infoAddressValue = formData.get('infoAddressValue') as string
  const infoEmailLabel = formData.get('infoEmailLabel') as string
  const infoEmailValue = formData.get('infoEmailValue') as string
  const infoPhoneLabel = formData.get('infoPhoneLabel') as string
  const infoPhoneValue = formData.get('infoPhoneValue') as string
  const infoBgImage = formData.get('infoBgImage') as string
  const infoBgImageAlt = (formData.get('infoBgImageAlt') as string) || ''

  // 3. Social Section
  const socialTitlePrefix = formData.get('socialTitlePrefix') as string
  const socialTitle = formData.get('socialTitle') as string
  const socialSubtitle = formData.get('socialSubtitle') as string
  const socialsJson = formData.get('socialsJson') as string
  let socials: ContactSocialItem[] = DEFAULT_CONTACT_CONTENT.socialSection.socials
  try {
    if (socialsJson) {
      const parsed = JSON.parse(socialsJson)
      if (Array.isArray(parsed)) socials = parsed
    }
  } catch (e) {}



  // 4. Map Section
  const mapTitlePrefix = formData.get('mapTitlePrefix') as string
  const mapTitle = formData.get('mapTitle') as string
  const mapBtnText = formData.get('mapBtnText') as string
  const mapDirectionsUrl = formData.get('mapDirectionsUrl') as string
  const mapBuildingName = formData.get('mapBuildingName') as string
  const mapCompanyName = formData.get('mapCompanyName') as string
  const mapAddress = formData.get('mapAddress') as string
  const mapImage = formData.get('mapImage') as string
  const mapImageAlt = (formData.get('mapImageAlt') as string) || ''
  const mapMapsUrl = formData.get('mapMapsUrl') as string

  // 5. SEO & Metadata
  const seoMetaTitle = formData.get('seoMetaTitle') as string
  const seoMetaDescription = formData.get('seoMetaDescription') as string
  const seoKeywords = formData.get('seoKeywords') as string
  const seoCanonicalUrl = formData.get('seoCanonicalUrl') as string
  const seoOgImage = formData.get('seoOgImage') as string
  const seoRobots = formData.get('seoRobots') as string
  const seoOgTitle = formData.get('seoOgTitle') as string
  const seoOgDescription = formData.get('seoOgDescription') as string
  const seoTwitterCard = formData.get('seoTwitterCard') as string

  const content: ContactPageData = {
    is_active,
    hero: {
      titlePrefix: heroTitlePrefix ?? DEFAULT_CONTACT_CONTENT.hero.titlePrefix,
      title: heroTitle ?? DEFAULT_CONTACT_CONTENT.hero.title,
      subtitle: heroSubtitle ?? DEFAULT_CONTACT_CONTENT.hero.subtitle,
      btnText: heroBtnText ?? DEFAULT_CONTACT_CONTENT.hero.btnText,
    },
    formSection: {
      formId,
      projectTypes:
        existingData?.content?.formSection?.projectTypes ||
        DEFAULT_CONTACT_CONTENT.formSection.projectTypes,
      submitBtnText:
        formSubmitBtnText ?? DEFAULT_CONTACT_CONTENT.formSection.submitBtnText,
    },
    infoCard: {
      tag: infoTag ?? DEFAULT_CONTACT_CONTENT.infoCard.tag,
      companyName: infoCompanyName ?? DEFAULT_CONTACT_CONTENT.infoCard.companyName,
      locationSub: infoLocationSub ?? DEFAULT_CONTACT_CONTENT.infoCard.locationSub,
      addressLabel: infoAddressLabel ?? DEFAULT_CONTACT_CONTENT.infoCard.addressLabel,
      addressValue: infoAddressValue ?? DEFAULT_CONTACT_CONTENT.infoCard.addressValue,
      emailLabel: infoEmailLabel ?? DEFAULT_CONTACT_CONTENT.infoCard.emailLabel,
      emailValue: infoEmailValue ?? DEFAULT_CONTACT_CONTENT.infoCard.emailValue,
      phoneLabel: infoPhoneLabel ?? DEFAULT_CONTACT_CONTENT.infoCard.phoneLabel,
      phoneValue: infoPhoneValue ?? DEFAULT_CONTACT_CONTENT.infoCard.phoneValue,
      bgImage: infoBgImage ?? DEFAULT_CONTACT_CONTENT.infoCard.bgImage,
      bgImageAlt: infoBgImageAlt,
    },
    socialSection: {
      titlePrefix: socialTitlePrefix ?? DEFAULT_CONTACT_CONTENT.socialSection.titlePrefix,
      title: socialTitle ?? DEFAULT_CONTACT_CONTENT.socialSection.title,
      subtitle: socialSubtitle ?? DEFAULT_CONTACT_CONTENT.socialSection.subtitle,
      instagramCard:
        existingData?.content?.socialSection?.instagramCard ||
        DEFAULT_CONTACT_CONTENT.socialSection.instagramCard,
      socials,
    },
    mapSection: {
      titlePrefix: mapTitlePrefix ?? DEFAULT_CONTACT_CONTENT.mapSection.titlePrefix,
      title: mapTitle ?? DEFAULT_CONTACT_CONTENT.mapSection.title,
      btnText: mapBtnText ?? DEFAULT_CONTACT_CONTENT.mapSection.btnText,
      directionsUrl: mapDirectionsUrl ?? DEFAULT_CONTACT_CONTENT.mapSection.directionsUrl,
      locationCard: {
        buildingName: mapBuildingName ?? DEFAULT_CONTACT_CONTENT.mapSection.locationCard.buildingName,
        companyName: mapCompanyName ?? DEFAULT_CONTACT_CONTENT.mapSection.locationCard.companyName,
        address: mapAddress ?? DEFAULT_CONTACT_CONTENT.mapSection.locationCard.address,
        image: mapImage ?? DEFAULT_CONTACT_CONTENT.mapSection.locationCard.image,
        imageAlt: mapImageAlt,
        mapsUrl: mapMapsUrl ?? DEFAULT_CONTACT_CONTENT.mapSection.locationCard.mapsUrl,
      },
    },
    seo: {
      metaTitle: seoMetaTitle || DEFAULT_CONTACT_CONTENT.seo.metaTitle,
      metaDescription: seoMetaDescription || DEFAULT_CONTACT_CONTENT.seo.metaDescription,
      keywords: seoKeywords || DEFAULT_CONTACT_CONTENT.seo.keywords,
      canonicalUrl: seoCanonicalUrl || DEFAULT_CONTACT_CONTENT.seo.canonicalUrl,
      ogImage: seoOgImage || DEFAULT_CONTACT_CONTENT.seo.ogImage,
      robots: seoRobots || DEFAULT_CONTACT_CONTENT.seo.robots,
      ...(seoOgTitle ? { ogTitle: seoOgTitle } : {}),
      ...(seoOgDescription ? { ogDescription: seoOgDescription } : {}),
      ...(seoTwitterCard ? { twitterCard: seoTwitterCard } : {}),
    },
  }

  const inlineError = inlineMediaError(content)
  if (inlineError) return { success: false, error: inlineError }

  const { error, draftSavedAt } = await persistPageContent(supabase, 'contact', content, mode, existingData?.content)

  if (error) {
    console.error('Error updating contact page_content:', error.message)
    return { success: false, error: error.message }
  }

  if (mode === 'publish') revalidatePublicSite()
  return { success: true, draftSavedAt }
}
