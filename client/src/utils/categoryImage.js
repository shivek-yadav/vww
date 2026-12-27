/**
 * Resolves clean dedicated studio category images for Vijay Woollen Work.
 * Automatically upgrades legacy collage/infographic category URLs to crisp,
 * single-subject category product visuals while honoring custom admin uploads.
 */

const CLEAN_CATEGORY_IMAGE_BY_SLUG = {
    'hoodies-tracksuits': '/vww/categories-clean/tracksuits-fleece-hoodies.jpg',
    'sleeveless-sweaters': '/vww/categories-clean/half-sleeve-sweaters.jpg',
    'school-uniforms': '/vww/categories-clean/school-sweaters.jpg',
    'school-uniform-sets': '/vww/categories-clean/school-uniform-sets.jpg',
    'ladies-winter-wear': '/vww/categories-clean/ladies-koti-cardigans.jpg',
    'uniform-accessories': '/vww/categories-clean/uniform-accessories.jpg',
    'ncc-sainik-knitwear': '/vww/categories-clean/ncc-sainik-knitwear.jpg',
    'college-uniforms': '/vww/categories-clean/college-polo-tshirts.jpg',
    'winter-sweaters': '/vww/categories-clean/fancy-half-zip-sweaters.jpg',
    'corporate-uniforms': '/vww/categories-clean/corporate-office-uniforms.jpg',
    'industrial-uniforms': '/vww/categories-clean/industrial-workwear.jpg'
};

const LEGACY_COLLAGE_PATTERNS = [
    '/vww/categories/',
    'Vijay_Woollen_Works_',
    'school_unifroms_',
    'corporate_unifroms_',
    'Private_Label_Apparel_Manufacturing_Infographic',
    'Vijay_College_Uniforms_Collection',
    'security_And_public_safety_unifroms',
    'Apparel_Solutions'
];

export function getCleanCategoryFallback(cat) {
    const slug = String(cat?.slug || '').trim().toLowerCase();
    if (slug && CLEAN_CATEGORY_IMAGE_BY_SLUG[slug]) {
        return CLEAN_CATEGORY_IMAGE_BY_SLUG[slug];
    }

    const name = String(cat?.name || '').toLowerCase();
    if (name.includes('tracksuit') || name.includes('fleece') || name.includes('hoodie')) {
        return CLEAN_CATEGORY_IMAGE_BY_SLUG['hoodies-tracksuits'];
    }
    if (name.includes('half-sleeve') || name.includes('sleeveless')) {
        return CLEAN_CATEGORY_IMAGE_BY_SLUG['sleeveless-sweaters'];
    }
    if (name.includes('uniform set') || name.includes('blazer') || name.includes('skirt') || name.includes('dress')) {
        return CLEAN_CATEGORY_IMAGE_BY_SLUG['school-uniform-sets'];
    }
    if (name.includes('koti') || name.includes('cardigan') || name.includes('ladies') || name.includes('kurti')) {
        return CLEAN_CATEGORY_IMAGE_BY_SLUG['ladies-winter-wear'];
    }
    if (name.includes('accessor') || name.includes('tie') || name.includes('cap')) {
        return CLEAN_CATEGORY_IMAGE_BY_SLUG['uniform-accessories'];
    }
    if (name.includes('ncc') || name.includes('sainik')) {
        return CLEAN_CATEGORY_IMAGE_BY_SLUG['ncc-sainik-knitwear'];
    }
    if (name.includes('polo') || name.includes('college') || name.includes('collar')) {
        return CLEAN_CATEGORY_IMAGE_BY_SLUG['college-uniforms'];
    }
    if (name.includes('fancy') || name.includes('half-zip') || name.includes('designer')) {
        return CLEAN_CATEGORY_IMAGE_BY_SLUG['winter-sweaters'];
    }
    if (name.includes('corporate') || name.includes('office')) {
        return CLEAN_CATEGORY_IMAGE_BY_SLUG['corporate-uniforms'];
    }
    if (name.includes('industrial') || name.includes('workwear')) {
        return CLEAN_CATEGORY_IMAGE_BY_SLUG['industrial-uniforms'];
    }
    if (name.includes('school') || name.includes('sweater')) {
        return CLEAN_CATEGORY_IMAGE_BY_SLUG['school-uniforms'];
    }
    return CLEAN_CATEGORY_IMAGE_BY_SLUG['school-uniforms'];
}

export function resolveCategoryImage(cat, firstProductImage = '') {
    const raw = String(cat?.image || '').trim();
    const isLegacyCollage = !raw || LEGACY_COLLAGE_PATTERNS.some(pattern => raw.includes(pattern));
    if (!isLegacyCollage) {
        return raw;
    }
    if (cat?.slug && CLEAN_CATEGORY_IMAGE_BY_SLUG[String(cat.slug).trim().toLowerCase()]) {
        return CLEAN_CATEGORY_IMAGE_BY_SLUG[String(cat.slug).trim().toLowerCase()];
    }
    return getCleanCategoryFallback(cat) || firstProductImage || CLEAN_CATEGORY_IMAGE_BY_SLUG['school-uniforms'];
}
