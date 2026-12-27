/**
 * Centralized SEO & Meta Tag Manager for Vijay Woollen Work.
 * Keeps <title>, meta description, keywords, robots, canonical, OpenGraph,
 * Twitter cards, and dynamic JSON-LD structured data synchronized on every route.
 */

const SITE_URL = 'https://www.vijaywoollenwork.in';
const DEFAULT_IMAGE = 'https://ik.imagekit.io/llq2q0hkx/vww/branding/Vijay_Woollen_Works_Apparel_Solutions_a02145.png';
const SCHEMA_SCRIPT_ID = 'vww-dynamic-schema';

function upsertMeta(attr, key, content) {
    if (typeof document === 'undefined' || !content) return;
    let el = document.querySelector(`meta[${attr}="${key}"]`);
    if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
    }
    el.setAttribute('content', content);
}

function upsertLink(rel, href) {
    if (typeof document === 'undefined' || !href) return;
    let el = document.querySelector(`link[rel="${rel}"]`);
    if (!el) {
        el = document.createElement('link');
        el.setAttribute('rel', rel);
        document.head.appendChild(el);
    }
    el.setAttribute('href', href);
}

export function setDynamicJsonLd(schema) {
    if (typeof document === 'undefined') return;
    const existing = document.getElementById(SCHEMA_SCRIPT_ID);
    if (!schema) {
        if (existing) existing.remove();
        return;
    }
    const script = existing || document.createElement('script');
    script.id = SCHEMA_SCRIPT_ID;
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(schema);
    if (!existing) document.head.appendChild(script);
}

export function applyPageSeo({
    title,
    description,
    keywords,
    canonicalUrl,
    ogImage = DEFAULT_IMAGE,
    robots = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    jsonLd = null
}) {
    if (typeof document === 'undefined') return;

    if (title) {
        document.title = title;
        upsertMeta('property', 'og:title', title);
        upsertMeta('name', 'twitter:title', title);
    }
    if (description) {
        upsertMeta('name', 'description', description);
        upsertMeta('property', 'og:description', description);
        upsertMeta('name', 'twitter:description', description);
    }
    if (keywords) {
        upsertMeta('name', 'keywords', keywords);
    }
    if (robots) {
        upsertMeta('name', 'robots', robots);
    }
    if (ogImage) {
        const absImg = ogImage.startsWith('http') ? ogImage : `${SITE_URL}${ogImage.startsWith('/') ? '' : '/'}${ogImage}`;
        upsertMeta('property', 'og:image', absImg);
        upsertMeta('name', 'twitter:image', absImg);
    }
    if (canonicalUrl) {
        upsertLink('canonical', canonicalUrl);
        upsertMeta('property', 'og:url', canonicalUrl);
    }
    if (jsonLd !== undefined) {
        setDynamicJsonLd(jsonLd);
    }
}

export const STATIC_ROUTE_SEO = {
    '/': {
        title: 'Vijay Woollen Work | Manufacturer of School Uniforms & Winter Knitwear in Ludhiana',
        description: 'Direct Ludhiana factory wholesale supplier of School Uniform Sweaters, Blazers, Shirts, Pants, Skirts, NCC Sweaters, Tracksuits & Corporate Apparel. Pan-India GST dispatch.',
        keywords: 'Vijay Woollen Work, school uniform manufacturer Ludhiana, wholesale school sweaters, winter knitwear manufacturer, school blazers wholesale, NCC sweaters India'
    },
    '/products': {
        title: 'Wholesale School Uniform & Knitwear Catalog | Vijay Woollen Work Ludhiana',
        description: 'Browse 300+ factory-direct school uniform sweaters, full dress sets, blazers, polo t-shirts, tracksuits & ladies winter knitwear with live wholesale size-wise rates.',
        keywords: 'school uniform sweaters wholesale, uniform catalog Ludhiana, wholesale cardigan manufacturer, blazer wholesale price list, winter knitwear wholesale'
    },
    '/about': {
        title: 'About Our Ludhiana Uniform Factory (MSME & GST) | Vijay Woollen Work',
        description: 'MSME Udyam & GST registered (03AWNPV3468J1ZX) school uniform and winter knitwear manufacturing unit in Purana Bazaar, Ludhiana, Punjab serving schools across India.',
        keywords: 'Vijay Woollen Work Ludhiana factory, MSME registered uniform manufacturer, Purana Bazaar knitwear mill'
    },
    '/showcase': {
        title: 'Factory Showcase, Rate Lists & YouTube Production Videos | Vijay Woollen Work',
        description: 'View official Vijay Woollen Work wholesale rate lists, uniform manufacturing showcase photos, school sweater knitting quality, and factory videos.',
        keywords: 'Vijay Woollen Work rate list PDF, Ludhiana sweater factory video, school sweater wholesale gallery'
    },
    '/wholesale-quote': {
        title: 'Request Bulk Wholesale Quotation & Fabric Samples | Vijay Woollen Work',
        description: 'Submit wholesale bulk requirements or request physical sample swatches for school sweaters, blazers, shirts, pants, or private label manufacturing directly from Ludhiana.',
        keywords: 'bulk school uniform quotation, request sweater sample Ludhiana, wholesale uniform inquiry'
    },
    '/contact': {
        title: 'Contact Ludhiana Factory (+91 84272 57106) & Wholesale Inquiries | Vijay Woollen Work',
        description: 'Contact Vijay Woollen Work at B-V-1209, Purana Bazaar, Ludhiana (+91 84272 57106) for wholesale school uniform orders, samples, and pan-India dispatch.',
        keywords: 'Vijay Woollen Work contact number, Ludhiana school uniform supplier address'
    },
    '/terms-and-conditions': {
        title: 'Wholesale Terms & Conditions, MOQ & GST Policy | Vijay Woollen Work',
        description: 'Official wholesale trade terms, Minimum Order Quantities (MOQ), 5% GST invoicing, proforma terms, production lead time, and Ludhiana jurisdiction.',
        keywords: 'Vijay Woollen Work terms and conditions, wholesale MOQ policy, GST uniform billing'
    },
    '/cart': {
        title: 'Wholesale Quote Cart & Order Lot Builder | Vijay Woollen Work',
        description: 'Review your selected wholesale school uniforms, knitwear lots, size-wise quantities, promo discounts, and estimated 5% GST invoice before order confirmation.',
        robots: 'noindex, follow'
    },
    '/checkout': {
        title: 'Submit Wholesale Order Request & Dispatch Details | Vijay Woollen Work',
        description: 'Complete your institution details, GSTIN, pan-India transport preference, and wholesale uniform order request directly with our Ludhiana factory.',
        robots: 'noindex, follow'
    },
    '/login': {
        title: 'Client Portal Sign In | Vijay Woollen Work Wholesale',
        description: 'Sign in to your Vijay Woollen Work wholesale client account to track uniform production, download GST invoices, and manage repeat bulk orders.',
        robots: 'noindex, follow'
    },
    '/register': {
        title: 'Create Wholesale Client Account | Vijay Woollen Work',
        description: 'Register your school, distributor shop, or academy with Vijay Woollen Work for factory-direct wholesale rates, sample requests, and order tracking.',
        robots: 'noindex, follow'
    },
    '/forgot-password': {
        title: 'Reset Account Password | Vijay Woollen Work',
        description: 'Recover access to your Vijay Woollen Work wholesale client or admin account via 6-digit email OTP verification.',
        robots: 'noindex, follow'
    },
    '/reset-password': {
        title: 'Set New Password | Vijay Woollen Work',
        description: 'Securely update your Vijay Woollen Work wholesale account password.',
        robots: 'noindex, follow'
    },
    '/account': {
        title: 'Client Account & Wholesale Orders | Vijay Woollen Work',
        description: 'Manage your school or distributor profile, GSTIN, active production orders, bilty tracking, and GST invoices.',
        robots: 'noindex, nofollow'
    },
    '/admin': {
        title: 'Factory Admin & CRM Console | Vijay Woollen Work',
        description: 'Restricted factory management console for Vijay Woollen Work.',
        robots: 'noindex, nofollow'
    }
};
