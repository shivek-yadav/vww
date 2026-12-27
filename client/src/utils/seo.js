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

function upsertHreflang(hreflang, href) {
    if (typeof document === 'undefined' || !href) return;
    let el = document.querySelector(`link[rel="alternate"][hreflang="${hreflang}"]`);
    if (!el) {
        el = document.createElement('link');
        el.setAttribute('rel', 'alternate');
        el.setAttribute('hreflang', hreflang);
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
        upsertHreflang('en-IN', canonicalUrl);
        upsertHreflang('x-default', canonicalUrl);
        upsertMeta('property', 'og:url', canonicalUrl);
    }
    if (jsonLd !== undefined) {
        setDynamicJsonLd(jsonLd);
    }
}

export const STATIC_ROUTE_SEO = {
    '/': {
        title: 'School Uniforms & Sweaters Ludhiana | Vijay Woollen Work',
        description: 'Wholesale school uniform, cashmilon sweater & blazer manufacturer in Dal Bazar, Ludhiana. Bulk logo embroidery across India.',
        keywords: 'school uniform manufacturers in Ludhiana, cashmilon sweater manufacturer Ludhiana, wholesale school sweaters Dal Bazar, school blazers tracksuits hoodies Ludhiana, Vijay Woollen Work'
    },
    '/products': {
        title: 'Uniform & Cashmilon Sweater Catalog | Vijay Woollen Work',
        description: 'Browse 300+ factory-direct cashmilon sweaters, blazers & fleece tracksuits from Dal Bazar, Ludhiana with size-wise rates.',
        keywords: 'wholesale school uniform catalog Ludhiana, cashmilon uniform sweaters price, fleece tracksuits manufacturer Ludhiana, school uniform manufacturer India'
    },
    '/about': {
        title: 'About Uniform Factory in Ludhiana | Vijay Woollen Work',
        description: 'MSME Udyam & GST registered uniform, sweater and blazer manufacturer near Dal Bazar, Ludhiana supplying schools across India.',
        keywords: 'Vijay Woollen Work Ludhiana factory, Dal Bazar uniform manufacturer, Purana Bazaar knitwear mill Ludhiana'
    },
    '/showcase': {
        title: 'Ludhiana Factory Gallery & Videos | Vijay Woollen Work',
        description: 'View Vijay Woollen Work wholesale rate lists, knitting production videos & school uniform showcase from Ludhiana, Punjab.',
        keywords: 'Vijay Woollen Work rate list PDF, Ludhiana sweater factory video, school sweater wholesale gallery'
    },
    '/wholesale-quote': {
        title: 'Bulk Uniform Quote & Fabric Samples | Vijay Woollen Work',
        description: 'Request bulk wholesale pricing and physical cashmilon or wool sample swatches directly from our Ludhiana uniform factory.',
        keywords: 'bulk school uniform quotation Ludhiana, request sweater sample Dal Bazar, wholesale uniform inquiry'
    },
    '/contact': {
        title: 'Contact Dal Bazar Ludhiana Factory | Vijay Woollen Work',
        description: 'Visit or call Vijay Woollen Work at B-V-1209, Purana Bazaar (Near Dal Bazar), Ludhiana (+91 84272 57106) for bulk orders.',
        keywords: 'Vijay Woollen Work address Ludhiana, Dal Bazar school uniform contact number, Ludhiana knitwear supplier'
    },
    '/terms-and-conditions': {
        title: 'Wholesale Terms & 5% GST Policy | Vijay Woollen Work',
        description: 'Read official wholesale trade terms, 30–50 pcs MOQ, 5% GST invoicing & Ludhiana dispatch rules for Vijay Woollen Work.',
        keywords: 'Vijay Woollen Work terms and conditions, wholesale MOQ policy, Ludhiana GST uniform billing'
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
