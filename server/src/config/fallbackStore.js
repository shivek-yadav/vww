import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataDir = path.resolve(__dirname, '../data');
const dbFile = path.resolve(dataDir, 'local_db.json');

let store = null;
let initialized = false;

const initialCategories = [
  { _id: '671500000000000000000001', name: 'School Uniform Sweaters (Full Sleeve)', slug: 'school-uniforms', description: 'Durable V-neck and round-neck acrylic-wool school sweaters (Standard ₹135–₹310 | Premium ₹205–₹395).', sortOrder: 0, published: true },
  { _id: '671500000000000000000002', name: 'Full Uniform Sets, Shirts, Blazers & Skirts', slug: 'school-uniform-sets', description: 'Complete school dress sets, shirts, pants, blazers, skirts and tunics.', sortOrder: 1, published: true },
  { _id: '671500000000000000000003', name: 'College, Polo & Collar T-Shirts', slug: 'college-uniforms', description: 'School house T-shirts, polo collar T-shirts and academy sportswear.', sortOrder: 2, published: true },
  { _id: '671500000000000000000004', name: 'Tracksuits & Fleece Hoodies', slug: 'hoodies-tracksuits', description: 'Athletic school tracksuits and heavy fleece winter hoodies.', sortOrder: 3, published: true }
];

const initialMenu = [
  {
    _id: '671600000000000000000001',
    name: 'Classic V-Neck School Woollen Sweater',
    slug: 'classic-v-neck-school-woollen-sweater',
    category: '671500000000000000000001',
    price: 145,
    description: '100% pure acrylic anti-pilling school sweater knitted in Ludhiana. Sizes 24–44 available.',
    image: '/vww/branding/Vijay Woollen Works Apparel Solutions.png',
    vegetarian: true,
    featured: true,
    popular: true,
    spicy: false,
    available: true,
    published: true,
    prepMinutes: 50
  },
  {
    _id: '671600000000000000000002',
    name: 'School Uniform Woollen Blazer',
    slug: 'school-uniform-woollen-blazer',
    category: '671500000000000000000002',
    price: 456,
    description: 'Tailored school blazer with brass buttons and crest embroidery. Sizes 24–42 available.',
    image: '/vww/categories/Vijay Woollen Works Uniform Solutions.png',
    vegetarian: true,
    featured: true,
    popular: true,
    spicy: false,
    available: true,
    published: true,
    prepMinutes: 30
  }
];

const initialGallery = [
  { _id: '671700000000000000000001', title: 'Vijay Woollen Work Apparel Solutions', category: 'Manufacturing', url: '/vww/branding/Vijay Woollen Works Apparel Solutions.png', sortOrder: 0, published: true },
  { _id: '671700000000000000000002', title: 'Vijay Woollen Work Uniform Solutions', category: 'Uniforms', url: '/vww/categories/Vijay Woollen Works Uniform Solutions.png', sortOrder: 1, published: true }
];

const initialFaqs = [
  { _id: '671800000000000000000001', question: 'What is the Minimum Order Quantity (MOQ) for wholesale uniforms?', answer: 'Standard MOQ is 50 pieces per item/colorway (30 pieces for blazers & jackets), dispatched pan-India via railway or road transport.', sortOrder: 0, published: true },
  { _id: '671800000000000000000002', question: 'Do you provide custom school logo embroidery & private label tags?', answer: 'Yes! We offer computerized chest crest embroidery, woven neck labels, hang tags, and branded packing.', sortOrder: 1, published: true },
  { _id: '671800000000000000000003', question: 'How do I apply a wholesale promo code?', answer: 'Enter an active promo code such as VWWSEASON at checkout to receive instant bulk savings.', sortOrder: 2, published: true }
];

const initialTestimonials = [
  { _id: '671900000000000000000001', name: 'Rajesh Sharma (Principal)', quote: 'Excellent anti-pilling acrylic-wool sweaters and timely bulk dispatch from Ludhiana.', rating: 5, published: true },
  { _id: '671900000000000000000002', name: 'Amit Verma (Uniform Distributor)', quote: 'Consistent sizing across sizes 20 to 44 and transparent factory wholesale rates.', rating: 5, published: true }
];

const initialPages = [
  {
    _id: '671a00000000000000000001',
    slug: 'home',
    title: 'Vijay Woollen Work',
    subtitle: 'Manufacturer of School Uniforms & Winter Knitwear',
    description: 'Direct factory production from Ludhiana, Punjab for schools, colleges, corporates and dealers.',
    heroImage: '/vww/branding/Vijay Woollen Works Apparel Solutions.png',
    published: true
  },
  {
    _id: '671a00000000000000000002',
    slug: 'about',
    title: 'About Vijay Woollen Work',
    subtitle: 'MANUFACTURING EXCELLENCE IN LUDHIANA',
    description: 'Ludhiana’s trusted manufacturer and wholesaler of school uniforms, winter sweaters, blazers, and industrial wear.',
    heroImage: '/vww/branding/Vijay Woollen Works Apparel Solutions.png',
    published: true
  }
];

const initialOpeningHours = [
  'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'
].map(day => ({ day, open: '09:00', close: '20:00', closed: false }));

const initialSettings = {
  _id: '671b00000000000000000001',
  key: 'primary',
  restaurantName: 'Vijay Woollen Work',
  tagline: 'Manufacturer of School Uniforms & Winter Knitwear',
  phone: '+91 84272 57106',
  email: 'vijaywoolenwork@gmail.com',
  address: 'B-V-1209, Purana Bazaar, Buhrampuri, Ludhiana - 141008, Punjab, India',
  city: 'Ludhiana',
  mapUrl: 'https://maps.google.com',
  instagram: 'https://www.instagram.com/vijaywoolenwork',
  facebook: 'https://www.facebook.com',
  youtube: 'https://www.youtube.com/@vijaywoollenwork',
  openingHours: initialOpeningHours,
  bookingEnabled: true,
  orderingEnabled: true,
  deliveryEnabled: true,
  deliveryFee: 0,
  freeDeliveryThreshold: 5000,
  taxPercentage: 5,
  currencySymbol: '₹',
  announcement: '✦ Annual Bumper Wholesale Offer: Special bulk rates on School Sweaters & Uniforms ✦ Pan-India Factory Dispatch ✦',
  announcementEnabled: true,
  promoCode: 'VWWSEASON',
  promoDiscount: 15,
  heroTitle: "India's Trusted Manufacturer of School Uniforms & Winter Knitwear",
  heroSubtitle: 'Direct factory production from Ludhiana, Punjab for schools, colleges, corporates and dealers.',
  heroBadge: 'GST: 03AWNPV3468J1ZX · MSME UDYAM CERTIFIED',
  heroImage: '/vww/branding/Vijay Woollen Works Apparel Solutions.png',
  reservationMaxGuests: 500,
  minReservationLeadHours: 24
};

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export function saveLocalDb() {
  try {
    ensureDir(dataDir);
    fs.writeFileSync(dbFile, JSON.stringify(store, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to save local db:', err.message);
  }
}

export async function initFallbackStore() {
  if (initialized && store) return store;

  ensureDir(dataDir);
  if (fs.existsSync(dbFile)) {
    try {
      const content = fs.readFileSync(dbFile, 'utf-8');
      store = JSON.parse(content);
      initialized = true;
      return store;
    } catch {
      // Corrupt or empty file, will reseed
    }
  }

  // Generate initial password hashes
  const adminHash = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'Shibek@18312716!', 12);
  const custHash = await bcrypt.hash('Customer@123$test', 12);

  store = {
    User: [
      {
        _id: '671400000000000000000001',
        name: 'Shivek Yadav',
        email: (process.env.ADMIN_EMAIL || 'shivekyadav82@gmail.com').toLowerCase(),
        passwordHash: adminHash,
        role: 'admin',
        status: 'active',
        sessionVersion: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        _id: '671400000000000000000002',
        name: 'Priya Sharma',
        email: 'customer@dakshayani.com',
        phone: '+91 98765 43210',
        passwordHash: custHash,
        role: 'customer',
        status: 'active',
        sessionVersion: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    ],
    Category: initialCategories.map(c => ({ ...c, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() })),
    MenuItem: initialMenu.map(m => ({ ...m, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() })),
    GalleryImage: initialGallery.map(g => ({ ...g, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() })),
    FAQ: initialFaqs.map(f => ({ ...f, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() })),
    Testimonial: initialTestimonials.map(t => ({ ...t, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() })),
    PageContent: initialPages.map(p => ({ ...p, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() })),
    SiteSettings: [{ ...initialSettings, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }],
    Order: [],
    Booking: [],
    Inquiry: [],
    ActivityLog: []
  };

  saveLocalDb();
  initialized = true;
  return store;
}

function matches(item, query) {
  if (!query || Object.keys(query).length === 0) return true;
  for (const [key, value] of Object.entries(query)) {
    if (key === '$or' && Array.isArray(value)) {
      if (!value.some(sub => matches(item, sub))) return false;
      continue;
    }
    if (key.includes('.') && !(key in item)) {
      const [head, ...rest] = key.split('.');
      const arrOrObj = item[head];
      const subKey = rest.join('.');
      if (Array.isArray(arrOrObj)) {
        if (!arrOrObj.some(el => el && matches(el, { [subKey]: value }))) return false;
        continue;
      }
      if (arrOrObj && typeof arrOrObj === 'object') {
        if (!matches(arrOrObj, { [subKey]: value })) return false;
        continue;
      }
    }
    const itemVal = item[key];
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      if ('$in' in value) {
        const arr = value.$in.map(String);
        if (!arr.includes(String(itemVal))) return false;
      }
      if ('$nin' in value) {
        const arr = value.$nin.map(String);
        if (arr.includes(String(itemVal))) return false;
      }
      if ('$gt' in value || '$gte' in value || '$lt' in value || '$lte' in value) {
        const compare = (a, b) => {
          if (a instanceof Date || b instanceof Date || (typeof a === 'string' && a.includes('T')) || (typeof b === 'string' && b.includes('T'))) {
            const tA = new Date(a).getTime();
            const tB = new Date(b).getTime();
            if (!isNaN(tA) && !isNaN(tB)) return tA - tB;
          }
          if (typeof a === 'number' && typeof b === 'number') return a - b;
          return a > b ? 1 : a < b ? -1 : 0;
        };
        if ('$gt' in value && !(compare(itemVal, value.$gt) > 0)) return false;
        if ('$gte' in value && !(compare(itemVal, value.$gte) >= 0)) return false;
        if ('$lt' in value && !(compare(itemVal, value.$lt) < 0)) return false;
        if ('$lte' in value && !(compare(itemVal, value.$lte) <= 0)) return false;
      }
      if ('$ne' in value) {
        if (String(itemVal) === String(value.$ne)) return false;
      }
      if ('$regex' in value) {
        const regex = new RegExp(value.$regex, value.$options || '');
        if (!regex.test(String(itemVal || ''))) return false;
      }
      continue;
    }
    if (String(itemVal) !== String(value)) {
      return false;
    }
  }
  return true;
}

function clone(obj) {
  if (!obj) return obj;
  return JSON.parse(JSON.stringify(obj));
}

function wrapDoc(modelName, raw) {
  if (!raw) return null;
  const doc = clone(raw);
  doc._id = String(doc._id);

  Object.defineProperty(doc, 'save', {
    enumerable: false,
    value: async function () {
      if (!store) await initFallbackStore();
      const col = store[modelName] || [];
      const idx = col.findIndex(x => String(x._id) === String(this._id));
      this.updatedAt = new Date().toISOString();
      const plain = { ...this };
      if (idx >= 0) {
        col[idx] = plain;
      } else {
        col.push(plain);
      }
      saveLocalDb();
      return this;
    }
  });

  Object.defineProperty(doc, 'toObject', {
    enumerable: false,
    value: function () {
      return clone(this);
    }
  });

  return doc;
}

class QueryChain {
  constructor(modelName, query = {}, isSingle = false) {
    this.modelName = modelName;
    this.query = query;
    this.isSingle = isSingle;
    this._sort = null;
    this._limit = null;
    this._populate = [];
    this._select = null;
    this._lean = false;
  }

  sort(s) {
    this._sort = s;
    return this;
  }

  limit(n) {
    this._limit = n;
    return this;
  }

  populate(field, select) {
    this._populate.push({ field, select });
    return this;
  }

  select(fields) {
    this._select = fields;
    return this;
  }

  lean() {
    this._lean = true;
    return this;
  }

  async exec() {
    if (!store) await initFallbackStore();
    const col = store[this.modelName] || [];
    let items = col.filter(item => matches(item, this.query));

    if (this._sort) {
      const keys = Object.entries(this._sort);
      items.sort((a, b) => {
        for (const [k, dir] of keys) {
          const va = a[k] ?? '';
          const vb = b[k] ?? '';
          if (va < vb) return dir === -1 ? 1 : -1;
          if (va > vb) return dir === -1 ? -1 : 1;
        }
        return 0;
      });
    }

    if (this._limit && this._limit > 0) {
      items = items.slice(0, this._limit);
    }

    // Populate relations
    for (const pop of this._populate) {
      if (pop.field === 'category') {
        const catMap = new Map((store.Category || []).map(c => [String(c._id), c]));
        items = items.map(item => {
          const cat = catMap.get(String(item.category));
          return { ...item, category: cat ? { _id: cat._id, name: cat.name, slug: cat.slug } : null };
        });
      } else if (pop.field === 'customer') {
        const userMap = new Map((store.User || []).map(u => [String(u._id), u]));
        items = items.map(item => {
          const cust = userMap.get(String(item.customer));
          return { ...item, customer: cust ? { _id: cust._id, name: cust.name, email: cust.email, phone: cust.phone } : null };
        });
      }
    }

    if (this.isSingle) {
      const first = items[0] || null;
      if (!first) return null;
      return this._lean ? clone(first) : wrapDoc(this.modelName, first);
    }

    return items.map(item => this._lean ? clone(item) : wrapDoc(this.modelName, item));
  }

  then(resolve, reject) {
    return this.exec().then(resolve, reject);
  }
}

export function getFallbackModel(modelName) {
  return {
    find(query = {}) {
      return new QueryChain(modelName, query, false);
    },

    findOne(query = {}) {
      return new QueryChain(modelName, query, true);
    },

    findById(id) {
      return new QueryChain(modelName, { _id: String(id) }, true);
    },

    async create(docOrDocs) {
      if (!store) await initFallbackStore();
      const col = store[modelName] || (store[modelName] = []);
      const isArray = Array.isArray(docOrDocs);
      const docs = isArray ? docOrDocs : [docOrDocs];
      const created = [];

      for (const d of docs) {
        const id = d._id ? String(d._id) : new mongoose.Types.ObjectId().toString();
        const doc = {
          ...d,
          _id: id,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        if (modelName === 'User') {
          doc.status = doc.status || 'active';
          doc.sessionVersion = doc.sessionVersion || 0;
        }
        if (modelName === 'Order') {
          doc.status = doc.status || 'placed';
          doc.paymentStatus = doc.paymentStatus || 'unpaid';
          doc.statusHistory = doc.statusHistory || [{ status: 'placed', at: new Date().toISOString(), by: 'customer' }];
        }
        if (modelName === 'MenuItem') {
          doc.available = doc.available !== false;
          doc.published = doc.published !== false;
        }
        col.push(doc);
        created.push(wrapDoc(modelName, doc));
      }

      saveLocalDb();
      return isArray ? created : created[0];
    },

    async findOneAndUpdate(query, update, options = {}) {
      if (!store) await initFallbackStore();
      const col = store[modelName] || (store[modelName] = []);
      let idx = col.findIndex(item => matches(item, query));
      let doc;

      if (idx >= 0) {
        doc = col[idx];
        const changes = update.$set || update;
        Object.assign(doc, changes, { updatedAt: new Date().toISOString() });
      } else if (options.upsert) {
        const initFields = update.$setOnInsert || {};
        const setFields = update.$set || {};
        doc = {
          _id: new mongoose.Types.ObjectId().toString(),
          ...query,
          ...initFields,
          ...setFields,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        col.push(doc);
      } else {
        return null;
      }

      saveLocalDb();
      return wrapDoc(modelName, doc);
    },

    async findByIdAndUpdate(id, update, options = {}) {
      return this.findOneAndUpdate({ _id: String(id) }, update, options);
    },

    async updateOne(query, update, options = {}) {
      const res = await this.findOneAndUpdate(query, update, options);
      return { modifiedCount: res ? 1 : 0, upsertedCount: res && options.upsert ? 1 : 0 };
    },

    async updateMany(query, update) {
      if (!store) await initFallbackStore();
      const col = store[modelName] || [];
      let matchedCount = 0;
      let modifiedCount = 0;
      const changes = update.$set || update;
      const now = new Date().toISOString();
      for (const item of col) {
        if (matches(item, query)) {
          matchedCount++;
          Object.assign(item, clone(changes), { updatedAt: now });
          modifiedCount++;
        }
      }
      if (modifiedCount > 0) saveLocalDb();
      return { matchedCount, modifiedCount };
    },

    async deleteOne(query) {
      if (!store) await initFallbackStore();
      const col = store[modelName] || [];
      const idx = col.findIndex(item => matches(item, query));
      if (idx >= 0) {
        col.splice(idx, 1);
        saveLocalDb();
        return { deletedCount: 1 };
      }
      return { deletedCount: 0 };
    },

    async findByIdAndDelete(id) {
      return this.deleteOne({ _id: String(id) });
    },

    async deleteMany(query) {
      if (!store) await initFallbackStore();
      const col = store[modelName] || [];
      const before = col.length;
      store[modelName] = col.filter(item => !matches(item, query));
      saveLocalDb();
      return { deletedCount: before - store[modelName].length };
    },

    async countDocuments(query = {}) {
      if (!store) await initFallbackStore();
      const col = store[modelName] || [];
      return col.filter(item => matches(item, query)).length;
    },

    async exists(query = {}) {
      if (!store) await initFallbackStore();
      const col = store[modelName] || [];
      const found = col.find(item => matches(item, query));
      return found ? { _id: found._id } : null;
    }
  };
}
