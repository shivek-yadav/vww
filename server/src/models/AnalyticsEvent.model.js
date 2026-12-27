import mongoose from 'mongoose';

const { Schema, model } = mongoose;

export const ANALYTICS_EVENTS = [
  'page_view',
  'view_category',
  'view_product',
  'add_to_cart',
  'remove_from_cart',
  'view_cart',
  'begin_checkout',
  'place_order',
  'submit_inquiry',
  'request_sample',
  'whatsapp_click',
  'call_click',
  'download_catalog',
  'search_catalog'
];

const analyticsEventSchema = new Schema(
  {
    visitorId: { type: String, required: true, index: true, maxlength: 80 },
    sessionId: { type: String, required: true, index: true, maxlength: 80 },
    event: { type: String, required: true, enum: ANALYTICS_EVENTS, index: true },
    path: { type: String, default: '/', maxlength: 180 },
    label: { type: String, default: '', maxlength: 200 },
    value: { type: Number, default: 0 },
    device: { type: String, enum: ['mobile', 'tablet', 'desktop'], default: 'desktop' },
    referrer: { type: String, default: 'direct', maxlength: 160 },
    user: { type: Schema.Types.ObjectId, ref: 'User' }
  },
  { timestamps: true }
);

analyticsEventSchema.index({ createdAt: -1 });
analyticsEventSchema.index({ event: 1, createdAt: -1 });

export const AnalyticsEvent = model('AnalyticsEvent', analyticsEventSchema);
