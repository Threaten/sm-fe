/**
 * Website content types. They mirror the Payload schema in sm-be one-to-one
 * (see sm-be/DB_MAP.md), after normalisation in lib/cms.ts:
 * uploads become `Image`, single-field arrays become plain string lists.
 */

/** `width`/`height` come with CMS uploads and let the site serve resized copies (components/CmsImage.tsx). */
export type Image = { url: string; alt: string; width?: number | null; height?: number | null };
/** An uploaded video (Videos collection), as used in rich text. */
export type Video = { url: string; title: string; mimeType?: string | null; poster?: Image | null };
export type Accent = "red" | "black";
export type Link = { label: string; href: string };

/** Per-page search and link-preview overrides; empty values fall back to the page content. */
export type Seo = { title?: string | null; description?: string | null; image?: Image | null; noIndex?: boolean | null };

export type PageIntro = {
  eyebrow: string;
  title: string;
  copy: string;
  accent: Accent;
};

export type Course = {
  id?: string;
  /** From the CMS; the sitemap's lastmod. */
  updatedAt?: string;
  slug: string;
  title: string;
  accent: Accent;
  level: string;
  summary: string;
  image: Image;
  imageCaption: string;
  duration: string;
  classSize: string;
  nextIntake: string;
  location: string;
  schedule: string;
  price: string;
  promotionPrice?: string | null;
  /** ISO time the promotion ends (CMS "Promotion ends at"). Optional; the course page counts down to it. */
  promotionEndsAt?: string | null;
  /** Longer introduction for the "About this course" section. Optional. */
  description?: string | null;
  /** Day-by-day rows for the "Course details" section. Optional; hidden when empty. No label → numbered automatically. */
  details?: { label?: string | null; value: string }[];
  /** What students walk away with. Optional; the section is hidden when empty. */
  outcomes?: { title: string; description?: string | null }[];
  /** Stages ("Giai đoạn 1") of lessons ("Buổi 1"). One unlabelled stage when the course has none. */
  syllabus: SyllabusStage[];
  /** Photos and clips from real classes, in CMS order. Optional; the section is hidden when empty. */
  classMedia?: ClassMediaItem[];
  seo?: Seo;
};

export type SyllabusLesson = { label?: string | null; title: string; description?: string | null };
export type SyllabusStage = { label?: string | null; title?: string | null; lessons: SyllabusLesson[] };

/** One entry of a course's class gallery: either a photo or a video. */
export type ClassMediaItem =
  | { kind: "image"; image: Image; caption?: string | null }
  | { kind: "video"; video: Video; caption?: string | null };

export type StaffMember = {
  /** From the CMS; the sitemap's lastmod. */
  updatedAt?: string;
  slug: string;
  name: string;
  shortName: string;
  role: string;
  note: string;
  image: Image;
  quote: string;
  bio: string[];
  teachingFocus: string;
  specialties: string[];
  favoritePour: string;
  achievements: { year: string; title: string; organization: string }[];  seo?: Seo;
};

/** A node of a Lexical rich-text field. Upload nodes carry their resolved `image`. */
export type RichTextNode = {
  type: string;
  children?: RichTextNode[];
  text?: string;
  /** Text colour etc. from the editor: { color: "brand" } */
  $?: { color?: string };
  format?: number | string;
  tag?: string;
  listType?: string;
  fields?: {
    linkType?: string;
    url?: string;
    newTab?: boolean;
    doc?: { relationTo?: string; value?: unknown };
    /** Optional line under an uploaded video. */
    caption?: string | null;
  };
  /** Upload nodes: which collection the file is from. */
  relationTo?: string;
  image?: Image | null;
  video?: Video | null;
};
export type RichText = { root: RichTextNode } | null;

export type NewsPost = {
  id?: string;
  /** From the CMS; the sitemap's lastmod. */
  updatedAt?: string;
  slug: string;
  title: string;
  accent: Accent;
  publishedAt: string;
  excerpt: string;
  image: Image;
  imageCaption?: string | null;
  /** Marked "Featured post" in the CMS: shown first on the News page. At most one post. */
  featured?: boolean | null;
  /** Left out of list requests; only the detail page loads it. */
  content?: RichText;
  seo?: Seo;
};

export type Service = { title: string; label: string; copy: string; image: Image };
export type GalleryItem = { image: Image; caption: string };
export type Testimonial = { quote: string; author: string; role: string };

export type SocialLink = { platform: string; label?: string | null; url: string };

export type SiteSettings = {
  announcementBar: { enabled: boolean; message: string; linkLabel?: string | null; linkHref?: string | null };
  navigation: Link[];
  headerCta: Link;
  contact: { address: string; mapUrl: string; email: string; phone: string; hours: string };
  /** In display order. `label` is optional; the website then shows the platform name. */
  socialLinks: SocialLink[];
  footer: {
    tagline: string;
    headline: string;
    ctaLabel: string;
    addressLabel: string;
    hoursLabel: string;
    contactLabel: string;
    linksLabel: string;
    copyright: string;
  };
  /** Uploaded logos; null shows the built-in wordmark. */
  logo: { image: Image | null; imageOnDark: Image | null };
  seo: {
    siteName: string;
    description: string;
    shareImage: Image;
    /** Public origin such as https://skillandmix.com; needed for canonical links and the sitemap. */
    siteUrl?: string | null;
    keywords?: string | null;
    favicon: Image | null;
    noIndex?: boolean | null;
  };
  theme: { white: string; black: string; red: string };
};

export type HomePage = {
  hero: {
    kickerLeft: string;
    kickerRight: string;
    titleLineOne: string;
    titleWord: string;
    titleEmphasis: string;
    titleLineThree: string;
    summary: string;
    buttonLabel: string;
    imageLeft: Image;
    imageRight: Image;
    burst: string;
    note: string;
  };
  marquee: string;
  manifesto: { eyebrow: string; title: string; copy: string; image: Image; stamp: string; linkLabel: string };
  /** `person` is a staff slug in the fallback and a populated doc from the CMS. */
  featuredInstructor: { eyebrow: string; title: string; person: StaffMember | string; linkLabel: string };
  featuredCourses: { eyebrow: string; title: string; linkLabel: string };
  testimonials: { eyebrow: string };
  /** Longer keyword text under the courses ("học bartender TP.HCM"), plus a FAQ. */
  guide: {
    eyebrow: string;
    title: string;
    intro: string;
    sections: { heading: string; body: string; linkLabel?: string | null; linkHref?: string | null }[];
  };
  faq: { eyebrow: string; title: string; items: { question: string; answer: string }[] };
  seo?: Seo;
};

export type AboutPage = {
  intro: PageIntro;
  story: {
    eyebrow: string;
    title: string;
    copy: string;
    imageOne: Image;
    imageTwo: Image;
    imageOneCaption: string;
    stamp: string;
  };
  marquee: string;
  values: { title: string; items: { title: string; copy: string }[] };  seo?: Seo;
};

export type CoursesPage = {
  intro: PageIntro;
  catalog: { viewCourseLabel: string; stickerLabel: string };
  marquee: string;
  faq: { eyebrow: string; title: string; items: { question: string; answer: string }[] };
  help: { eyebrow: string; title: string; linkLabel: string };
  detail: {
    backLabel: string;
    durationLabel: string;
    tuitionLabel: string;
    classSizeLabel: string;
    reserveLabel: string;
    aboutEyebrow: string;
    aboutTitle: string;
    detailsEyebrow: string;
    detailsTitle: string;
    detailsDayLabel: string;
    outcomesEyebrow: string;
    outcomesTitle: string;
    outcomesCopy: string;
    classMediaEyebrow: string;
    classMediaTitle: string;
    classMediaCopy: string;
    syllabusEyebrow: string;
    syllabusTitle: string;
    syllabusCopy: string;
    intakeLabel: string;
    scheduleLabel: string;
    locationLabel: string;
    promotionLabel: string;
    savingLabel: string;
    promotionEndsLabel: string;
    countdownDays: string;
    countdownHours: string;
    countdownMinutes: string;
    countdownSeconds: string;
  };  seo?: Seo;
};

export type TeamPage = {
  intro: PageIntro;
  cardLinkLabel: string;
  note: { eyebrow: string; title: string; copy: string; linkLabel: string };
  profile: {
    backLabel: string;
    profileLabel: string;
    stamp: string;
    bioLabel: string;
    achievementsEyebrow: string;
    achievementsTitle: string;
    practiceEyebrow: string;
    practiceTitle: string;
    offDutyLabel: string;
    favoritePourLabel: string;
    nextLabel: string;
  };  seo?: Seo;
};

export type ServicesPage = {
  intro: PageIntro;
  itemLinkLabel: string;
  banner: { eyebrow: string; title: string };  seo?: Seo;
};

export type NewsPage = {
  intro: PageIntro;
  readMoreLabel: string;
  emptyLabel: string;
  featuredLabel: string;
  detail: { backLabel: string; publishedLabel: string; moreTitle: string };  seo?: Seo;
};

export type GalleryPage = {
  intro: PageIntro;
  graffiti: string;
  social: { copy: string };  seo?: Seo;
};

export type ContactPage = {
  intro: PageIntro;
  panels: {
    visitTitle: string;
    visitLinkLabel: string;
    emailTitle: string;
    emailNote: string;
    phoneTitle: string;
  };
  form: {
    eyebrow: string;
    title: string;
    nameLabel: string;
    phoneLabel: string;
    coursesLabel: string;
    messageLabel: string;
    messagePlaceholder: string;
    submitLabel: string;
    successTitle: string;
    successCopy: string;
  };  seo?: Seo;
};

type Optional = string | null | undefined;

/** The academy's legal details (CMS: Privacy policy → Company); each line shows once filled in */
export type CompanyInfo = {
  title?: Optional;
  legalNameLabel?: Optional; legalName?: Optional;
  taxCodeLabel?: Optional; taxCode?: Optional;
  representativeLabel?: Optional; representative?: Optional;
  addressLabel?: Optional; address?: Optional;
  phoneLabel?: Optional; phone?: Optional;
  emailLabel?: Optional; email?: Optional;
};

/** The form for data requests at the end of the policy (CMS: Privacy policy → Data request form) */
export type DataRequestFormText = {
  title?: Optional;
  intro?: Optional;
  nameLabel?: Optional;
  phoneLabel?: Optional;
  emailLabel?: Optional;
  typeLabel?: Optional;
  detailsLabel?: Optional;
  types?: Partial<Record<"access" | "correct" | "delete" | "withdraw" | "other", Optional>> | null;
  submitLabel?: Optional;
  successText?: Optional;
  errorText?: Optional;
  requiredText?: Optional;
};

/** /chinh-sach-bao-mat (CMS: Privacy policy) and the consent line that links to it */
export type PrivacyPage = {
  intro: PageIntro;
  content?: RichText;
  updatedOn?: string | null;
  links: { linkLabel: string; consent: string; updatedLabel: string };
  requestForm?: DataRequestFormText | null;
  company?: CompanyInfo | null;
  seo?: Seo;
};

/** /dieu-khoan-su-dung (CMS: Terms of use) */
export type TermsPage = {
  intro: PageIntro;
  content?: RichText;
  updatedOn?: string | null;
  linkLabel: string;
  seo?: Seo;
};

export type PopupSlide = {
  active: boolean;
  displayMode: "image" | "video";
  title: string;
  eyebrow?: string | null;
  copy?: string | null;
  image?: Image | null;
  ctaLabel?: string | null;
  ctaHref?: string | null;
  videoUrl?: string | null;
};

export type EntryPopup = { enabled: boolean; dismissLabel: string; slides: PopupSlide[] };
