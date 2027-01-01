export interface BlogFaq {
  question: string;
  answer: string;
}

export interface BlogSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  subSections?: { heading: string; paragraphs: string[]; bullets?: string[] }[];
  table?: { headers: string[]; rows: string[][] };
}

export interface BlogPost {
  slug: string;
  title: string;
  metaTitle: string;
  metaDescription: string;
  lang: 'en' | 'hi';
  publishedAt: string;
  updatedAt: string;
  author: { name: string; role: string };
  category: string;
  primaryKeyword: string;
  secondaryKeywords: string[];
  readingMinutes: number;
  tldr: string;
  definitionHeading: string;
  definitionSentence: string;
  sections: BlogSection[];
  faqs: BlogFaq[];
  relatedSlugs: string[];
  ctaHeading: string;
  ctaBody: string;
}
