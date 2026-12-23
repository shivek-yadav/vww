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

export function computeSizePricing(item, sizeLabel, settings) {
    const list = Array.isArray(item?.sizeRates) ? item.sizeRates : [];
    const key = String(sizeLabel || '').trim().toLowerCase();
    const matched = list.find(sr => String(sr?.size || '').trim().toLowerCase() === key);
    const rate = matched && Number.isFinite(Number(matched.rate)) ? Number(matched.rate) : Number(item?.price || 0);
    return computeProductPricing({ ...item, price: rate }, settings);
}

export function computeOrderItemPricing(item, sizeBreakdown, totalQuantity, hasEmbroidery, settings) {
    const embroideryFee = hasEmbroidery ? 15 : 0;
    const list = Array.isArray(item?.sizeRates) ? item.sizeRates : [];
    const entries = sizeBreakdown && typeof sizeBreakdown === 'object'
        ? Object.entries(sizeBreakdown).filter(([, qty]) => Number(qty) > 0)
        : [];

    if (list.length > 0 && entries.length > 0) {
        let lineSubtotal = 0;
        let countedQty = 0;
        for (const [sizeName, rawQty] of entries) {
            const qty = Math.max(0, Math.round(Number(rawQty) || 0));
            if (qty <= 0) continue;
            const unitRate = computeSizePricing(item, sizeName, settings).sellingPrice + embroideryFee;
            lineSubtotal += unitRate * qty;
            countedQty += qty;
        }
        const remainingQty = Math.max(0, Number(totalQuantity || 0) - countedQty);
        if (remainingQty > 0) {
            const fallbackUnit = computeProductPricing(item, settings).sellingPrice + embroideryFee;
            lineSubtotal += fallbackUnit * remainingQty;
            countedQty += remainingQty;
        }
        const qtyForAvg = countedQty > 0 ? countedQty : Math.max(1, Number(totalQuantity) || 1);
        return {
            lineSubtotal: Math.round(lineSubtotal * 100) / 100,
            unitPrice: Math.round((lineSubtotal / qtyForAvg) * 100) / 100
        };
    }

    const unitPrice = Math.round((computeProductPricing(item, settings).sellingPrice + embroideryFee) * 100) / 100;
    return {
        lineSubtotal: Math.round(unitPrice * Math.max(1, Number(totalQuantity) || 1) * 100) / 100,
        unitPrice
    };
}

