import { Link } from 'react-router-dom';
import { ShieldCheck, FileText, Truck, Scale, Phone, MessageCircle, ArrowRight } from 'lucide-react';
import { PageHero, useFetch } from '../../../components/UI';

const SECTIONS = [
    {
        num: '1',
        title: 'Scope & Manufacturer Identity',
        body: 'These Terms & Conditions govern all wholesale inquiries, sample swatch requests, proforma quotations, and bulk manufacturing orders placed with Vijay Woollen Work ("VWW", "Company", "We"), operating from B-V-1209, Purana Bazaar, Buhrampuri, Ludhiana - 141008, Punjab, India (GSTIN: 03AWNPV3468J1ZX · MSME Udyam Registered).'
    },
    {
        num: '2',
        title: 'Minimum Order Quantity (MOQ) & Customization',
        body: 'Wholesale mill rates apply only to orders meeting product-specific MOQs (typically 50 pieces for sweaters, t-shirts, and uniform sets; 30 pieces for blazers and heavy winter jackets; and 100 pieces for uniform accessories such as ties, belts, caps, and socks). Mix-and-match sizing within a single colorway is permitted. Orders requiring computerized school crest embroidery, jacquard borders, or custom woven neck labels carry specified per-piece customization charges.'
    },
    {
        num: '3',
        title: 'Wholesale Pricing, MRP Display, Discounts & GST Billing',
        body: 'All displayed rates are ex-factory wholesale prices from our Ludhiana manufacturing unit unless explicitly stated otherwise. Promotional discounts, storewide percentage offers, and crossed-out reference MRP values are subject to active batch availability at the time of proforma confirmation. Applicable GST (standard 5% under HSN 6103/6110 for school uniforms & winter knitwear, or as prescribed by Government tax slabs) is charged on the final Tax Invoice. Adult sizes (Size 34–44) in multi-tier sweaters may follow size-tier rate slabs confirmed on the formal GST proforma invoice.'
    },
    {
        num: '4',
        title: 'Order Confirmation & Payment Terms',
        body: 'Submitting an online order request on the website does not require immediate payment. Once specs and stock/loom capacity are verified by our factory desk, a formal Proforma Invoice is issued. Standard wholesale orders require 50% advance payment to allocate yarn and begin knitting/tailoring, with the remaining balance payable prior to dispatch or against sharing of the Transport Bilty / LR copy.'
    },
    {
        num: '5',
        title: 'Production Lead Time & Textile Tolerances',
        body: 'Standard bulk manufacturing requires approximately 7 to 14 working days depending on order volume, embroidery complexity, and peak winter season queue. In accordance with standard Ludhiana knitwear and garment industry norms, minor garment measurement tolerances (±0.5 inch) and slight dye-lot shade variations between separate production seasons may occur.'
    },
    {
        num: '6',
        title: 'Pan-India Freight Dispatch & Transit Responsibility',
        body: 'Goods are packed in moisture-proof bales/cartons and dispatched via customer-preferred road transport (V-Trans, TCI Freight, Safexpress, ARC, etc.) or Indian Railways parcel service. Freight/bilty charges are paid by the buyer directly to the transporter on delivery unless pre-agreed in writing. Once goods are handed over to the carrier and the Bilty/LR slip is uploaded to your Client Portal, transit risk rests with the carrier/consignee.'
    },
    {
        num: '7',
        title: 'Sample Pieces, Cancellations & Defect Claims',
        body: 'Buyers are encouraged to approve physical fabric swatches or a sample piece before confirming bulk custom lots. Once yarn dyeing, knitting, or crest embroidery commences on a confirmed bulk order, cancellations or modifications cannot be accepted. Customized/embroidered bulk lots are non-returnable. Any genuine manufacturing defect or quantity shortage must be reported within 7 days of parcel delivery along with clear photos/unboxing proof for factory resolution or replacement.'
    },
    {
        num: '8',
        title: 'Client Portal Accounts & Privacy',
        body: 'Accounts created via self-registration or provisioned by our factory desk provide access to order history, dispatch status, and downloadable invoices/Bilty documents. Clients are responsible for safeguarding their portal credentials. Contact, GSTIN, and shipping details are used strictly for order fulfillment, GST compliance, and dispatch communication.'
    },
    {
        num: '9',
        title: 'Governing Law & Jurisdiction',
        body: 'All transactions, quotations, invoices, and disputes arising out of orders placed with Vijay Woollen Work shall be governed by the laws of India and subject exclusively to the jurisdiction of competent courts in Ludhiana, Punjab.'
    }
];

export function TermsAndConditions() {
    const { data: pageData } = useFetch('/pages/terms');

    return (
        <>
            <PageHero
                eyebrow="WHOLESALE TRADE & MANUFACTURING POLICY"
                title={pageData?.title || 'Terms & Conditions'}
                description={pageData?.description || 'Clear factory terms covering MOQs, GST invoicing, advance production, transport bilty dispatch, and warranty policies for Vijay Woollen Work.'}
                image="/vww/branding/Vijay Woollen Works Apparel Solutions.png"
            />

            <section className="section" style={{ background: '#f8fafc', padding: 'clamp(28px, 5vw, 56px) 0 80px' }}>
                <div className="container" style={{ maxWidth: '940px' }}>
                    {/* Quick Trust Bar */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '14px', marginBottom: '28px' }}>
                        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px', display: 'flex', gap: '12px', alignItems: 'center' }}>
                            <ShieldCheck size={22} color="#1e3a8a" style={{ flexShrink: 0 }} />
                            <div>
                                <strong style={{ display: 'block', fontSize: '13.5px', color: '#0f172a' }}>GSTIN: 03AWNPV3468J1ZX</strong>
                                <small style={{ color: '#64748b', fontSize: '12px' }}>Registered MSME Udyam Mill</small>
                            </div>
                        </div>
                        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px', display: 'flex', gap: '12px', alignItems: 'center' }}>
                            <Truck size={22} color="#059669" style={{ flexShrink: 0 }} />
                            <div>
                                <strong style={{ display: 'block', fontSize: '13.5px', color: '#0f172a' }}>~7–14 Working Days</strong>
                                <small style={{ color: '#64748b', fontSize: '12px' }}>Loom Production & Bilty Dispatch</small>
                            </div>
                        </div>
                        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px', display: 'flex', gap: '12px', alignItems: 'center' }}>
                            <Scale size={22} color="#d97706" style={{ flexShrink: 0 }} />
                            <div>
                                <strong style={{ display: 'block', fontSize: '13.5px', color: '#0f172a' }}>Ludhiana Jurisdiction</strong>
                                <small style={{ color: '#64748b', fontSize: '12px' }}>Purana Bazaar, Ludhiana - 141008</small>
                            </div>
                        </div>
                    </div>

                    {/* Terms Sections Card */}
                    <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: 'clamp(18px, 4vw, 38px)', boxShadow: '0 4px 20px rgba(15, 23, 42, 0.04)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', borderBottom: '1px solid #e2e8f0', paddingBottom: '16px', marginBottom: '24px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#1e3a8a', fontWeight: '800', fontSize: '15px' }}>
                                <FileText size={18} /> Official Wholesale Supply Terms
                            </div>
                            <span style={{ fontSize: '12px', color: '#64748b', fontWeight: '600' }}>
                                Vijay Woollen Work · Ludhiana, Punjab
                            </span>
                        </div>

                        {pageData?.body && typeof pageData.body === 'string' && !pageData.body.trim().startsWith('{') ? (
                            <div style={{ fontSize: '14.5px', lineHeight: '1.8', color: '#334155', whiteSpace: 'pre-line' }}>
                                {pageData.body}
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
                                {SECTIONS.map(sec => (
                                    <article key={sec.num} style={{ borderBottom: '1px solid #f1f5f9', paddingBottom: '18px' }}>
                                        <h2 style={{ fontSize: '17px', fontWeight: '800', color: '#0f172a', margin: '0 0 8px' }}>
                                            {sec.num}. {sec.title}
                                        </h2>
                                        <p style={{ fontSize: '14px', lineHeight: '1.75', color: '#475569', margin: 0 }}>
                                            {sec.body}
                                        </p>
                                    </article>
                                ))}
                            </div>
                        )}

                        {/* Help & CTA Strip */}
                        <div style={{ marginTop: '28px', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '12px', padding: '18px 20px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '14px' }}>
                            <div>
                                <strong style={{ display: 'block', fontSize: '15px', color: '#0f172a' }}>
                                    Questions about bulk terms, GST billing, or transport?
                                </strong>
                                <span style={{ fontSize: '13px', color: '#475569' }}>
                                    Speak directly with our Ludhiana factory desk or browse our catalog.
                                </span>
                            </div>
                            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                                <a
                                    href="tel:+918427257106"
                                    style={{ background: '#1e3a8a', color: '#ffffff', padding: '10px 16px', borderRadius: '8px', fontSize: '13px', fontWeight: '700', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                                >
                                    <Phone size={14} /> +91 84272 57106
                                </a>
                                <a
                                    href="https://wa.me/918427257106?text=Hi%20Vijay%20Woollen%20Work,%20I%20have%20a%20question%20about%20your%20wholesale%20order%20terms."
                                    target="_blank"
                                    rel="noreferrer"
                                    style={{ background: '#22c55e', color: '#ffffff', padding: '10px 16px', borderRadius: '8px', fontSize: '13px', fontWeight: '700', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                                >
                                    <MessageCircle size={14} /> WhatsApp Desk
                                </a>
                                <Link
                                    to="/products"
                                    style={{ background: '#ffffff', border: '1px solid #cbd5e1', color: '#0f172a', padding: '10px 16px', borderRadius: '8px', fontSize: '13px', fontWeight: '700', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                                >
                                    Catalog <ArrowRight size={14} />
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </>
    );
}
