import { Link } from 'react-router-dom';
import { Factory, ShieldCheck, Layers, Truck, Award, MessageCircle } from 'lucide-react';

/**
 * Natural 350–450 word Manufacturer Specifications & Wholesale Guide for SEO & Buyer Confidence.
 * Automatically adapts fabric (Cashmilon, Pure Wool, Fleece, Superpoly), GSM, sizing, MOQ,
 * and customization details for the active category or product line.
 */
export function CategorySeoGuide({ categoryName = '', productName = '', itemCount = 0, minPrice = 0 }) {
    const titleTarget = productName || categoryName || 'School Uniforms, Sweaters, Blazers & Tracksuits';
    const lower = `${categoryName} ${productName}`.toLowerCase();

    const isAccessory = /(tie|belt|cap|sock|badge|sash|ribbon|accessor)/.test(lower);
    const isSweater = !isAccessory && /(sweater|pullover|cardigan|cotti|ncc|winter|knit)/.test(lower);
    const isTracksuitOrHoodie = !isAccessory && /(tracksuit|hoodie|fleece|sport|t-shirt|tshirt|polo)/.test(lower);
    const isBlazerOrSet = !isAccessory && /(blazer|shirt|pant|skirt|tunic|set|uniform)/.test(lower);

    const fabricSummary = isAccessory
        ? 'high-density jacquard satin and micro-polyester tie weaves, rust-proof buckle webbing belts, combed cotton-lycra socks, and sharp woven school crest patches'
        : isSweater
            ? '100% pure Oswal/Vardhman Cashmilon acrylic wool, blended merino pure wool, and zero-pilling 2-ply & 3-ply dyed yarns (260–380 GSM across 7GG, 10GG, and 12GG computerized knitting gauges)'
            : isTracksuitOrHoodie
                ? 'heavyweight cotton-rich 3-thread fleece (280–340 GSM), breathable honeycomb cotton/dry-fit jersey, and stretchable Superpoly (210–250 GSM) engineered for daily athletics and campus comfort'
                : isBlazerOrSet
                    ? 'breathable poly-viscose suiting, crease-resistant Raymond-grade gabardine, high-count cotton shirting fabric, and reinforced serge/cashmilon winter layers'
                    : 'Cashmilon acrylic wool, pure wool blends, heavy brushed fleece, breathable Superpoly, and institutional poly-viscose uniform fabrics';

    const sizeSummary = isAccessory
        ? 'Primary, Junior, and Senior standard uniform lengths and free-size adjustable institutional fittings'
        : isTracksuitOrHoodie
            ? 'Junior school sizes (Size 22 to 34) as well as Senior/College adult sizes (S, M, L, XL, XXL, 3XL)'
            : 'complete junior to senior age-group grading from Size 20 (Chest 24") up to Size 44 (Chest 46"), plus adult S–3XL options';

    return (
        <section
            aria-label="Wholesale Manufacturing Specifications and Ludhiana Factory Guide"
            style={{
                marginTop: '48px',
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '16px',
                padding: 'clamp(20px, 3.5vw, 34px)',
                boxShadow: '0 4px 16px rgba(15,23,42,0.03)'
            }}
        >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
                <div>
                    <span style={{ fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#1e3a8a', display: 'block', marginBottom: '4px' }}>
                        DIRECT LUDHIANA FACTORY SPECIFICATIONS &amp; BUYER GUIDE
                    </span>
                    <h2 style={{ margin: 0, fontSize: 'clamp(19px, 2.5vw, 24px)', fontWeight: '800', color: '#0f172a' }}>
                        Wholesale {titleTarget} Manufacturer in Purana Bazaar &amp; Dal Bazar, Ludhiana
                    </h2>
                </div>
                <a
                    href={`https://wa.me/918427257106?text=${encodeURIComponent(`Hi Vijay Woollen Work, I want factory rates & fabric details for ${titleTarget}.`)}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#16a34a', color: '#ffffff', padding: '10px 16px', borderRadius: '8px', fontSize: '13px', fontWeight: '700', textDecoration: 'none' }}
                >
                    <MessageCircle size={15} /> Get Factory Rate on WhatsApp
                </a>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '18px', fontSize: '14px', lineHeight: '1.7', color: '#334155' }}>
                <div>
                    <h3 style={{ fontSize: '15.5px', fontWeight: '800', color: '#0f172a', margin: '0 0 8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Layers size={16} color="#1e3a8a" /> Yarn, Fabric Quality &amp; GSM Grading
                    </h3>
                    <p style={{ margin: '0 0 10px' }}>
                        Vijay Woollen Work manufactures <strong>{titleTarget}</strong> at Purana Bazaar, Ludhiana. Each batch uses {fabricSummary}. Colors stay fast across washes without pilling or shrinkage.
                    </p>
                    <p style={{ margin: 0 }}>
                        Schools, NCC units, academies, and dealers buy direct at Ludhiana mill prices{minPrice > 0 ? ` starting from ₹${minPrice}/pc` : ''}. There are zero middleman markups.
                    </p>
                </div>

                <div>
                    <h3 style={{ fontSize: '15.5px', fontWeight: '800', color: '#0f172a', margin: '0 0 8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Factory size={16} color="#1e3a8a" /> Sizes, MOQ &amp; Custom School Embroidery
                    </h3>
                    <p style={{ margin: '0 0 10px' }}>
                        We supply <strong>{sizeSummary}</strong> with accurate chest sizing. Standard MOQ starts at <strong>30 to 50 assorted pieces per design</strong> across mixed sizes.
                    </p>
                    <p style={{ margin: 0 }}>
                        Options include computerized chest crest embroidery, jacquard neck tipping, woven labels, and clean individual polybag packing.
                    </p>
                </div>

                <div>
                    <h3 style={{ fontSize: '15.5px', fontWeight: '800', color: '#0f172a', margin: '0 0 8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Truck size={16} color="#1e3a8a" /> 5% GST Billing &amp; Pan-India Transport Dispatch
                    </h3>
                    <p style={{ margin: '0 0 10px' }}>
                        Every invoice follows 5% GST rules under GSTIN <strong>03AWNPV3468J1ZX</strong>. Stitched bales ship via road transport and railway cargo in 7 to 14 days.
                    </p>
                    <p style={{ margin: 0 }}>
                        Need samples before ordering? <Link to="/wholesale-quote" style={{ color: '#1e3a8a', fontWeight: '700', textDecoration: 'underline' }}>Request fabric swatches</Link> or browse all {itemCount > 0 ? `${itemCount} wholesale styles` : 'uniform styles'}.
                    </p>
                </div>
            </div>

            <div style={{ marginTop: '18px', paddingTop: '14px', borderTop: '1px solid #f1f5f9', display: 'flex', flexWrap: 'wrap', gap: '16px', fontSize: '12px', color: '#475569', fontWeight: '600' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <ShieldCheck size={14} color="#15803d" /> Anti-Pilling Cashmilon &amp; Wool Blends
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <Award size={14} color="#1e3a8a" /> GST: 03AWNPV3468J1ZX · MSME Udyam Certified
                </span>
                <span>Factory: B-V-1209, Purana Bazaar (Near Dal Bazar), Ludhiana - 141008</span>
            </div>
        </section>
    );
}
