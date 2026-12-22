import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const config = { timestamps: true };
export const SiteSettings = model('SiteSettings', new Schema({
    key: { type: String, unique: true, default: 'primary' },
    restaurantName: { type: String, default: 'Vijay Woollen Works' },
    tagline: { type: String, default: 'Manufacturer of School Uniforms & Winter Knitwear' },
    phone: { type: String, default: '+91 84272 57106' },
    email: { type: String, default: 'vijaywoolenwork@gmail.com' },
    address: { type: String, default: 'B-V-1209, Purana Bazaar, Buhrampuri, Ludhiana - 141008, Punjab, India' },
    city: { type: String, default: 'Ludhiana' },
    mapUrl: String,
    instagram: String,
    facebook: String,
    youtube: { type: String, default: 'https://www.youtube.com/@vijaywoollenwork' },
    openingHours: [{ day: String, open: String, close: String, closed: Boolean }],
    bookingEnabled: { type: Boolean, default: true },
    orderingEnabled: { type: Boolean, default: true },
    deliveryEnabled: { type: Boolean, default: true },
    deliveryFee: { type: Number, default: 0 },
    freeDeliveryThreshold: { type: Number, default: 5000 },
    taxPercentage: { type: Number, default: 5 },
    currencySymbol: { type: String, default: '₹' },
    announcement: { type: String, default: '✦ Annual Bumper Wholesale Offer: Special bulk rates on School Sweaters & Uniforms ✦ Pan-India Factory Dispatch ✦' },
    announcementEnabled: { type: Boolean, default: true },
    promoCode: { type: String, default: 'VWWSEASON' },
    promoDiscount: { type: Number, default: 15 },
    heroTitle: { type: String, default: "India's Trusted Manufacturer of School Uniforms & Winter Knitwear" },
    heroSubtitle: { type: String, default: 'Direct factory production from Ludhiana, Punjab for schools, colleges, corporates & distributors.' },
    heroBadge: { type: String, default: 'GST: 03AWNPV3468J1ZX · MSME UDYAM CERTIFIED' },
    heroImage: String,
    reservationMaxGuests: { type: Number, default: 500 },
    minReservationLeadHours: { type: Number, default: 24 }
}, config));
