// Prescription weight-management drugs are not sold on Coupang. Articles about them (and the
// research briefing category) must not carry automatic Coupang product cards: dosing text next to
// supplement affiliate cards is an AdSense / medical-advertising risk. General supplement and
// health posts (symptom, choose, nutrient, food, lifestage, gift) keep their Coupang cards.
export const PRESCRIPTION_DRUG =
  /펜터민|토피라메이트|세마글루티드|터제파타이드|티르제파타이드|리라글루티드|위고비|삭센다|마운자로|젭바운드|오젬픽|날트렉손|부프로피온|처방약|전문의약품|비만\s?치료제|GLP-?1|나비약|다이어트\s?주사|지방분해\s?주사|tirzepatide|semaglutide|phentermine|liraglutide|naltrexone|glp-?1|obesity-medication|diet-injection|weight-management-guide/i

type PostIdentity = { title?: string | null; slug?: string | null }

export const isPrescriptionDrugPost = (post: PostIdentity) =>
  PRESCRIPTION_DRUG.test(post.title ?? '') || PRESCRIPTION_DRUG.test(post.slug ?? '')

// True for the research category or any prescription-drug article: no automatic Coupang CTA
// (top, middle, before the conclusion, ArticleEnd) and no product cards/banners inside the body.
export const isProductFreePost = (categorySlug: string | null | undefined, post: PostIdentity) =>
  categorySlug === 'research' || isPrescriptionDrugPost(post)
