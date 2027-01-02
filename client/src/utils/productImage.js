import { getCleanCategoryFallback } from './categoryImage';

const NON_GARMENT_IMAGE_PATTERNS = [
    '/vww/rate-lists/',
    '/vww/categories/',
    'rate_list',
    'shirts_AND_PENTS',
    'NIKKER_SHIRTS',
    'Vijay_Woollen_Works_',
    'corporate_unifroms',
    'industrial__uniforrms',
    'school_unifroms',
    'Apparel_Solutions',
    'Infographic'
];

/**
 * Resolves a clean, e-commerce-grade product image URL.
 * Automatically replaces scanned rate-list sheets or collage posters with dedicated
 * studio garment visuals, and applies lightweight ImageKit CDN resizing on thumbnails.
 */
export function resolveProductImage(item, { thumbnail = false } = {}) {
    const raw = String(item?.image || '').trim();
    const name = String(item?.name || '').toLowerCase();
    const slug = String(item?.slug || '').toLowerCase();
    const isNonGarment = !raw || NON_GARMENT_IMAGE_PATTERNS.some(pat => raw.includes(pat));

    let chosen = raw;
    if (isNonGarment) {
        if (name.includes('blazer') || slug.includes('blazer')) {
            chosen = name.includes('corporate') || slug.includes('corporate')
                ? '/vww/categories-clean/corporate-office-uniforms.jpg'
                : '/vww/products-clean/blazer-navy.jpg';
        } else if (name.includes('matty') || slug.includes('matty')) {
            chosen = '/vww/products-clean/school-pant-navy.jpg';
        } else if (name.includes('pant') || name.includes('trouser') || slug.includes('pant')) {
            chosen = '/vww/products-clean/school-pant-grey.jpg';
        } else if (name.includes('skirt') || slug.includes('skirt')) {
            chosen = '/vww/products-clean/school-skirt-pleated.jpg';
        } else if (name.includes('tunic') || name.includes('pinafore') || name.includes('nikker') || name.includes('short')) {
            chosen = '/vww/categories-clean/school-uniform-sets.jpg';
        } else if (name.includes('security') || slug.includes('security')) {
            chosen = '/vww/categories-clean/ncc-sainik-knitwear.jpg';
        } else if (name.includes('industrial') || name.includes('workwear')) {
            chosen = '/vww/categories-clean/industrial-workwear.jpg';
        } else if (name.includes('corporate') || name.includes('executive')) {
            chosen = '/vww/categories-clean/corporate-office-uniforms.jpg';
        } else {
            chosen = getCleanCategoryFallback(item?.category || item);
        }
    }

    if (thumbnail && /^https:\/\/ik\.imagekit\.io\/llq2q0hkx\//i.test(chosen) && !chosen.includes('?')) {
        return `${chosen}?tr=w-540,q-82,f-auto`;
    }
    return chosen;
}
