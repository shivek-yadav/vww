import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';

// Force isolated local fallback mode before importing app/db so Atlas is never touched
delete process.env.MONGO_URI;
process.env.NODE_ENV = 'test';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbFile = path.resolve(__dirname, '../src/data/local_db.json');

let originalDbBackup = null;
let server = null;
let baseUrl = '';

const { connectDatabase } = await import('../src/config/database.js');
const { User, Inquiry } = await import('../src/models/index.js');
const { clean } = await import('../src/lib/utils.js');
const { app } = await import('../src/app.js');

async function request(urlPath, { method = 'GET', body, token, headers = {} } = {}) {
    const reqHeaders = { ...headers };
    if (body !== undefined) {
        reqHeaders['Content-Type'] = 'application/json';
    }
    if (token) {
        reqHeaders.Authorization = `Bearer ${token}`;
    }
    const res = await fetch(`${baseUrl}${urlPath}`, {
        method,
        headers: reqHeaders,
        body: body !== undefined ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined
    });
    const text = await res.text();
    let json = null;
    try {
        json = JSON.parse(text);
    } catch {
        json = { raw: text };
    }
    return { status: res.status, headers: res.headers, json };
}

before(async () => {
    if (fs.existsSync(dbFile)) {
        originalDbBackup = fs.readFileSync(dbFile, 'utf-8');
        fs.unlinkSync(dbFile);
    }
    await connectDatabase();
    server = await new Promise((resolve) => {
        const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;
});

after(async () => {
    if (server) {
        await new Promise((resolve) => server.close(resolve));
    }
    if (originalDbBackup !== null) {
        fs.writeFileSync(dbFile, originalDbBackup, 'utf-8');
    } else if (fs.existsSync(dbFile)) {
        fs.unlinkSync(dbFile);
    }
});

test('security headers suppress X-Powered-By and enforce clickjacking/MIME protections', async () => {
    const res = await request('/api/v1/health');
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-powered-by'), null);
    assert.equal(res.headers.get('x-frame-options'), 'DENY');
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
});

test('clean() strips OTP hashes and password fields from serialized users', () => {
    const out = clean({
        _id: '671400000000000000000099',
        name: 'Test',
        passwordHash: 'secret-hash',
        resetTokenHash: 'reset-hash',
        resetOtp: 'otp-hash',
        resetExpiresAt: new Date(),
        emailVerificationOtp: 'verify-hash',
        emailVerificationExpiresAt: new Date(),
        __v: 0
    });
    assert.equal(out.id, '671400000000000000000099');
    for (const secretKey of ['passwordHash', 'resetTokenHash', 'resetOtp', 'resetExpiresAt', 'emailVerificationOtp', 'emailVerificationExpiresAt', '__v']) {
        assert.equal(secretKey in out, false, `clean() should strip ${secretKey}`);
    }
});

test('CORS and trustedOrigin reject untrusted origins with 403 instead of 500', async () => {
    const resGet = await request('/api/v1/settings/public', {
        headers: { Origin: 'https://evil-attacker.example' }
    });
    assert.equal(resGet.status, 403);

    const resPost = await request('/api/v1/inquiries', {
        method: 'POST',
        headers: { Origin: 'https://evil-attacker.example' },
        body: { name: 'Attacker', email: 'a@b.com', message: 'Hello world test message' }
    });
    assert.equal(resPost.status, 403);
});

test('NoSQL injection and prototype pollution payloads are sanitized without polluting Object.prototype', async () => {
    const rawPayload = '{"email":{"$gt":""},"password":"Password123","__proto__":{"polluted":true},"constructor":{"prototype":{"pwned":true}}}';
    const res = await request('/api/v1/auth/login', {
        method: 'POST',
        body: rawPayload
    });
    assert.equal(res.status, 400);
    assert.equal({}.polluted, undefined);
    assert.equal({}.pwned, undefined);
});

test('post_order_request blocks price tampering and enforces authoritative DB prices & embroidery surcharge', async () => {
    // Classic V-Neck School Woollen Sweater (671600000000000000000001) has DB price ₹145
    const catalogRes = await request('/api/v1/products');
    assert.equal(catalogRes.status, 200);
    assert.ok(Array.isArray(catalogRes.json.data) && catalogRes.json.data.length > 0);
    const showcaseRes = await request('/api/v1/showcase');
    assert.equal(showcaseRes.status, 200);

    const tampered = await request('/api/v1/wholesale-orders', {
        method: 'POST',
        body: {
            institutionName: 'Security Test Academy',
            contactPerson: 'Tester',
            phone: '+91 9876543210',
            email: 'tester@academy.edu',
            items: [
                {
                    id: '671600000000000000000001',
                    name: 'Forged ₹1 Sweater',
                    quantity: 50,
                    price: 1
                }
            ]
        }
    });
    assert.equal(tampered.status, 201);
    assert.equal(tampered.json.data.items[0].price, 145);
    assert.equal(tampered.json.data.items[0].name, 'Classic V-Neck School Woollen Sweater');
    assert.equal(tampered.json.data.subtotal, 7250);
    assert.equal(tampered.json.data.total, 7250);

    // Verify withEmbroidery adds authoritative +₹15/pc surcharge, still ignoring client price
    const withEmbroidery = await request('/api/v1/order-request', {
        method: 'POST',
        body: {
            institutionName: 'Embroidery Academy',
            contactPerson: 'Tester',
            phone: '+91 9876543211',
            email: 'emb@academy.edu',
            items: [
                {
                    id: '671600000000000000000001',
                    quantity: 10,
                    price: 0.01,
                    customization: { withEmbroidery: true, color: 'Navy Blue' }
                }
            ]
        }
    });
    assert.equal(withEmbroidery.status, 201);
    assert.equal(withEmbroidery.json.data.items[0].price, 160);
    assert.equal(withEmbroidery.json.data.subtotal, 1600);

    // Fake product ID is rejected with 400
    const fakeProd = await request('/api/v1/order-request', {
        method: 'POST',
        body: {
            items: [{ id: 'not-a-valid-id', quantity: 10, price: 1 }]
        }
    });
    assert.equal(fakeProd.status, 400);
});

test('Customer role escalation, IDOR inquiry access/cancel, and sample booking validation', async () => {
    // Register Alice Attacker (attempting role: admin injection)
    const reg = await request('/api/v1/auth/register', {
        method: 'POST',
        body: {
            name: 'Alice',
            email: 'alice.attacker@test.local',
            phone: '+91 9999900001',
            password: 'StrongPassword@123',
            role: 'admin'
        }
    });
    assert.equal(reg.status, 201);
    assert.equal(reg.json.requiresVerification, true);
    const otp = reg.json.devOtp;
    assert.match(otp, /^\d{6}$/);

    // Verify OTP to get customer session token
    const verify = await request('/api/v1/auth/verify-email-otp', {
        method: 'POST',
        body: { email: 'alice.attacker@test.local', otp }
    });
    assert.equal(verify.status, 200);
    assert.equal(verify.json.user.role, 'customer');
    const aliceToken = verify.json.token;

    // Customer cannot access Admin routes
    const unauthAdmin = await request('/api/v1/admin/orders');
    assert.equal(unauthAdmin.status, 401);
    const custAdmin = await request('/api/v1/admin/orders', { token: aliceToken });
    assert.equal(custAdmin.status, 403);

    // Seed victim inquiry with identical name "Alice" but different email/phone
    const victimInquiry = await Inquiry.create({
        name: 'Alice',
        email: 'alice.victim@test.local',
        phone: '+91 9888811111',
        subject: 'Sample Quote: School Blazers',
        message: 'Confidential school inquiry'
    });

    // Attacker must NOT see victim inquiry via name collision
    const myBookings = await request('/api/v1/bookings/my', { token: aliceToken });
    assert.equal(myBookings.status, 200);
    assert.equal(
        myBookings.json.data.some(item => String(item._id) === String(victimInquiry._id)),
        false,
        'IDOR: Attacker must not see another user inquiry sharing the same name'
    );

    // Attacker must NOT cancel victim inquiry
    const cancelAttempt = await request(`/api/v1/bookings/my/${victimInquiry._id}/cancel`, {
        method: 'PATCH',
        token: aliceToken
    });
    assert.equal(cancelAttempt.status, 404);

    // Legitimate sample booking matching BookingPage payload succeeds with server-generated ref
    const legitimateBooking = await request('/api/v1/bookings', {
        method: 'POST',
        token: aliceToken,
        body: {
            name: 'Alice',
            email: 'alice.attacker@test.local',
            phone: '+91 9999900001',
            occasion: 'School Uniform Sweaters (100 pcs) - Test School',
            notes: 'Need wool sample swatch'
        }
    });
    assert.equal(legitimateBooking.status, 201);
    assert.match(legitimateBooking.json.data.bookingNumber, /^VWW-SMP-/);
});

test('Blocked users cannot verify OTP or reset passwords', async () => {
    const reg = await request('/api/v1/auth/register', {
        method: 'POST',
        body: {
            name: 'Blocked User',
            email: 'blocked@test.local',
            password: 'StrongPassword@123'
        }
    });
    assert.equal(reg.status, 201);
    const otp = reg.json.devOtp;

    const u = await User.findOne({ email: 'blocked@test.local' });
    u.status = 'blocked';
    await u.save();

    const verifyBlocked = await request('/api/v1/auth/verify-email-otp', {
        method: 'POST',
        body: { email: 'blocked@test.local', otp }
    });
    assert.equal(verifyBlocked.status, 403);

    const forgotBlocked = await request('/api/v1/auth/forgot-password', {
        method: 'POST',
        body: { email: 'blocked@test.local' }
    });
    assert.equal(forgotBlocked.status, 200);
    assert.equal(forgotBlocked.json.devOtp, undefined);
});

test('Admin CMS, Settings, and Gallery reject javascript: URLs and invalid slugs while saving valid YouTube URLs', async () => {
    // Ensure a test admin account exists in local fallback store
    const adminPass = 'AdminSecTest@2026!';
    const adminEmail = 'secadmin@test.local';
    await User.create({
        name: 'Security Admin',
        email: adminEmail,
        passwordHash: await bcrypt.hash(adminPass, 10),
        role: 'admin',
        status: 'active',
        isEmailVerified: true
    });

    const secQ1 = 'What is your factory city?';
    const secA1 = 'Ludhiana';
    const secQ2 = 'What is your lucky wool number?';
    const secA2 = '786';

    async function loginSecAdmin() {
        const step1 = await request('/api/v1/admin/auth/login', {
            method: 'POST',
            body: { email: adminEmail, password: adminPass }
        });
        assert.equal(step1.status, 200);
        assert.equal(step1.json.token, undefined, 'Admin login step 1 must NOT issue session token before 2 security questions');
        if (step1.json.requiresSecuritySetup) {
            const setup = await request('/api/v1/admin/auth/setup-questions', {
                method: 'POST',
                body: {
                    challengeToken: step1.json.challengeToken,
                    questions: [
                        { question: secQ1, answer: secA1 },
                        { question: secQ2, answer: secA2 }
                    ]
                }
            });
            assert.equal(setup.status, 200);
            assert.ok(setup.json.token);
            return setup.json.token;
        }
        assert.equal(step1.json.requiresSecurityQuestions, true);
        const step2 = await request('/api/v1/admin/auth/verify-questions', {
            method: 'POST',
            body: {
                challengeToken: step1.json.challengeToken,
                answers: [secA1, secA2]
            }
        });
        assert.equal(step2.status, 200);
        assert.ok(step2.json.token);
        return step2.json.token;
    }

    // First-time setup + verify wrong security answer rejection
    const adminToken = await loginSecAdmin();
    const challengeProbe = await request('/api/v1/admin/auth/login', {
        method: 'POST',
        body: { email: adminEmail, password: adminPass }
    });
    assert.equal(challengeProbe.json.requiresSecurityQuestions, true);
    const wrongAns = await request('/api/v1/admin/auth/verify-questions', {
        method: 'POST',
        body: { challengeToken: challengeProbe.json.challengeToken, answers: ['WrongCity', '000'] }
    });
    assert.equal(wrongAns.status, 401);
    assert.equal(wrongAns.json.token, undefined);

    // Settings update without Email OTP must fail
    const noOtpSettings = await request('/api/v1/admin/settings', {
        method: 'PATCH',
        token: adminToken,
        body: { reservationMaxGuests: 500 }
    });
    assert.equal(noOtpSettings.status, 400);

    // Unsafe URLs rejected
    const badSettings = await request('/api/v1/admin/settings', {
        method: 'PATCH',
        token: adminToken,
        body: { heroImage: 'javascript:alert(1)' }
    });
    assert.equal(badSettings.status, 400);

    const badContent = await request('/api/v1/admin/content/home', {
        method: 'PUT',
        token: adminToken,
        body: { heroImage: 'data:text/html,<script>alert(1)</script>' }
    });
    assert.equal(badContent.status, 400);

    const badGallery = await request('/api/v1/admin/gallery', {
        method: 'POST',
        token: adminToken,
        body: { title: 'XSS Probe', url: 'javascript:alert(document.cookie)' }
    });
    assert.equal(badGallery.status, 400);

    // Request Email OTP -> verify valid youtube URL and reservationMaxGuests=500 succeed
    const otpReq = await request('/api/v1/admin/settings/request-otp', {
        method: 'POST',
        token: adminToken,
        body: { summary: 'Test Settings Update' }
    });
    assert.equal(otpReq.status, 200);
    assert.ok(otpReq.json.devOtp);

    const goodSettings = await request('/api/v1/admin/settings', {
        method: 'PATCH',
        token: adminToken,
        body: {
            settingsOtp: otpReq.json.devOtp,
            youtube: 'https://www.youtube.com/@vijaywoollenwork',
            reservationMaxGuests: 500
        }
    });
    assert.equal(goodSettings.status, 200);
    assert.equal(goodSettings.json.data.youtube, 'https://www.youtube.com/@vijaywoollenwork');
    assert.equal(goodSettings.json.data.reservationMaxGuests, 500);
});

let cachedDefaultAdminToken = null;
async function getAdminToken(email = 'secadmin@test.local', password = 'AdminSecTest@2026!', { fresh = false } = {}) {
    if (!fresh && email === 'secadmin@test.local' && cachedDefaultAdminToken) {
        return cachedDefaultAdminToken;
    }
    const s1 = await request('/api/v1/admin/auth/login', {
        method: 'POST',
        body: { email, password }
    });
    assert.equal(s1.status, 200);
    assert.equal(s1.json.requiresSecurityQuestions, true);
    const s2 = await request('/api/v1/admin/auth/verify-questions', {
        method: 'POST',
        body: { challengeToken: s1.json.challengeToken, answers: ['ludhiana', '786'] }
    });
    assert.equal(s2.status, 200);
    if (email === 'secadmin@test.local') {
        cachedDefaultAdminToken = s2.json.token;
    }
    return s2.json.token;
}

test('Admin can create verified client without OTP, link/manage orders & documents, and client views them after login', async () => {
    const adminToken = await getAdminToken();

    // 1. Seed a guest wholesale order matching the client email before profile creation
    const guestOrder = await request('/api/v1/wholesale-orders', {
        method: 'POST',
        body: {
            institutionName: 'St. Xavier Test School',
            contactPerson: 'Vikram Singh',
            phone: '+91 9876543219',
            email: 'vikram.client@test.local',
            fulfillment: 'road_transport',
            address: {
                name: 'Vikram Singh',
                orgName: 'St. Xavier Test School',
                phone: '+91 9876543219',
                email: 'vikram.client@test.local',
                line1: 'Mall Road',
                city: 'Patiala',
                state: 'Punjab',
                pincode: '147001'
            },
            items: [{ id: '671600000000000000000001', quantity: 50 }]
        }
    });
    assert.equal(guestOrder.status, 201);
    const orderId = guestOrder.json.data._id;

    // 2. Admin creates client profile WITHOUT OTP
    const clientPassword = 'ClientPass@2026';
    const createClient = await request('/api/v1/admin/customers', {
        method: 'POST',
        token: adminToken,
        body: {
            name: 'Vikram Singh',
            orgName: 'St. Xavier Test School',
            email: 'vikram.client@test.local',
            password: clientPassword,
            phone: '+91 9876543219',
            city: 'Patiala',
            state: 'Punjab',
            sendWelcomeEmail: true,
            linkMatchingOrders: true
        }
    });
    assert.equal(createClient.status, 201);
    assert.equal(createClient.json.data.isEmailVerified, true);
    assert.equal(createClient.json.data.passwordHash, undefined);
    assert.equal(createClient.json.linkedOrdersCount, 1);
    const clientId = createClient.json.data.id;

    // 3. Client signs in immediately WITHOUT any OTP prompt
    const clientLogin = await request('/api/v1/auth/login', {
        method: 'POST',
        body: { email: 'vikram.client@test.local', password: clientPassword }
    });
    assert.equal(clientLogin.status, 200);
    assert.equal(clientLogin.json.requiresVerification, undefined);
    assert.ok(clientLogin.json.token);
    const clientToken = clientLogin.json.token;

    // 4. Admin updates tracking, status, rejects unsafe document URL, and attaches valid GST Invoice PDF
    const badDoc = await request(`/api/v1/admin/orders/${orderId}/documents`, {
        method: 'POST',
        token: adminToken,
        body: {
            title: 'XSS Doc',
            type: 'gst_invoice',
            url: 'javascript:alert(1)'
        }
    });
    assert.equal(badDoc.status, 400);

    const trackUpdate = await request(`/api/v1/admin/orders/${orderId}`, {
        method: 'PATCH',
        token: adminToken,
        body: {
            transportAgency: 'V-Trans Express',
            trackingNumber: 'LR-998811'
        }
    });
    assert.equal(trackUpdate.status, 200);

    const statusUpdate = await request(`/api/v1/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        token: adminToken,
        body: { status: 'accepted' }
    });
    assert.equal(statusUpdate.status, 200);

    const attachDoc = await request(`/api/v1/admin/orders/${orderId}/documents`, {
        method: 'POST',
        token: adminToken,
        body: {
            title: 'GST Tax Invoice #VWW-101',
            type: 'gst_invoice',
            url: 'https://ik.imagekit.io/llq2q0hkx/vww/invoice-101.pdf',
            note: 'GST 5% invoice & dispatch bilty copy'
        }
    });
    assert.equal(attachDoc.status, 201);
    assert.equal(attachDoc.json.data.documents.length, 1);

    // 5. Client views their orders & documents via customer portal API
    const myOrders = await request('/api/v1/orders/my', { token: clientToken });
    assert.equal(myOrders.status, 200);
    const foundOrder = myOrders.json.data.find(o => String(o._id) === String(orderId));
    assert.ok(foundOrder);
    assert.equal(foundOrder.status, 'accepted');
    assert.equal(foundOrder.transportAgency, 'V-Trans Express');
    assert.equal(foundOrder.trackingNumber, 'LR-998811');
    assert.equal(foundOrder.documents.length, 1);
    assert.equal(foundOrder.documents[0].title, 'GST Tax Invoice #VWW-101');

    // 6. Admin updates client profile + password and logs in with new password
    const updatedPass = 'NewClientPass@2026';
    const patchClient = await request(`/api/v1/admin/customers/${clientId}`, {
        method: 'PATCH',
        token: adminToken,
        body: {
            city: 'Chandigarh',
            newPassword: updatedPass,
            sendCredentialsEmail: true
        }
    });
    assert.equal(patchClient.status, 200);
    assert.equal(patchClient.json.passwordUpdated, true);

    const relogin = await request('/api/v1/auth/login', {
        method: 'POST',
        body: { email: 'vikram.client@test.local', password: updatedPass }
    });
    assert.equal(relogin.status, 200);
    assert.equal(relogin.json.user.city, 'Chandigarh');
});

test('Storewide MRP markup & global/item discount pricing applies authoritatively to public settings and orders', async () => {
    const adminToken = await getAdminToken();

    // 1. Request Email OTP & set 20% MRP markup and 2% storewide discount (base sweater = 145 -> 2% off = 142, MRP = 174)
    const otpReq1 = await request('/api/v1/admin/settings/request-otp', {
        method: 'POST',
        token: adminToken,
        body: { summary: 'Apply 20% MRP & 2% Discount' }
    });
    assert.equal(otpReq1.status, 200);

    const setDiscount = await request('/api/v1/admin/settings', {
        method: 'PATCH',
        token: adminToken,
        body: {
            settingsOtp: otpReq1.json.devOtp,
            globalMarkupPercent: 20,
            globalDiscountPercent: 2
        }
    });
    assert.equal(setDiscount.status, 200);
    assert.equal(setDiscount.json.data.globalMarkupPercent, 20);
    assert.equal(setDiscount.json.data.globalDiscountPercent, 2);

    const pubSettings = await request('/api/v1/settings/public');
    assert.equal(pubSettings.status, 200);
    assert.equal(pubSettings.json.data.globalMarkupPercent, 20);
    assert.equal(pubSettings.json.data.globalDiscountPercent, 2);

    // 2. Submit wholesale order and verify authoritative discounted rate (round(145 * 0.98) = 142)
    const orderRes = await request('/api/v1/wholesale-orders', {
        method: 'POST',
        body: {
            institutionName: 'Discount Test Academy',
            contactPerson: 'Buyer',
            phone: '+91 9876543211',
            email: 'discount.buyer@test.local',
            fulfillment: 'road_transport',
            items: [{ id: '671600000000000000000001', quantity: 50, price: 1 }]
        }
    });
    assert.equal(orderRes.status, 201);
    assert.equal(orderRes.json.data.items[0].price, 142);
    assert.equal(orderRes.json.data.subtotal, 7100);

    // 3. Reset storewide markup & discount cleanly back to 0% via fresh Email OTP
    const otpReq2 = await request('/api/v1/admin/settings/request-otp', {
        method: 'POST',
        token: adminToken,
        body: { summary: 'Reset Storewide Pricing' }
    });
    const resetRes = await request('/api/v1/admin/settings', {
        method: 'PATCH',
        token: adminToken,
        body: {
            settingsOtp: otpReq2.json.devOtp,
            globalMarkupPercent: 0,
            globalDiscountPercent: 0
        }
    });
    assert.equal(resetRes.status, 200);
});

test('Size-wise product rates compute exact mixed-size order totals on server', async () => {
    const adminToken = await getAdminToken();

    // 1. Admin creates product with explicit sizeRates (Size 24: 135, Size 28: 160)
    const createProd = await request('/api/v1/admin/menu', {
        method: 'POST',
        token: adminToken,
        body: {
            name: 'Size Priced V-Neck Pullover',
            description: 'Custom per-size factory rates',
            price: 0,
            category: '671500000000000000000001',
            prepMinutes: 50,
            available: true,
            published: true,
            sizeRates: [
                { size: 'Size 24', rate: 135, chest: 'Chest 28"' },
                { size: 'Size 28', rate: 160, chest: 'Chest 32"' }
            ]
        }
    });
    assert.equal(createProd.status, 201);
    assert.equal(createProd.json.data.price, 135);
    assert.equal(createProd.json.data.sizeRates.length, 2);
    const prodId = createProd.json.data._id;

    // 2. Customer submits mixed-size order (25 * 135 + 25 * 160 = 7375, avg = 147.5)
    const orderRes = await request('/api/v1/wholesale-orders', {
        method: 'POST',
        body: {
            institutionName: 'Mixed Size Academy',
            contactPerson: 'Principal',
            phone: '+91 9876543200',
            email: 'mixedsize@test.local',
            fulfillment: 'road_transport',
            items: [{
                id: prodId,
                quantity: 50,
                price: 10, // tamper attempt ignored
                sizeBreakdown: { 'Size 24': 25, 'Size 28': 25 }
            }]
        }
    });
    assert.equal(orderRes.status, 201);
    assert.equal(orderRes.json.data.items[0].price, 147.5);
    assert.equal(orderRes.json.data.subtotal, 7375);
});

test('Admin bulk menu update updates sizeRates, price & MOQ on selected variants without changing names', async () => {
    const adminToken = await getAdminToken();

    const p1 = await request('/api/v1/admin/menu', {
        method: 'POST',
        token: adminToken,
        body: {
            name: 'Red V-Neck School Sweater',
            description: 'Red variant',
            price: 100,
            category: '671500000000000000000001',
            prepMinutes: 50
        }
    });
    const p2 = await request('/api/v1/admin/menu', {
        method: 'POST',
        token: adminToken,
        body: {
            name: 'Navy V-Neck School Sweater',
            description: 'Navy variant',
            price: 110,
            category: '671500000000000000000001',
            prepMinutes: 50
        }
    });
    assert.equal(p1.status, 201);
    assert.equal(p2.status, 201);

    const id1 = p1.json.data._id;
    const id2 = p2.json.data._id;

    // 1. Set common sizeRates & MOQ across both variants
    const bulkSetRes = await request('/api/v1/admin/menu/bulk', {
        method: 'PATCH',
        token: adminToken,
        body: {
            ids: [id1, id2],
            updates: {
                sizeRates: [
                    { size: 'Size 20', rate: 140, chest: 'Chest 24"' },
                    { size: 'Size 22', rate: 160, chest: 'Chest 26"' }
                ],
                prepMinutes: 75
            }
        }
    });
    assert.equal(bulkSetRes.status, 200);
    assert.equal(bulkSetRes.json.modifiedCount, 2);
    const updated1 = bulkSetRes.json.data.find(x => x._id === id1);
    const updated2 = bulkSetRes.json.data.find(x => x._id === id2);
    assert.equal(updated1.name, 'Red V-Neck School Sweater');
    assert.equal(updated2.name, 'Navy V-Neck School Sweater');
    assert.equal(updated1.price, 140);
    assert.equal(updated2.price, 140);
    assert.equal(updated1.prepMinutes, 75);
    assert.equal(updated2.sizeRates.length, 2);
    assert.equal(updated2.sizeRates[1].rate, 160);

    // 2. Apply flat +₹20 rateAdjustment to both selected variants
    const bulkAdjRes = await request('/api/v1/admin/menu/bulk', {
        method: 'PATCH',
        token: adminToken,
        body: {
            ids: [id1, id2],
            rateAdjustment: { mode: 'flat', amount: 20 }
        }
    });
    assert.equal(bulkAdjRes.status, 200);
    const adj1 = bulkAdjRes.json.data.find(x => x._id === id1);
    const adj2 = bulkAdjRes.json.data.find(x => x._id === id2);
    assert.equal(adj1.price, 160);
    assert.equal(adj2.sizeRates[0].rate, 160);
    assert.equal(adj2.sizeRates[1].rate, 180);

    // 3. Bulk delete both test items cleanly and confirm order-referenced product ('671600000000000000000001') is protected
    const bulkDelRes = await request('/api/v1/admin/menu/bulk-delete', {
        method: 'POST',
        token: adminToken,
        body: { ids: [id1, id2, '671600000000000000000001'] }
    });
    assert.equal(bulkDelRes.status, 200);
    assert.equal(bulkDelRes.json.deletedCount, 2);
    assert.equal(bulkDelRes.json.blocked.length, 1);
    assert.equal(bulkDelRes.json.blocked[0].id, '671600000000000000000001');

    // 4. Bulk CSV/round-trip import parses title, sizeRates string ("Size 20:140 (Chest 24\") | Size 22:160"), mrp & discountPercent
    const csvImportRes = await request('/api/v1/admin/menu/bulk', {
        method: 'POST',
        token: adminToken,
        body: {
            mode: 'upsert',
            items: [{
                title: 'Roundtrip Exported Sweater',
                category: 'School Uniform Sweaters (Full Sleeve)',
                price: 155,
                mrp: 220,
                discountPercent: 10,
                sizeRates: 'Size 20:155 (Chest 24") | Size 22:175 (Chest 26")',
                prepMinutes: 60,
                description: 'Exported and re-uploaded via CSV'
            }]
        }
    });
    assert.equal(csvImportRes.status, 200);
    assert.equal(csvImportRes.json.summary.created, 1);

    const listAfter = await request('/api/v1/admin/menu', { token: adminToken });
    const importedItem = listAfter.json.data.find(x => x.name === 'Roundtrip Exported Sweater');
    assert.ok(importedItem);
    assert.equal(importedItem.mrp, 220);
    assert.equal(importedItem.discountPercent, 10);
    assert.equal(importedItem.sizeRates.length, 2);
    assert.equal(importedItem.sizeRates[1].rate, 175);
});

test('CSP headers, Cache-Control, token rotation & upload magic-byte checks are enforced', async () => {
    const health = await request('/api/v1/health');
    assert.equal(health.status, 200);
    assert.ok(health.headers.get('content-security-policy'), 'CSP header should be present');
    assert.equal(typeof health.json.uptimeSeconds, 'number');
    assert.equal(typeof health.json.memoryMB, 'number');

    const prods = await request('/api/v1/products');
    assert.equal(prods.status, 200);
    assert.match(prods.headers.get('cache-control') || '', /max-age=60/);

    // Token rotation invalidates old token & keeps new token valid
    const oldToken = await getAdminToken('secadmin@test.local', 'AdminSecTest@2026!', { fresh: true });
    const rotated = await request('/api/v1/auth/rotate-token', {
        method: 'POST',
        token: oldToken
    });
    assert.equal(rotated.status, 200);
    assert.ok(rotated.json.token);
    assert.notEqual(rotated.json.token, oldToken);
    cachedDefaultAdminToken = rotated.json.token;

    const oldCheck = await request('/api/v1/admin/auth/me', { token: oldToken });
    assert.equal(oldCheck.status, 401);

    const newCheck = await request('/api/v1/admin/auth/me', { token: rotated.json.token });
    assert.equal(newCheck.status, 200);

    // Spoofed PNG upload (HTML bytes disguised with image/png mime) is rejected cleanly by magic-byte check
    const form = new FormData();
    form.append('image', new Blob(['<html><script>alert(1)</script></html>'], { type: 'image/png' }), 'evil.png');
    const uploadRes = await fetch(`${baseUrl}/api/v1/admin/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${rotated.json.token}` },
        body: form
    });
    assert.equal(uploadRes.status, 400);
    const uploadJson = await uploadRes.json();
    assert.match(uploadJson.message, /Invalid file signature/i);
});

test('Dynamic sitemap.xml includes dedicated category URLs, products and image tags for Google indexing', async () => {
    const res = await fetch(`${baseUrl}/api/v1/sitemap.xml`);
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type') || '', /xml/);
    const xml = await res.text();
    assert.match(xml, /<urlset[^>]+sitemap-image/);
    assert.match(xml, /https:\/\/www\.vijaywoollenwork\.in\/category\/school-uniforms/);
    assert.match(xml, /https:\/\/www\.vijaywoollenwork\.in\/products\/classic-v-neck-school-woollen-sweater/);
    assert.match(xml, /<image:loc>/);
});

test('Site visitor, cart & action funnel tracking enforces validation & admin auth while reporting real metrics', async () => {
    // Reject invalid event type
    const invalid = await request('/api/v1/analytics/track', {
        method: 'POST',
        body: { visitorId: 'vis_test_1', sessionId: 'ses_test_1', event: 'invalid_hack_event' }
    });
    assert.equal(invalid.status, 400);

    // Anonymous requests cannot read admin analytics
    const unauth = await request('/api/v1/admin/analytics');
    assert.equal(unauth.status, 401);

    // Track real visitor journey: page_view -> add_to_cart -> view_cart -> whatsapp_click
    const trackEvents = [
        { visitorId: 'vis_buyer_99', sessionId: 'ses_buyer_99', event: 'page_view', path: '/', label: 'Home' },
        { visitorId: 'vis_buyer_99', sessionId: 'ses_buyer_99', event: 'view_product', path: '/products/classic-v-neck', label: 'Classic V-Neck Sweater' },
        { visitorId: 'vis_buyer_99', sessionId: 'ses_buyer_99', event: 'add_to_cart', path: '/products/classic-v-neck', label: 'Classic V-Neck Sweater', value: 50 },
        { visitorId: 'vis_buyer_99', sessionId: 'ses_buyer_99', event: 'view_cart', path: '/cart', label: 'Quote Cart Page' },
        { visitorId: 'vis_buyer_99', sessionId: 'ses_buyer_99', event: 'whatsapp_click', path: '/cart', label: 'WhatsApp Quote' },
        // Admin console navigation is automatically skipped
        { visitorId: 'vis_admin_1', sessionId: 'ses_admin_1', event: 'page_view', path: '/admin/orders', label: 'Admin Orders' }
    ];

    for (const ev of trackEvents) {
        const res = await request('/api/v1/analytics/track', { method: 'POST', body: ev });
        assert.equal(res.status, 202);
    }

    const adminToken = await getAdminToken();
    const report = await request('/api/v1/admin/analytics?days=7', { token: adminToken });
    assert.equal(report.status, 200);
    const data = report.json.data;
    assert.ok(data.summary.uniqueVisitors >= 1);
    assert.ok(data.summary.pageViews >= 1);
    assert.ok(data.summary.addToCartVisitors >= 1);
    assert.ok(data.summary.cartVisitors >= 1);
    assert.ok(data.summary.whatsappClicks >= 1);
    assert.ok(Array.isArray(data.funnel) && data.funnel.length === 5);
    assert.ok(data.topCartProducts.some(p => p.name === 'Classic V-Neck Sweater' && p.pieces >= 50));
    assert.ok(!data.topPages.some(p => p.path.startsWith('/admin')));
});
