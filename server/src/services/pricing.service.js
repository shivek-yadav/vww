/** Shared authoritative pricing calculation for MRP markup and storewide/per-item discounts. */
export function computeProductPricing(item, settings) {
    const basePrice = Math.max(0, Number(item?.price) || 0);
    const globalMarkupPercent = Math.min(300, Math.max(0, Number(settings?.globalMarkupPercent) || 0));
    const globalDiscountPercent = Math.min(90, Math.max(0, Number(settings?.globalDiscountPercent) || 0));
    const itemDiscountPercent = Math.min(90, Math.max(0, Number(item?.discountPercent) || 0));
    const explicitMrp = Math.max(0, Number(item?.mrp) || 0);

    const appliedDiscountPercent = itemDiscountPercent > 0 ? itemDiscountPercent : globalDiscountPercent;
    const sellingPrice = appliedDiscountPercent > 0
        ? Math.max(0, Math.round(basePrice * (1 - appliedDiscountPercent / 100)))
        : basePrice;

    const markupMrp = globalMarkupPercent > 0
        ? Math.round(basePrice * (1 + globalMarkupPercent / 100))
        : 0;

    let compareAtPrice = null;
    if (explicitMrp > sellingPrice) {
        compareAtPrice = explicitMrp;
    } else if (markupMrp > sellingPrice) {
        compareAtPrice = markupMrp;
    } else if (appliedDiscountPercent > 0 && basePrice > sellingPrice) {
        compareAtPrice = basePrice;
    }

    const hasDiscount = Boolean(compareAtPrice && compareAtPrice > sellingPrice);
    const discountPercent = !hasDiscount
        ? 0
        : (explicitMrp <= sellingPrice && markupMrp <= sellingPrice && appliedDiscountPercent > 0
            ? Math.round(appliedDiscountPercent * 10) / 10
            : Math.max(1, Math.round(((compareAtPrice - sellingPrice) / compareAtPrice) * 100)));

    return {
        basePrice,
        sellingPrice,
        compareAtPrice,
        hasDiscount,
        discountPercent
    };
}
