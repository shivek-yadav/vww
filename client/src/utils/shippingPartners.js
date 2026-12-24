/**
 * Multi-Delivery & B2B Logistics Partner Registry for Vijay Woollen Work (Origin: Ludhiana, Punjab)
 *
 * Includes:
 * 1. BharatShip B2B Rate Card Partners (Xpressbees Surface, Allcargo Logistics Surface/Air, Delhivery 6CFT)
 *    with origin-from-Punjab zone rates and per-LR surcharges (FSC, Docket, ROV, GST).
 * 2. BRL Logistic Ltd. (verified details from brllogistic.com — Road FTL, ConCor Rail Container, Air, ODC Cargo).
 * 3. VRL Logistics Ltd. (Ludhiana Transport Nagar bale/parcel transport), Custom Road Transport & Factory Pickup.
 */

export const BHARATSHIP_RATE_CARDS = {
    xpressbees_surface: {
        id: 'xpressbees_surface',
        name: 'Xpressbees B2B Surface',
        badge: 'BharatShip B2B',
        mode: 'Surface Courier',
        fulfillmentKey: 'express_courier',
        originZone: 'CHD (Punjab / Chandigarh)',
        minWeightKg: 10,
        minFreight: 250,
        fscPercent: 15,
        docketCharge: 75,
        rovBase: 75,
        rovPercent: 0,
        pickupCharge: 0,
        greenTax: 75,
        thcPerKg: 0,
        volumetricDivisor: 4500,
        gstPercent: 18,
        eta: '3–7 Days',
        heavyNote: '₹2.5/kg extra for box >=50 kg · Floor delivery ₹1/kg',
        zones: {
            PNQ: 10.9, BOM: 10.9, AMD: 9.8, DEL: 7.8, CHD: 6.7, 'J&K': 8.8,
            HYD: 11.9, BLR: 11.9, MAA: 11.9, CJB: 12.9, COK: 15.5, IND: 9.3,
            NGP: 10.4, CCU: 13.5, GAU: 16.6, NE: 24.8, LKO: 9.3, PAT: 12.4
        }
    },
    allcargo_surface: {
        id: 'allcargo_surface',
        name: 'Allcargo Logistics Surface',
        badge: 'BharatShip B2B',
        mode: 'B2B Surface Cargo',
        fulfillmentKey: 'road_transport',
        originZone: 'North 2 (Punjab)',
        minWeightKg: 10,
        minFreight: 300,
        fscPercent: 15,
        docketCharge: 75,
        rovBase: 75,
        rovPercent: 0.1,
        pickupCharge: 0,
        greenTax: 0,
        thcPerKg: 0,
        volumetricDivisor: 4500,
        gstPercent: 18,
        eta: '4–8 Days',
        heavyNote: 'Heavy box: ₹2/kg (71–200 kg), ₹5/kg (201–700 kg)',
        zones: {
            North1: 5.8, North2: 5.8, West1: 8.6, West2: 9.8,
            South1: 11.5, South2: 14.4, East: 12.4,
            NorthEast: 16.7, NorthEast1: 17.8, SXR: 11.5, IXZ: 138
        }
    },
    allcargo_air: {
        id: 'allcargo_air',
        name: 'Allcargo Logistics Air',
        badge: 'BharatShip Air',
        mode: 'Express Air Cargo',
        fulfillmentKey: 'express_courier',
        originZone: 'North (Punjab Air Hub)',
        minWeightKg: 5,
        minFreight: 650,
        fscPercent: 30,
        docketCharge: 75,
        rovBase: 75,
        rovPercent: 0.1,
        pickupCharge: 0,
        greenTax: 0,
        thcPerKg: 3,
        volumetricDivisor: 4736,
        gstPercent: 18,
        eta: '1–3 Days (Air)',
        heavyNote: 'Includes ₹3/kg Air Terminal Handling · Fastest pan-India option',
        zones: {
            West: 74.8, South: 86.3, Central: 74.8, North: 63.3,
            East: 86.3, 'North East': 126.5, IXZZ: 172.5, 'J&K': 172.5
        }
    },
    delhivery_surface: {
        id: 'delhivery_surface',
        name: 'Delhivery B2B Surface (6CFT)',
        badge: 'BharatShip B2B',
        mode: 'B2B Heavy Surface',
        fulfillmentKey: 'express_courier',
        originZone: 'N2 (Punjab)',
        minWeightKg: 20,
        minFreight: 400,
        fscPercent: 15,
        docketCharge: 110,
        rovBase: 110,
        rovPercent: 0,
        pickupMin: 100,
        pickupPerKg: 1,
        greenTaxMin: 75,
        greenTaxPerKg: 0.5,
        thcPerKg: 0,
        volumetricDivisor: 4500,
        gstPercent: 18,
        eta: '3–7 Days',
        heavyNote: 'Min 20 kg LR · Pickup max(₹100, ₹1/kg) · Heavy (250kg+) ₹3–3.5/kg',
        zones: {
            N1: 7.4, N2: 6.9, 'JK/HP': 12.7, E: 15, NE: 21.9, NE1: 27.6,
            W1: 10.4, W2: 12.7, S1: 16.1, S2: 17.8, Central: 10.4
        }
    }
};

export const BRL_LOGISTIC_INFO = {
    id: 'brl_logistic',
    name: 'BRL Logistic Ltd.',
    badge: 'Road / ConCor Rail / Air',
    website: 'https://brllogistic.com/',
    callCenterPhones: ['+91-9099920731', '+91-9099045731', '+91-8306225777'],
    landline: '+91-79-29757731 / 29657731',
    headOfficeAddress: 'E-204, Pushkar Heights, Opp. Sitabag Society, Isanpur-Vatva Road, Isanpur, Ahmedabad – 382443, Gujarat',
    northHub: {
        city: 'Gurugram (Delhi NCR Hub)',
        address: '42/38, Rajiv Colony – Vashisth Complex, WH-8, Near Foot Over Bridge, Gurugram – 122004',
        phone: '+91-9099907731',
        email: 'gurugram@brllogistic.com'
    },
    services: [
        'Road Freight (Full Truck Load / FTL & point-to-point bulk factory dispatch)',
        'Containerized Rail Freight (ConCor single & double-stack rail for zero-damage bulk transit)',
        'Air Freight (registered with Delhi IGI Airport) & Sea Freight Forwarding',
        'ODC / Project Cargo & ERP-enabled live consignment tracking'
    ],
    branches: [
        { city: 'Gurugram (North)', phone: '+91-9099907731', email: 'gurugram@brllogistic.com', address: '42/38, Rajiv Colony-Vashisth Complex, WH-8, Gurugram – 122004' },
        { city: 'Ahmedabad (HO/Rail)', phone: '+91-79-25462731, +91-9099045731', email: 'rail.ahmedabad@brllogistic.com', address: '605, 6th Floor, P.B. Parekh Tower, Kankaria, Ahmedabad – 380022' },
        { city: 'Gandhidham', phone: '+91-7600220731, +91-9227027731', email: 'gandhidham@brllogistic.com', address: 'Solitaire Plaza, Plot 25, Ward 8-B, Subhash Nagar, Gandhidham' },
        { city: 'Mundra Port', phone: '+91-9099873731', email: 'mundra@brllogistic.com', address: 'Purvi Park No. 8, Nana Kapaya, Nr. Adani School, Mundra – 370421' },
        { city: 'Morbi', phone: '+91-6358848731, +91-9099928731', email: 'morbi@brllogistic.com', address: 'N.H. 27, Nr. Gurunanak Punjab Transport, Mahendra Nagar Crossing, Morbi – 363642' },
        { city: 'Kolkata', phone: '+91-6358842731, +91-6358854731', email: 'kolkata@brllogistic.com', address: 'Room 403, Jai Matadi Towers, 21 Dobson Road, Howrah – 711101' },
        { city: 'Bangalore', phone: '+91-6385560731, +91-9099912731', email: 'bangalore@brllogistic.com', address: 'Kushal Residency #05, Mahadevapura Post, Bangalore – 560048' },
        { city: 'Mangalore', phone: '+91-6358858731', email: 'mangalore@brllogistic.com', address: 'Vaibhav House, Kottara Chowki, Ashok Nagar Post, Mangalore – 575006' }
    ]
};

export const VRL_LOGISTICS_INFO = {
    id: 'vrl_logistics',
    name: 'VRL Logistics Ltd.',
    badge: 'Bale & Parcel Transport',
    website: 'https://www.vrlgroup.in/',
    helpline: '1800 599 7800',
    ludhianaBranch: 'Plot No. 40-A, Transport Nagar, Ludhiana – 141003 (Also Industrial Area A)',
    services: [
        'Bale, Carton & Commercial Parcel Booking across pan-India hubs',
        'Godown Collection (branch delivery) & Door Delivery / To-Pay Bilty options',
        'LTL Part-Load & FTL Heavy Industrial Cargo with online consignment tracking'
    ]
};

export const EXTRA_LOGISTICS_PARTNERS = [
    {
        id: 'brl_road_rail',
        name: 'BRL Logistic Ltd. (Road FTL / Rail / Air)',
        badge: 'BRL Direct Cargo',
        mode: 'Road / Rail Container / FTL',
        fulfillmentKey: 'road_transport',
        transportLabel: 'BRL Logistic Ltd. (brllogistic.com)',
        eta: '3–8 Days (Route Quoted)',
        billingNote: 'Quote based on actual weight/FTL route · Call +91-9099920731 / Gurugram +91-9099907731'
    },
    {
        id: 'vrl_transport',
        name: 'VRL Logistics Ltd. (Parcel & Bale)',
        badge: 'Transport Bilty',
        mode: 'Godown / Door Parcel',
        fulfillmentKey: 'road_transport',
        transportLabel: 'VRL Logistics Ltd. (Transport Nagar, Ludhiana)',
        eta: '4–8 Days',
        billingNote: 'To-Pay / Paid Bilty at VRL Ludhiana Hub · Toll-Free 1800 599 7800'
    },
    {
        id: 'custom_road_transport',
        name: 'Other Transport / Railway Parcel',
        badge: 'Bilty / Own Carrier',
        mode: 'V-Trans, TCI, Safexpress, Rail',
        fulfillmentKey: 'road_transport',
        transportLabel: 'Standard Road Transport / Custom Agency',
        eta: '4–9 Days',
        billingNote: 'Specify your preferred transport company or nearest railway station below'
    },
    {
        id: 'factory_pickup',
        name: 'Ludhiana Factory Self-Pickup',
        badge: 'Zero Freight',
        mode: 'Ex-Factory Gate',
        fulfillmentKey: 'factory_pickup',
        transportLabel: 'Factory Self-Pickup (Purana Bazaar, Ludhiana)',
        eta: 'Same Day once Packed',
        billingNote: 'B-V-1209, Purana Bazaar, Buhrampuri, Ludhiana – 141008'
    }
];

function resolveStateZones(state = '', city = '') {
    const st = String(state || '').trim().toLowerCase();
    const ct = String(city || '').trim().toLowerCase();

    // City overrides first for accurate BharatShip sub-zones
    if (/(pune|kolhapur|aurangabad|satara)/.test(ct) || st === 'goa') {
        return { xb: 'PNQ', acSurface: 'West2', acAir: 'West', dlv: 'W2' };
    }
    if (/(mumbai|bhiwandi|panvel|nashik|thane)/.test(ct)) {
        return { xb: 'BOM', acSurface: 'West1', acAir: 'West', dlv: 'W2' };
    }
    if (/(gurgaon|gurugram|faridabad|ghaziabad|noida|delhi|new delhi)/.test(ct) || st === 'delhi') {
        return { xb: 'DEL', acSurface: 'North1', acAir: 'North', dlv: 'N1' };
    }
    if (/(lucknow|kanpur|varanasi|agra|mathura|allahabad|prayagraj|gorakhpur)/.test(ct)) {
        return { xb: 'LKO', acSurface: 'North2', acAir: 'North', dlv: 'N1' };
    }
    if (/(coimbatore|erode|salem|tirupur)/.test(ct)) {
        return { xb: 'CJB', acSurface: 'South2', acAir: 'South', dlv: 'S1' };
    }
    if (/(chennai|madurai|trichy|tirunelveli|tuticorin)/.test(ct) || st === 'puducherry') {
        return { xb: 'MAA', acSurface: 'South1', acAir: 'South', dlv: 'S1' };
    }
    if (st === 'tamil nadu') {
        return { xb: 'MAA', acSurface: 'South2', acAir: 'South', dlv: 'S1' };
    }
    if (/(guwahati|dispur)/.test(ct)) {
        return { xb: 'GAU', acSurface: 'NorthEast', acAir: 'North East', dlv: 'NE' };
    }
    if (/(srinagar|sxr)/.test(ct)) {
        return { xb: 'J&K', acSurface: 'SXR', acAir: 'J&K', dlv: 'JK/HP' };
    }
    if (/(port blair|andaman)/.test(st + ct)) {
        return { xb: 'NE', acSurface: 'IXZ', acAir: 'IXZZ', dlv: 'NE1' };
    }

    // State-level mapping
    if (['punjab', 'chandigarh', 'haryana', 'himachal pradesh', 'uttarakhand'].includes(st)) {
        if (st === 'haryana') return { xb: 'CHD', acSurface: 'North2', acAir: 'North', dlv: 'N1' };
        if (st === 'himachal pradesh') return { xb: 'CHD', acSurface: 'North2', acAir: 'North', dlv: 'JK/HP' };
        return { xb: 'CHD', acSurface: 'North2', acAir: 'North', dlv: 'N2' };
    }
    if (['jammu & kashmir', 'ladakh'].includes(st)) {
        return { xb: 'J&K', acSurface: 'North2', acAir: 'J&K', dlv: 'JK/HP' };
    }
    if (st === 'rajasthan') {
        return { xb: 'DEL', acSurface: 'North2', acAir: 'North', dlv: 'N1' };
    }
    if (st === 'uttar pradesh') {
        return { xb: 'LKO', acSurface: 'North2', acAir: 'North', dlv: 'N1' };
    }
    if (['gujarat', 'dadra & nagar haveli and daman & diu'].includes(st)) {
        return { xb: 'AMD', acSurface: 'West1', acAir: 'West', dlv: 'W1' };
    }
    if (st === 'maharashtra') {
        return { xb: 'BOM', acSurface: 'West2', acAir: 'West', dlv: 'W2' };
    }
    if (st === 'madhya pradesh') {
        return { xb: 'IND', acSurface: 'West2', acAir: 'Central', dlv: 'Central' };
    }
    if (st === 'chhattisgarh') {
        return { xb: 'NGP', acSurface: 'West2', acAir: 'Central', dlv: 'E' };
    }
    if (['bihar', 'jharkhand'].includes(st)) {
        return { xb: 'PAT', acSurface: 'East', acAir: 'East', dlv: 'E' };
    }
    if (['west bengal', 'odisha'].includes(st)) {
        return { xb: 'CCU', acSurface: 'East', acAir: 'East', dlv: 'E' };
    }
    if (st === 'sikkim') {
        return { xb: 'NE', acSurface: 'East', acAir: 'East', dlv: 'NE1' };
    }
    if (['andhra pradesh', 'telangana'].includes(st)) {
        return { xb: 'HYD', acSurface: 'South1', acAir: 'South', dlv: 'S1' };
    }
    if (st === 'karnataka') {
        return { xb: 'BLR', acSurface: 'South1', acAir: 'South', dlv: 'S1' };
    }
    if (['kerala', 'lakshadweep'].includes(st)) {
        return { xb: 'COK', acSurface: 'South2', acAir: 'South', dlv: 'S2' };
    }
    if (['assam', 'arunachal pradesh', 'manipur', 'meghalaya', 'mizoram', 'nagaland', 'tripura'].includes(st)) {
        return { xb: 'NE', acSurface: 'NorthEast1', acAir: 'North East', dlv: 'NE1' };
    }
    return { xb: 'DEL', acSurface: 'North1', acAir: 'North', dlv: 'N1' };
}

/**
 * Estimates total BharatShip B2B freight in INR for a given partner, weight (kg), invoice value, and destination.
 */
export function calculateBharatShipEstimate({ partnerId, weightKg = 25, invoiceValue = 15000, state = 'Punjab', city = 'Ludhiana' }) {
    const card = BHARATSHIP_RATE_CARDS[partnerId];
    if (!card) return null;

    const zones = resolveStateZones(state, city);
    const zoneKey =
        partnerId === 'xpressbees_surface' ? zones.xb :
        partnerId === 'allcargo_surface' ? zones.acSurface :
        partnerId === 'allcargo_air' ? zones.acAir :
        zones.dlv;

    const ratePerKg = Number(card.zones[zoneKey] ?? 10);
    const chargeableWeight = Math.max(card.minWeightKg, Math.round(Number(weightKg) || card.minWeightKg));

    const rawBaseFreight = chargeableWeight * ratePerKg;
    const baseFreight = Math.max(card.minFreight, Math.round(rawBaseFreight));
    const fscAmount = Math.round(baseFreight * (card.fscPercent / 100));
    const rovAmount = card.rovPercent > 0
        ? Math.max(card.rovBase, Math.round(Number(invoiceValue || 0) * (card.rovPercent / 100)))
        : card.rovBase;
    const pickupAmount = card.pickupMin ? Math.max(card.pickupMin, Math.round(chargeableWeight * (card.pickupPerKg || 0))) : 0;
    const greenTaxAmount = card.greenTaxMin
        ? Math.max(card.greenTaxMin, Math.round(chargeableWeight * (card.greenTaxPerKg || 0)))
        : (card.greenTax || 0);
    const thcAmount = card.thcPerKg ? Math.round(chargeableWeight * card.thcPerKg) : 0;

    const preTaxTotal = baseFreight + fscAmount + card.docketCharge + rovAmount + pickupAmount + greenTaxAmount + thcAmount;
    const gstAmount = Math.round(preTaxTotal * (card.gstPercent / 100));
    const estimatedTotal = Math.round(preTaxTotal + gstAmount);

    return {
        partnerId,
        zoneKey,
        ratePerKg,
        chargeableWeight,
        baseFreight,
        fscAmount,
        docketCharge: card.docketCharge,
        rovAmount,
        pickupAmount,
        greenTaxAmount,
        thcAmount,
        gstAmount,
        estimatedTotal
    };
}
