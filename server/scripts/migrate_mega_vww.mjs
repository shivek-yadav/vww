import dotenv from 'dotenv';
dotenv.config({ path: 'c:/dakshayani/Dakshayani_Premium_MERN_MVC/server/.env' });
import dns from 'node:dns';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import ImageKit from 'imagekit';

import {
  User,
  Category,
  MenuItem,
  GalleryImage,
  FAQ,
  Testimonial,
  PageContent,
  SiteSettings,
  Coupon,
  Order,
  Booking,
  Inquiry,
  ActivityLog,
} from '../src/models/index.js';

try {
  dns.setServers(['8.8.8.8', '8.8.4.4']);
} catch {
  // ignore
}

const ROOT_MEGA = 'c:/mega/vww';
const LOCAL_DB_PATH = 'c:/dakshayani/Dakshayani_Premium_MERN_MVC/server/src/data/local_db.json';
const CACHE_PATH = 'C:/Users/Shivek/.gemini/antigravity/brain/aa2fd8e3-02ca-4020-88c3-8b3597ea8881/scratch/ik_upload_cache.json';

const ik = new ImageKit({
  publicKey: process.env.IMAGEKIT_PUBLIC_KEY,
  privateKey: process.env.IMAGEKIT_PRIVATE_KEY,
  urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT,
});

const slugify = (str) =>
  String(str || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const loadCache = () => {
  try {
    if (fs.existsSync(CACHE_PATH)) {
      return JSON.parse(fs.readFileSync(CACHE_PATH, 'utf8'));
    }
  } catch {
    // ignore
  }
  return {};
};

const saveCache = (cache) => {
  fs.mkdirSync(path.dirname(CACHE_PATH), { recursive: true });
  fs.writeFileSync(CACHE_PATH, JSON.stringify(cache, null, 2), 'utf8');
};

const uploadCache = loadCache();

async function uploadToImageKit(absPath, ikFolder, desiredName = null) {
  const buf = fs.readFileSync(absPath);
  const md5 = crypto.createHash('md5').update(buf).digest('hex');

  if (uploadCache[md5]?.url) {
    return uploadCache[md5];
  }

  const ext = path.extname(absPath).toLowerCase() || '.png';
  const baseRaw = desiredName || path.basename(absPath, ext);
  const cleanName = baseRaw.replace(/[^a-zA-Z0-9._-]+/g, '_').replace(/^_+|_+$/g, '') || md5.slice(0, 10);
  const fileName = `${cleanName}_${md5.slice(0, 6)}${ext}`;

  let lastErr = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await ik.upload({
        file: buf,
        fileName,
        folder: ikFolder,
        useUniqueFileName: false,
      });
      const entry = { url: res.url, fileId: res.fileId, filePath: res.filePath, md5 };
      uploadCache[md5] = entry;
      return entry;
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 1000 * attempt));
    }
  }
  throw new Error(`Upload failed for ${absPath}: ${lastErr?.message}`);
}

async function runPool(items, concurrency, fn) {
  const results = new Array(items.length);
  let idx = 0;
  const workers = Array.from({ length: concurrency }, async () => {
    while (true) {
      const i = idx++;
      if (i >= items.length) break;
      results[i] = await fn(items[i], i);
    }
  });
  await Promise.all(workers);
  return results;
}

function walkImages(dir, recursive = true) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      if (recursive) out.push(...walkImages(p, true));
    } else if (/\.(png|jpe?g|webp|avif)$/i.test(ent.name)) {
      if (/whiteway-logo/i.test(ent.name)) continue;
      out.push(p);
    }
  }
  return out.sort((a, b) => a.localeCompare(b));
}

function isGenericFilename(name) {
  const base = path.basename(name, path.extname(name));
  return /^(whatsapp|gemini_generated_image|simg_|limg_|oip|dsc\d+|product-|caps\d*|\d+|hs|full-length|school-uniform|v-neck|blue-school|brown-school|full-sleeve|navy[-_]|sweaters?)/i.test(base)
    && (/whatsapp|gemini|simg|limg|oip|dsc|\d{2,}/i.test(base) || base.length <= 8);
}

function prettifyName(filePath, fallbackPrefix, index) {
  const rawBase = path.basename(filePath, path.extname(filePath));
  if (isGenericFilename(rawBase)) {
    return `${fallbackPrefix} - Style #${String(index + 1).padStart(2, '0')}`;
  }
  const cleaned = rawBase
    .replace(/[-_]+/g, ' ')
    .replace(/\b(500x500|1000x1000|599|1|2|3|4)\b/g, ' ')
    .replace(/\(\d+\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleaned.length < 4) {
    return `${fallbackPrefix} - Style #${String(index + 1).padStart(2, '0')}`;
  }
  return cleaned
    .split(' ')
    .map((w) => (w.toUpperCase() === 'VIJAY' || w.toUpperCase() === 'NCC' ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ');
}

// Official Wholesale Rate List Charts extracted from c:\mega\vww\Rate list\
const RATE_SWEATER_STD =
  'Official Wholesale Rate List (Standard Acrylic-Wool) — Size 24: ₹135 | Size 26: ₹145 | Size 28: ₹155 | Size 30: ₹165 | Size 32: ₹175 | Size 34: ₹215 | Size 36: ₹230 | Size 38: ₹245 | Size 40: ₹255 | Size 42: ₹295 | Size 44: ₹310. Premium Heavy-Knit Variant: ₹205 to ₹395.';
const RATE_SWEATER_PREM =
  'Official Wholesale Rate List (Premium Heavy-Knit) — Size 24: ₹205 | Size 26: ₹215 | Size 28: ₹225 | Size 30: ₹235 | Size 32: ₹245 | Size 34: ₹285 | Size 36: ₹295 | Size 38: ₹305 | Size 40: ₹315 | Size 42: ₹355 | Size 44: ₹395.';
const RATE_BLAZER =
  'Official Blazer Rate List — Size 24: ₹456 | Size 26: ₹494 | Size 28: ₹532 | Size 30: ₹570 | Size 32: ₹608 | Size 34: ₹646 | Size 36: ₹684 | Size 38: ₹722 | Size 40: ₹760 | Size 42: ₹798. Custom school crest embroidery available.';
const RATE_SHIRT =
  'Official Shirt H/S (P/C) Rate List — Size 20: ₹190 | Size 22: ₹195 | Size 24: ₹200 | Size 26: ₹205 | Size 28: ₹210 | Size 30: ₹215 | Size 32: ₹220 | Size 34: ₹228 | Size 36: ₹236 | Size 38: ₹244 | Size 40: ₹252. Full Sleeve (F/S): +₹15/pc | CCP: +₹20/pc | FP: +₹10/pc.';
const RATE_PANT_TC =
  'Official Pant T/C Rate List — Size 22: ₹193 | Size 24: ₹206 | Size 26: ₹219 | Size 28: ₹232 | Size 30: ₹245 | Size 32: ₹258 | Size 34: ₹271 | Size 36: ₹284 | Size 38: ₹297 | Size 40: ₹310. Matty fabric option available (+₹11 to +₹20/pc).';
const RATE_PANT_MATTY =
  'Official Pant Matty Rate List — Size 22: ₹204 | Size 24: ₹218 | Size 26: ₹232 | Size 28: ₹246 | Size 30: ₹260 | Size 32: ₹274 | Size 34: ₹288 | Size 36: ₹302 | Size 38: ₹316 | Size 40: ₹330.';
const RATE_SKIRT =
  'Official Skirt (T/C) Rate List — Size 16: ₹176 | Size 18: ₹193 | Size 20: ₹225 | Size 22: ₹242 | Size 24: ₹274 | Size 26: ₹291. Extras: Gallace +₹20/pc | Bib Gallace +₹40/pc.';
const RATE_TUNIC =
  'Official Tunic (T/C) Rate List — Size 22: ₹205 | Size 24: ₹220 | Size 26: ₹235 | Size 28: ₹250 | Size 30: ₹265.';
const RATE_NIKKER =
  'Official Nikker (TK) Rate List — Size 11: ₹129 | Size 12: ₹138 | Size 13: ₹147 | Size 14: ₹156 | Size 15: ₹165 | Size 16: ₹174 | Size 17: ₹183.';
const RATE_FULL_SET =
  'Complete School Uniform Set (Shirt + Pant/Skirt/Tunic). Shirt Rates (Sizes 20–40): ₹190–₹252 | Pant (Sizes 22–40): ₹193–₹330 | Skirt (Sizes 16–26): ₹176–₹291 | Tunic (Sizes 22–30): ₹205–₹265.';

const stripMeta = (doc) => {
  if (!doc || typeof doc !== 'object') return doc;
  const { createdAt, updatedAt, __v, ...rest } = doc;
  return rest;
};

async function main() {
  console.log('=== VIJAY WOOLLEN WORKS — FULL CATALOG & DB MIGRATION ===');
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI missing in server/.env');
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
  console.log('Connected to MongoDB Atlas:', mongoose.connection.name);

  const localDb = JSON.parse(fs.readFileSync(LOCAL_DB_PATH, 'utf8'));

  // 1. Migrate baseline operational collections (Users, Settings, Pages, FAQs, Testimonials, Coupons, Orders, Bookings, Inquiries)
  console.log('\n1. Syncing baseline collections (Users, Settings, Pages, Coupons, Orders, Inquiries)...');

  for (const u of localDb.User || []) {
    await User.findOneAndUpdate(
      { email: u.email.toLowerCase() },
      { $setOnInsert: { ...stripMeta(u), isEmailVerified: u.isEmailVerified ?? true } },
      { upsert: true, new: true }
    );
  }

  for (const f of localDb.FAQ || []) {
    await FAQ.findOneAndUpdate({ question: f.question }, { $set: stripMeta(f) }, { upsert: true });
  }
  for (const t of localDb.Testimonial || []) {
    await Testimonial.findOneAndUpdate({ name: t.name }, { $set: stripMeta(t) }, { upsert: true });
  }
  for (const c of localDb.Coupon || []) {
    await Coupon.findOneAndUpdate({ code: c.code }, { $set: stripMeta(c) }, { upsert: true });
  }
  for (const o of localDb.Order || []) {
    await Order.findOneAndUpdate({ orderNumber: o.orderNumber }, { $setOnInsert: stripMeta(o) }, { upsert: true });
  }
  for (const b of localDb.Booking || []) {
    await Booking.findOneAndUpdate({ _id: b._id }, { $setOnInsert: stripMeta(b) }, { upsert: true });
  }
  for (const inq of localDb.Inquiry || []) {
    await Inquiry.findOneAndUpdate({ _id: inq._id }, { $setOnInsert: stripMeta(inq) }, { upsert: true });
  }
  console.log('Baseline collections synced.');

  // 2. Upload Category Banners, Offers, Rate Lists & Branding images to ImageKit
  console.log('\n2. Uploading Category, Rate List, Offer & Showcase images to ImageKit...');
  const categoryImgFiles = walkImages(path.join(ROOT_MEGA, 'categories'));
  const offerImgFiles = walkImages(path.join(ROOT_MEGA, 'sale offers'));
  const rateListImgFiles = walkImages(path.join(ROOT_MEGA, 'Rate list')).filter((f) => !/Bank_Details/i.test(f));
  const brandingImgFiles = [
    ...walkImages(path.join(ROOT_MEGA, 'company branding')),
    ...walkImages(path.join(ROOT_MEGA, 'product branding')),
  ];

  const catUploadMap = {};
  await runPool(categoryImgFiles, 4, async (f) => {
    const up = await uploadToImageKit(f, '/vww/categories');
    catUploadMap[path.basename(f)] = up;
  });
  saveCache(uploadCache);

  const offerUploadMap = {};
  await runPool(offerImgFiles, 2, async (f) => {
    offerUploadMap[path.basename(f)] = await uploadToImageKit(f, '/vww/offers');
  });

  const rateUploadMap = {};
  await runPool(rateListImgFiles, 3, async (f) => {
    rateUploadMap[path.basename(f)] = await uploadToImageKit(f, '/vww/rate-lists');
  });

  const brandUploadMap = {};
  await runPool(brandingImgFiles, 4, async (f) => {
    brandUploadMap[path.basename(f)] = await uploadToImageKit(f, '/vww/branding');
  });
  saveCache(uploadCache);
  console.log(`Uploaded category/offer/ratelist/branding assets. Cache size: ${Object.keys(uploadCache).length}`);

  // Update SiteSettings & PageContent with ImageKit CDN URLs
  const mainLogo = brandUploadMap['Vijay Woollen Works Logo.png']?.url || '';
  const heroMain = brandUploadMap['Vijay Woollen Works Apparel Solutions.png']?.url || '';
  const offer1Url = offerUploadMap['Vijay Woollen Works Annual Bumper Offer (1).png']?.url || '';
  const offer2Url = offerUploadMap['Vijay Woollen Works Wholesale Offer.png']?.url || '';
  const uniformSolutionsUrl = catUploadMap['Vijay Woollen Works Uniform Solutions.png']?.url || '';

  for (const s of localDb.SiteSettings || []) {
    await SiteSettings.findOneAndUpdate(
      { key: s.key || 'primary' },
      { $set: { ...stripMeta(s), heroImage: heroMain || s.heroImage } },
      { upsert: true }
    );
  }

  for (const p of localDb.PageContent || []) {
    let updatedPage = stripMeta(p);
    if (p.slug === 'home' && p.body) {
      try {
        const parsed = JSON.parse(p.body);
        if (Array.isArray(parsed.slides) && parsed.slides.length >= 3) {
          if (heroMain) parsed.slides[0].image = heroMain;
          if (offer1Url) parsed.slides[1].image = offer1Url;
          if (uniformSolutionsUrl) parsed.slides[2].image = uniformSolutionsUrl;
        }
        if (parsed.offers) {
          if (offer1Url && parsed.offers.card1) parsed.offers.card1.image = offer1Url;
          if (offer2Url && parsed.offers.card2) parsed.offers.card2.image = offer2Url;
        }
        updatedPage.body = JSON.stringify(parsed);
      } catch {
        // ignore
      }
      if (heroMain) updatedPage.heroImage = heroMain;
    } else if (p.slug === 'about' && heroMain) {
      updatedPage.heroImage = heroMain;
    }
    await PageContent.findOneAndUpdate({ slug: p.slug }, { $set: updatedPage }, { upsert: true });
  }

  // 3. Seed 11 Categories with ImageKit CDN banners
  console.log('\n3. Upserting Categories...');
  const categoriesSpec = [
    {
      name: 'School Uniform Sweaters (Full Sleeve)',
      slug: 'school-uniforms',
      description: 'V-Neck & Round-Neck Acrylic-Wool School Sweaters (Standard ₹135–₹310 | Premium ₹205–₹395, Sizes 24–44).',
      sortOrder: 0,
      image: catUploadMap['Vijay Woollen Works School Uniforms_items.png']?.url || '',
    },
    {
      name: 'Half-Sleeve & Sleeveless Sweaters',
      slug: 'sleeveless-sweaters',
      description: 'All-weather sleeveless school sweater vests and half-sleeve ribbed knitwear (Standard ₹135+ | Sizes 24–44).',
      sortOrder: 1,
      image: catUploadMap['school unifroms.png']?.url || '',
    },
    {
      name: 'Full Uniform Sets, Shirts, Blazers & Skirts',
      slug: 'school-uniform-sets',
      description: 'Complete school dress sets, P/C shirts (₹190–₹252), T/C & Matty pants (₹193–₹330), blazers (₹456–₹798), skirts & tunics.',
      sortOrder: 2,
      image: uniformSolutionsUrl || '',
    },
    {
      name: 'NCC & Sainik School Sweaters',
      slug: 'ncc-sainik-knitwear',
      description: 'Heavy-knit Sainik School, Military & NCC cadet sweaters with shoulder/elbow patches & crest embroidery.',
      sortOrder: 3,
      image: catUploadMap['security And public  safety unifroms.jpg']?.url || '',
    },
    {
      name: 'Fancy, Half-Zip & Designer Sweaters',
      slug: 'winter-sweaters',
      description: 'Half-zip stand-collar pullovers, argyle & jacquard fancy sweaters, and executive knitwear.',
      sortOrder: 4,
      image: catUploadMap['Vijay Woollen Works Product Categories.png']?.url || '',
    },
    {
      name: 'Ladies Koti, Cardigans & Woollen Kurtis',
      slug: 'ladies-winter-wear',
      description: 'Ladies buttoned woollen koti cardigans and winter embroidered kurti-palazzo sets for bulk wholesale.',
      sortOrder: 5,
      image: catUploadMap['Private Label Apparel Manufacturing Infographic.png']?.url || '',
    },
    {
      name: 'College, Polo & Collar T-Shirts',
      slug: 'college-uniforms',
      description: 'School house T-shirts, corporate polo collar T-shirts, and golf pique knit apparel with custom logo embroidery.',
      sortOrder: 6,
      image: catUploadMap['Vijay College Uniforms Collection.png']?.url || '',
    },
    {
      name: 'Tracksuits & Fleece Hoodies',
      slug: 'hoodies-tracksuits',
      description: 'Athletic school tracksuits, micro-poly sportswear, and heavy fleece winter hoodies.',
      sortOrder: 7,
      image: catUploadMap['Vijay Woollen Works Sportswear Guide.png']?.url || '',
    },
    {
      name: 'Uniform Accessories, Ties & Caps',
      slug: 'uniform-accessories',
      description: 'Custom woven striped school ties, woollen monkey caps, winter beanies, belts & uniform accessories.',
      sortOrder: 8,
      image: catUploadMap['Vijay Woollen Works Corporate Uniforms.png']?.url || '',
    },
    {
      name: 'Corporate & Office Uniforms',
      slug: 'corporate-uniforms',
      description: 'Tailored corporate blazers, executive pullovers, hospitality & office uniform solutions.',
      sortOrder: 9,
      image: catUploadMap['corporate unifroms.png']?.url || '',
    },
    {
      name: 'Industrial & Workwear Uniforms',
      slug: 'industrial-uniforms',
      description: 'Heavy-duty factory workwear sweaters, safety jackets, and custom private-label institutional wear.',
      sortOrder: 10,
      image: catUploadMap['Vijay Woollen Works Industrial Uniforms.png']?.url || '',
    },
  ];

  const catIdBySlug = {};
  for (const cat of categoriesSpec) {
    const doc = await Category.findOneAndUpdate(
      { slug: cat.slug },
      { $set: { ...cat, published: true } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    catIdBySlug[cat.slug] = doc._id;
  }
  console.log(`Upserted ${Object.keys(catIdBySlug).length} categories.`);

  // 4. Define folder -> product groups and upload ALL unique product images to ImageKit
  console.log('\n4. Scanning & uploading all product images to ImageKit...');
  const folderGroups = [
    {
      relDir: 'sweaters',
      recursive: false,
      categorySlug: 'school-uniforms',
      ikFolder: '/vww/products/school-sweaters',
      prefix: 'School Uniform V-Neck Sweater',
      priceFn: (name, idx) => (/premium|heavy|showcase|label|gray knit|grey v-neck/i.test(name) ? 205 : idx % 3 === 0 ? 145 : idx % 3 === 1 ? 165 : 175),
      descFn: (name) => `${name} manufactured in Ludhiana by Vijay Woollen Works. ${RATE_SWEATER_STD}`,
      moq: 50,
    },
    {
      relDir: 'sweaters/half sleevs',
      recursive: false,
      categorySlug: 'sleeveless-sweaters',
      ikFolder: '/vww/products/sleeveless-sweaters',
      prefix: 'Sleeveless School Uniform Sweater',
      priceFn: (_, idx) => (idx % 2 === 0 ? 135 : 155),
      descFn: (name) => `${name} — Ribbed V-neck sleeveless school sweater vest with double stripe trim option. ${RATE_SWEATER_STD}`,
      moq: 50,
    },
    {
      relDir: 'web images san',
      recursive: false,
      categorySlug: 'school-uniform-sets',
      ikFolder: '/vww/products/school-uniform-sets',
      prefix: 'Complete School Uniform Set (Shirt & Lower)',
      priceFn: (_, idx) => (idx % 3 === 0 ? 395 : idx % 3 === 1 ? 415 : 435),
      descFn: (name) => `${name} — Complete boys & girls matching summer school uniform set (P/C Shirt + T/C Skirt/Pant/Tunic). ${RATE_FULL_SET}`,
      moq: 50,
      featuredFirst: 4,
    },
    {
      relDir: 'shirts/half shirts',
      recursive: false,
      categorySlug: 'school-uniform-sets',
      ikFolder: '/vww/products/school-shirts',
      prefix: 'School Uniform Half-Sleeve Shirt',
      priceFn: () => 190,
      descFn: (name) => `${name} — Crisp P/C school uniform shirt with pocket and custom monogram option. ${RATE_SHIRT}`,
      moq: 50,
      featuredFirst: 2,
    },
    {
      relDir: 'ncc',
      recursive: false,
      categorySlug: 'ncc-sainik-knitwear',
      ikFolder: '/vww/products/ncc-sainik',
      prefix: 'NCC / Sainik School Reinforced Sweater',
      priceFn: (name) => (/premium|etawah|navy|forest/i.test(name) ? 225 : 210),
      descFn: (name) => `${name} — Heavy-duty military/Sainik school sweater with shoulder & elbow patches and crest embroidery. ${RATE_SWEATER_PREM}`,
      moq: 40,
      featuredFirst: 2,
    },
    {
      relDir: 'half zip sweaters',
      recursive: false,
      categorySlug: 'winter-sweaters',
      ikFolder: '/vww/products/half-zip-sweaters',
      prefix: 'Half-Zip Stand Collar Sweater',
      priceFn: () => 215,
      descFn: (name) => `${name} — Warm high-neck half-zip pullover suitable for winter school, college & corporate uniforms. ${RATE_SWEATER_PREM}`,
      moq: 50,
      featuredFirst: 1,
    },
    {
      relDir: 'fancy sweaters',
      recursive: false,
      categorySlug: 'winter-sweaters',
      ikFolder: '/vww/products/fancy-sweaters',
      prefix: 'Fancy Jacquard & Argyle Sweater',
      priceFn: (_, idx) => (idx < 4 ? 265 : 225),
      descFn: (name) => `${name} — Premium jacquard pattern & multi-color winter pullover knitted in Ludhiana. Bulk wholesale sizes 28–44 available.`,
      moq: 40,
      featuredFirst: 2,
    },
    {
      relDir: 'ladies cotti',
      recursive: true,
      categorySlug: 'ladies-winter-wear',
      ikFolder: '/vww/products/ladies-koti',
      prefix: 'Ladies Buttoned Woollen Koti / Cardigan',
      priceFn: (_, idx) => (idx % 2 === 0 ? 245 : 265),
      descFn: (name) => `${name} — Warm knitted ladies front-button cardigan (koti) with fine border embroidery. Wholesale sizes M–XXL.`,
      moq: 30,
      featuredFirst: 2,
    },
    {
      relDir: 'ladies kurti',
      recursive: false,
      categorySlug: 'ladies-winter-wear',
      ikFolder: '/vww/products/ladies-kurti',
      prefix: 'Ladies Winter Woollen Kurti Set',
      priceFn: () => 295,
      descFn: (name) => `${name} — Winter woollen embroidered kurti with matching palazzo & stole for wholesale bulk dealers.`,
      moq: 25,
      featuredFirst: 2,
    },
    {
      relDir: 'Tshirts',
      recursive: true,
      categorySlug: 'college-uniforms',
      ikFolder: '/vww/products/tshirts',
      prefix: 'Uniform Polo / Sports T-Shirt',
      priceFn: (filePath) => (/coller/i.test(filePath) ? 165 : /glof/i.test(filePath) ? 185 : 140),
      descFn: (name, filePath) =>
        `${name} — ${/coller/i.test(filePath) ? 'Matty Polo Collar' : /glof/i.test(filePath) ? 'Golf Pique Contrast Collar' : 'House & Sports'} T-shirt with custom school/corporate logo printing or embroidery. Sizes 22–44.`,
      moq: 50,
      featuredFirst: 3,
    },
    {
      relDir: 'tracksuits',
      recursive: false,
      categorySlug: 'hoodies-tracksuits',
      ikFolder: '/vww/products/tracksuits',
      prefix: 'School & Academy Sports Tracksuit Set',
      priceFn: (_, idx) => (idx % 2 === 0 ? 310 : 295),
      descFn: (name) => `${name} — Full-zip upper & lower athletic school/academy tracksuit in micro-poly / super-poly fabric with contrast piping. Sizes 22–44.`,
      moq: 40,
      featuredFirst: 2,
    },
    {
      relDir: 'hodies',
      recursive: false,
      categorySlug: 'hoodies-tracksuits',
      ikFolder: '/vww/products/hoodies',
      prefix: 'Heavy Fleece College & Academy Hoodie',
      priceFn: () => 240,
      descFn: (name) => `${name} — 320+ GSM brushed cotton-fleece winter hoodie ideal for college societies, academies & corporate events.`,
      moq: 40,
      featuredFirst: 1,
    },
    {
      relDir: 'ties',
      recursive: false,
      categorySlug: 'uniform-accessories',
      ikFolder: '/vww/products/ties',
      prefix: 'School Uniform Striped & Crest Tie',
      priceFn: () => 35,
      descFn: (name) => `${name} — Woven polyester school uniform ties in striped, plain & custom school logo patterns. Sizes 12" to 56".`,
      moq: 100,
      featuredFirst: 1,
    },
    {
      relDir: 'caps',
      recursive: false,
      categorySlug: 'uniform-accessories',
      ikFolder: '/vww/products/caps',
      prefix: 'Winter Woollen School Cap / Beanie',
      priceFn: () => 45,
      descFn: (name) => `${name} — Warm knitted woollen beanie / winter school cap with optional custom school stripe & embroidery.`,
      moq: 100,
      featuredFirst: 1,
    },
  ];

  // Collect all unique product files first (deduped globally by MD5)
  const productTasks = [];
  const globalMd5 = new Set();

  for (const grp of folderGroups) {
    const absDir = path.join(ROOT_MEGA, grp.relDir);
    const files = walkImages(absDir, grp.recursive);
    let idx = 0;
    for (const filePath of files) {
      const buf = fs.readFileSync(filePath);
      const md5 = crypto.createHash('md5').update(buf).digest('hex');
      if (globalMd5.has(md5)) continue;
      globalMd5.add(md5);

      const isCollar = /coller/i.test(filePath);
      const isGolf = /glof/i.test(filePath);
      const prefix = isCollar
        ? 'Collar Polo Uniform T-Shirt'
        : isGolf
        ? 'Golf Pique Contrast Uniform T-Shirt'
        : grp.prefix;

      const title = prettifyName(filePath, prefix, idx);
      productTasks.push({
        filePath,
        md5,
        title,
        categorySlug: grp.categorySlug,
        ikFolder: grp.ikFolder,
        price: grp.priceFn(filePath, idx),
        description: grp.descFn(title, filePath),
        prepMinutes: grp.moq,
        featured: grp.featuredFirst ? idx < grp.featuredFirst : idx < 2,
        popular: idx < 3,
      });
      idx++;
    }
  }

  console.log(`Uploading ${productTasks.length} unique product images to ImageKit...`);
  let uploadedCount = 0;
  await runPool(productTasks, 5, async (task) => {
    const up = await uploadToImageKit(task.filePath, task.ikFolder, slugify(task.title));
    task.image = up.url;
    task.imageFileId = up.fileId;
    uploadedCount++;
    if (uploadedCount % 25 === 0 || uploadedCount === productTasks.length) {
      saveCache(uploadCache);
      console.log(`  Progress: ${uploadedCount} / ${productTasks.length} uploaded`);
    }
  });

  // Add official Rate List core products (Blazer, T/C Pant, Matty Pant, Skirt, Tunic, Nikker, Corporate & Industrial items)
  const rateBlazerImg = rateUploadMap['rate  list sweater and  blazer .jpeg']?.url || catUploadMap['Vijay Woollen Works School Uniforms_items.png']?.url || '';
  const rateShirtPantImg = rateUploadMap['shirts  AND PENTS.png']?.url || '';
  const rateSkirtTunicImg = rateUploadMap['NIKKER_SHIRTS_ TUNICS_RATE.png']?.url || '';

  const extraRateProducts = [
    {
      title: 'School Uniform Woollen Blazer (Sizes 24–42)',
      slug: 'school-uniform-woollen-blazer',
      categorySlug: 'school-uniform-sets',
      price: 456,
      description: `Tailored school uniform blazers in Navy, Maroon, Bottle Green, Royal Blue & Grey with metal buttons & crest embroidery. ${RATE_BLAZER}`,
      image: rateBlazerImg,
      prepMinutes: 30,
      featured: true,
      popular: true,
    },
    {
      title: 'School Uniform Pant (T/C Suiting — Sizes 22–40)',
      slug: 'school-uniform-pant-tc',
      categorySlug: 'school-uniform-sets',
      price: 193,
      description: `Durable T/C school uniform trousers in Navy, Grey, Khaki & Brown. ${RATE_PANT_TC}`,
      image: rateShirtPantImg,
      prepMinutes: 50,
      featured: true,
      popular: true,
    },
    {
      title: 'School Uniform Pant (Matty Fabric — Sizes 22–40)',
      slug: 'school-uniform-pant-matty',
      categorySlug: 'school-uniform-sets',
      price: 204,
      description: `Heavy Matty weave school uniform trousers built for long-term wear. ${RATE_PANT_MATTY}`,
      image: rateShirtPantImg,
      prepMinutes: 50,
      featured: false,
      popular: true,
    },
    {
      title: 'School Uniform Pleated Skirt (T/C — Sizes 16–26)',
      slug: 'school-uniform-pleated-skirt-tc',
      categorySlug: 'school-uniform-sets',
      price: 176,
      description: `Box & knife-pleated girls school uniform skirts in Navy, Maroon, Grey & Checks. ${RATE_SKIRT}`,
      image: rateSkirtTunicImg,
      prepMinutes: 50,
      featured: true,
      popular: false,
    },
    {
      title: 'School Uniform Pinafore Tunic (T/C — Sizes 22–30)',
      slug: 'school-uniform-pinafore-tunic-tc',
      categorySlug: 'school-uniform-sets',
      price: 205,
      description: `Classic pleated pinafore school uniform tunic in custom institution colors. ${RATE_TUNIC}`,
      image: rateSkirtTunicImg,
      prepMinutes: 50,
      featured: false,
      popular: false,
    },
    {
      title: 'School Uniform Shorts / Nikker (TK — Sizes 11–17)',
      slug: 'school-uniform-nikker-tk',
      categorySlug: 'school-uniform-sets',
      price: 129,
      description: `Comfortable junior boys school shorts / nikker in Navy, Grey & Khaki TK fabric. ${RATE_NIKKER}`,
      image: rateSkirtTunicImg,
      prepMinutes: 50,
      featured: false,
      popular: false,
    },
    {
      title: 'Corporate Executive Blazer & Pullover Set',
      slug: 'corporate-executive-blazer-pullover-set',
      categorySlug: 'corporate-uniforms',
      price: 495,
      description: 'Executive office uniform blazer, pullover sweater & embroidered polo set for staff, hospitality, aviation & corporate teams.',
      image: catUploadMap['Vijay Woollen Works Corporate Uniforms.png']?.url || '',
      prepMinutes: 30,
      featured: true,
      popular: true,
    },
    {
      title: 'Corporate Formal Uniform Collection (Custom Logo)',
      slug: 'corporate-formal-uniform-collection',
      categorySlug: 'corporate-uniforms',
      price: 245,
      description: 'Custom-branded office shirts, formal sweaters, trousers & hospitality staff uniforms with embroidered company insignia.',
      image: catUploadMap['corporate unifroms.png']?.url || '',
      prepMinutes: 40,
      featured: false,
      popular: false,
    },
    {
      title: 'Industrial Heavy-Duty Workwear Jacket & Sweater',
      slug: 'industrial-heavy-duty-workwear-jacket',
      categorySlug: 'industrial-uniforms',
      price: 385,
      description: 'Thermal winter workwear jackets, high-durability industrial pullovers & safety vests with reflective/embroidered branding.',
      image: catUploadMap['Vijay Woollen Works Industrial Uniforms.png']?.url || '',
      prepMinutes: 30,
      featured: true,
      popular: true,
    },
    {
      title: 'Factory & Safety Security Guard Uniform Kit',
      slug: 'factory-security-guard-uniform-kit',
      categorySlug: 'industrial-uniforms',
      price: 340,
      description: 'Complete security, factory & public safety uniform sweaters, cargo shirts, trousers, caps & custom badges.',
      image: catUploadMap['industrial_ uniforrms.png']?.url || '',
      prepMinutes: 30,
      featured: false,
      popular: false,
    },
  ];

  // 5. Upsert ALL products into MongoDB
  console.log('\n5. Upserting all products into MongoDB...');
  const slugCount = new Map();
  const makeUniqueSlug = (base) => {
    const clean = slugify(base) || 'vww-product';
    const n = (slugCount.get(clean) || 0) + 1;
    slugCount.set(clean, n);
    return n === 1 ? clean : `${clean}-${n}`;
  };

  // Preserve the 13 existing catalog product slugs mapped to their new ImageKit images if applicable
  const allProductsToSeed = [...extraRateProducts, ...productTasks];

  let seededProducts = 0;
  for (const item of allProductsToSeed) {
    const itemSlug = item.slug ? makeUniqueSlug(item.slug) : makeUniqueSlug(item.title);
    const catId = catIdBySlug[item.categorySlug];
    if (!catId) continue;

    await MenuItem.findOneAndUpdate(
      { slug: itemSlug },
      {
        $set: {
          name: item.title,
          slug: itemSlug,
          description: item.description,
          price: item.price,
          category: catId,
          image: item.image || '',
          imageFileId: item.imageFileId || '',
          vegetarian: true,
          featured: !!item.featured,
          popular: !!item.popular,
          spicy: false,
          available: true,
          published: true,
          prepMinutes: item.prepMinutes || 50,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    seededProducts++;
  }
  console.log(`Upserted ${seededProducts} total categorized products into MongoDB.`);

  // 6. Seed Showcase Gallery (Rate Lists + Category Guides + Offer Posters + Branding)
  console.log('\n6. Upserting Showcase Gallery items...');
  const galleryEntries = [
    ...Object.entries(rateUploadMap).map(([name, up], i) => ({
      title: name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim(),
      category: 'Wholesale Rate Lists',
      url: up.url,
      image: up.url,
      imageFileId: up.fileId,
      sortOrder: i,
    })),
    ...Object.entries(catUploadMap).map(([name, up], i) => ({
      title: name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim(),
      category: 'Uniform Categories',
      url: up.url,
      image: up.url,
      imageFileId: up.fileId,
      sortOrder: 10 + i,
    })),
    ...Object.entries(offerUploadMap).map(([name, up], i) => ({
      title: name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim(),
      category: 'Wholesale Offers',
      url: up.url,
      image: up.url,
      imageFileId: up.fileId,
      sortOrder: 30 + i,
    })),
    ...Object.entries(brandUploadMap)
      .filter(([name]) => /packaging|tags|business card|solutions/i.test(name))
      .map(([name, up], i) => ({
        title: name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim(),
        category: 'Packaging & Private Label',
        url: up.url,
        image: up.url,
        imageFileId: up.fileId,
        sortOrder: 40 + i,
      })),
  ];

  for (const g of galleryEntries) {
    await GalleryImage.findOneAndUpdate(
      { title: g.title },
      { $set: { ...g, published: true } },
      { upsert: true, new: true }
    );
  }
  console.log(`Upserted ${galleryEntries.length} gallery showcase images.`);

  // 7. Export synced snapshot back into local_db.json so fallbackStore mirrors MongoDB Atlas
  console.log('\n7. Updating local_db.json snapshot for fallback parity...');
  const nextLocalDb = {
    User: await User.find().select('+passwordHash').lean(),
    Category: await Category.find().sort({ sortOrder: 1 }).lean(),
    MenuItem: await MenuItem.find().lean(),
    GalleryImage: await GalleryImage.find().sort({ sortOrder: 1 }).lean(),
    FAQ: await FAQ.find().sort({ sortOrder: 1 }).lean(),
    Testimonial: await Testimonial.find().lean(),
    PageContent: await PageContent.find().lean(),
    SiteSettings: await SiteSettings.find().lean(),
    Order: await Order.find().lean(),
    Booking: await Booking.find().lean(),
    Inquiry: await Inquiry.find().lean(),
    ActivityLog: localDb.ActivityLog || [],
    Coupon: await Coupon.find().lean(),
  };
  fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(nextLocalDb, null, 2), 'utf8');
  console.log('local_db.json synchronized.');

  console.log('\n=== MIGRATION COMPLETE ===');
  console.log('Categories in DB:', nextLocalDb.Category.length);
  console.log('Products in DB:', nextLocalDb.MenuItem.length);
  console.log('Gallery Images in DB:', nextLocalDb.GalleryImage.length);

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
