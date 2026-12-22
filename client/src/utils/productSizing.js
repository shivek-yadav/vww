export function detectDefaultColor(item) {
    const n = String(item?.name || '').toLowerCase();
    if (n.includes('grey') || n.includes('gray')) return 'Steel Grey';
    if (n.includes('maroon') || n.includes('wine') || n.includes('burgundy') || n.includes('red')) return 'Maroon';
    if (n.includes('green')) return 'Bottle Green';
    if (n.includes('black')) return 'Black';
    if (n.includes('camel') || n.includes('brown') || n.includes('coffee') || n.includes('khaki')) return 'Camel / Brown';
    if (n.includes('white') || n.includes('ivory') || n.includes('cream')) return 'White / Cream';
    if (n.includes('royal')) return 'Royal Blue';
    return 'Navy Blue';
}

export function getTechnicalSpecs(item) {
    const text = `${item?.name || ''} ${item?.category?.name || ''} ${item?.description || ''}`.toLowerCase();

    if (text.includes('tie') || text.includes('cap') || text.includes('muffler') || text.includes('belt') || text.includes('sock') || text.includes('accessory')) {
        return {
            heading: 'Accessory Specifications',
            specs: [
                { label: 'Material Grade', value: 'High-Density Microfiber / Woollen Rib' },
                { label: 'Sizing Fit', value: 'Universal / Standard School Fit' },
                { label: 'Stitch & Finish', value: 'Reinforced Seam & Fade-Proof Dye' },
                { label: 'Custom Branding', value: 'Jacquard Crest & Custom Color Stripes' }
            ]
        };
    }

    if (text.includes('hoodie') || text.includes('sweatshirt') || text.includes('fleece') || text.includes('tracksuit')) {
        return {
            heading: 'Fleece & Sportswear Specifications',
            specs: [
                { label: 'Fabric GSM', value: text.includes('tracksuit') ? '240–280 GSM Superpoly / NS Lycra' : '320+ GSM Brushed Cotton-Fleece' },
                { label: 'Treatment', value: 'Bio-Washed & Pre-Shrunk Finish' },
                { label: 'Stitching', value: 'Double-Needle Reinforced Coverstitch' },
                { label: 'Color Fastness', value: 'Grade 4+ Lab Tested (No Bleed)' }
            ]
        };
    }

    if (text.includes('t-shirt') || text.includes('tshirt') || text.includes('polo') || text.includes('collar')) {
        return {
            heading: 'Polo & T-Shirt Specifications',
            specs: [
                { label: 'Fabric GSM', value: '220–240 GSM Matty / PC Pique' },
                { label: 'Collar & Cuff', value: 'Zero-Curl Ribbed Collar with Tipping' },
                { label: 'Breathability', value: 'All-Season Sweat-Wicking Knit' },
                { label: 'Color Fastness', value: 'Reactive Fast Dyes (School Wash Safe)' }
            ]
        };
    }

    if (text.includes('blazer') || text.includes('shirt') || text.includes('pant') || text.includes('skirt') || text.includes('tunic') || text.includes('uniform set') || text.includes('corporate') || text.includes('industrial')) {
        return {
            heading: 'Uniform & Tailoring Specifications',
            specs: [
                { label: 'Fabric Quality', value: text.includes('blazer') ? 'Heavy Raymond-Grade Serge / Suiting' : 'T/C Suiting / Durable Twill & Matty' },
                { label: 'Tailoring', value: '5-Thread Overlock & Reinforced Bar-Tack' },
                { label: 'Hardware', value: 'Anti-Rust Brass / Matte Buttons & Zip' },
                { label: 'Color Fastness', value: 'Vat-Dyed High Wash Durability' }
            ]
        };
    }

    return {
        heading: 'Technical Knitwear Specifications',
        specs: [
            { label: 'Yarn Blend', value: '100% Pure Acrylic / Cashmilon-Wool Blend' },
            { label: 'Knitting Gauge', value: '10GG / 12GG Computerized Flat Knit' },
            { label: 'Anti-Pilling Grade', value: 'Grade 4+ Tested (Lint Resistant)' },
            { label: 'Dyeing Fastness', value: 'Reactive Fast Colors (No Bleed)' }
        ]
    };
}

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
        sizeRange: 'Sizes 20–44',
        moq,
        defaultBreakdown: { 'Size 26': q26, 'Size 28': q28, 'Size 30': q30, 'Size 32': q32 }
    };
}
