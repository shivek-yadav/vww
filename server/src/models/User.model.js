import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const config = { timestamps: true };
const userSchema = new Schema({ 
    name: { type: String, required: true, trim: true }, 
    email: { type: String, required: true, unique: true, lowercase: true, trim: true }, 
    phone: { type: String, default: '' }, 
    orgName: { type: String, default: '' },
    gstin: { type: String, default: '' },
    address: { type: String, default: '' },
    city: { type: String, default: '' },
    state: { type: String, default: '' },
    pincode: { type: String, default: '' },
    passwordHash: { type: String, required: true, select: false }, 
    role: { type: String, enum: ['customer', 'admin'], default: 'customer' }, 
    status: { type: String, enum: ['active', 'blocked'], default: 'active' }, 
    isEmailVerified: { type: Boolean, default: false },
    emailVerificationOtp: { type: String, select: false },
    emailVerificationExpiresAt: Date,
    resetOtp: { type: String, select: false },
    resetTokenHash: { type: String, select: false }, 
    resetExpiresAt: Date, 
    adminSecurityQuestions: {
        type: [{
            question: { type: String, required: true, trim: true },
            answerHash: { type: String, required: true }
        }],
        select: false,
        default: []
    },
    adminSettingsOtpHash: { type: String, select: false },
    adminSettingsOtpExpiresAt: Date,
    lastLogin: Date, 
    sessionVersion: { type: Number, default: 0 } 
}, config);
export const User = model('User', userSchema);
