export function getProductSizeProfile(item) {
    const text = `${item?.name || ''} ${item?.category?.name || ''}`.toLowerCase();
    const moq = Math.max(1, Number(item?.prepMinutes) || 50);

    if (
        text.includes('tie') ||
        text.includes('cap') ||
        text.includes('muffler') ||
        text.includes('belt') ||
        text.includes('sock') ||
        text.includes('badge') ||
        text.includes('accessory')
    ) {
        return {
            sizeMode: 'accessory',
            sizeRange: 'Free Size',
            moq,
            defaultBreakdown: { 'Standard / Free Size': moq }
        };
    }

    if (
        text.includes('hoodie') ||
        text.includes('tracksuit') ||
        text.includes('t-shirt') ||
        text.includes('tshirt') ||
        text.includes('polo') ||
        text.includes('jacket') ||
        text.includes('corporate') ||
        text.includes('industrial')
    ) {
        const qM = Math.round(moq * 0.4);
        const qL = Math.round(moq * 0.4);
        const qXL = Math.max(1, moq - qM - qL);
        return {
            sizeMode: 'alpha',
            sizeRange: 'Sizes S–3XL',
            moq,
            defaultBreakdown: { 'M (38)': qM, 'L (40)': qL, 'XL (42)': qXL }
        };
    }

    const q26 = Math.round(moq * 0.2);
    const q28 = Math.round(moq * 0.3);
    const q30 = Math.round(moq * 0.3);
    const q32 = Math.max(1, moq - q26 - q28 - q30);
    return {
        sizeMode: 'numeric',
        sizeRange: 'Sizes 20–42',
        moq,
        defaultBreakdown: { 'Size 26': q26, 'Size 28': q28, 'Size 30': q30, 'Size 32': q32 }
    };
}
