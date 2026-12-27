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

    const isSweater = /(sweater|pullover|cardigan|cotti|ncc|winter|knit)/.test(lower);
    const isTracksuitOrHoodie = /(tracksuit|hoodie|fleece|sport|t-shirt|tshirt|polo)/.test(lower);
    const isBlazerOrSet = /(blazer|shirt|pant|skirt|tunic|set|uniform)/.test(lower);

    const fabricSummary = isSweater
        ? '100% pure Oswal/Vardhman Cashmilon acrylic wool, blended merino pure wool, and zero-pilling 2-ply & 3-ply dyed yarns (260–380 GSM across 7GG, 10GG, and 12GG computerized knitting gauges)'
        : isTracksuitOrHoodie
            ? 'heavyweight cotton-rich 3-thread fleece (280–340 GSM), breathable honeycomb cotton/dry-fit jersey, and stretchable Superpoly (210–250 GSM) engineered for daily athletics and campus comfort'
            : isBlazerOrSet
                ? 'breathable poly-viscose suiting, crease-resistant Raymond-grade gabardine, high-count cotton shirting fabric, and reinforced serge/cashmilon winter layers'
                : 'Cashmilon acrylic wool, pure wool blends, heavy brushed fleece, breathable Superpoly, and institutional poly-viscose uniform fabrics';

    const sizeSummary = isTracksuitOrHoodie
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
                        Vijay Woollen Work manufactures and supplies institutional <strong>{titleTarget}</strong> directly from our production unit at Purana Bazaar (near Dal Bazar), Ludhiana, Punjab. Every lot is produced using {fabricSummary} so colors remain fast across multiple winter washes without lint pilling or shrinkage.
                    </p>
                    <p style={{ margin: 0 }}>
                        Whether you procure seasonal school uniforms for private academies, Sainik/NCC battalions, corporate teams, or retail uniform counters{minPrice > 0 ? ` (starting wholesale rates from ₹${minPrice}/pc)` : ''}, you receive genuine Ludhiana mill pricing without middleman markups.
                    </p>
                </div>

                <div>
                    <h3 style={{ fontSize: '15.5px', fontWeight: '800', color: '#0f172a', margin: '0 0 8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Factory size={16} color="#1e3a8a" /> Sizes, MOQ &amp; Custom School Embroidery
                    </h3>
                    <p style={{ margin: '0 0 10px' }}>
                        Our factory supports <strong>{sizeSummary}</strong> with accurate chest and length measurements across every size tier. Standard Minimum Order Quantity (MOQ) is flexible at <strong>30 to 50 assorted pieces per design/colorway</strong>, making it easy for uniform dealers and school committees to place mixed-size orders.
                    </p>
                    <p style={{ margin: 0 }}>
                        Customization options include computerized multi-head left-chest crest embroidery, jacquard collar/cuff tipping stripes, custom button colors, woven neck brand labels, and individual polybag packing ready for school counter distribution.
                    </p>
                </div>

                <div>
                    <h3 style={{ fontSize: '15.5px', fontWeight: '800', color: '#0f172a', margin: '0 0 8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Truck size={16} color="#1e3a8a" /> 5% GST Billing &amp; Pan-India Transport Dispatch
                    </h3>
                    <p style={{ margin: '0 0 10px' }}>
                        Operating under GSTIN <strong>03AWNPV3468J1ZX</strong> and MSME Udyam registration, all orders include formal HSN-compliant tax invoices (5% GST where applicable). Moisture-proof stitched bales are dispatched nationwide from Ludhiana via trusted B2B road transporters (TCI, V-Trans, Safexpress, VRL, BRL) and railway parcel services within 7–14 working days.
                    </p>
                    <p style={{ margin: 0 }}>
                        Need to inspect fabric hand-feel before committing a bulk season contract? <Link to="/wholesale-quote" style={{ color: '#1e3a8a', fontWeight: '700', textDecoration: 'underline' }}>Request a physical fabric swatch or quotation</Link> or explore our {itemCount > 0 ? `${itemCount} listed styles` : 'complete uniform catalog'}.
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
