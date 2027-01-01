import { post as form2021Display } from './articles/form-20-21-drug-licence-pharmacist-display-guide';
import { post as freeOnlinePage } from './articles/free-online-page-medical-store-uttar-pradesh';
import { post as counterQrGuide } from './articles/pharmacy-billing-counter-qr-code-guide';
import { post as upFsdaRequirements } from './articles/up-fsda-pharmacy-website-requirements-2026';
import { post as hindiGuide } from './articles/up-medical-store-online-page-hindi-guide';
import { post as weeklyStockCsv } from './articles/weekly-medicine-stock-list-csv-guide';
import type { BlogPost } from './types';

export const ALL_POSTS: BlogPost[] = [
  upFsdaRequirements,
  freeOnlinePage,
  counterQrGuide,
  weeklyStockCsv,
  form2021Display,
  hindiGuide,
];

export function getPostBySlug(slug: string): BlogPost | undefined {
  return ALL_POSTS.find((post) => post.slug === slug);
}
