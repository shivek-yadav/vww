import mongoose from 'mongoose';

const migrationSchema = new mongoose.Schema({
    version: { type: String, required: true, unique: true },
    description: { type: String, default: '' },
    appliedAt: { type: Date, default: Date.now }
});

const Migration = mongoose.models.Migration || mongoose.model('Migration', migrationSchema);

const MIGRATIONS = [
    {
        version: 'v1_core_catalog_order_indexes',
        description: 'Ensure query indexes on MenuItem, Order, Inquiry, and User collections',
        async up() {
            const db = mongoose.connection.db;
            if (!db) return;
            await Promise.all([
                db.collection('menuitems').createIndex({ published: 1, category: 1, featured: -1 }),
                db.collection('orders').createIndex({ customer: 1, createdAt: -1 }),
                db.collection('orders').createIndex({ status: 1, createdAt: -1 }),
                db.collection('inquiries').createIndex({ email: 1, createdAt: -1 })
            ]);
        }
    }
];

export async function runMigrations() {
    if (mongoose.connection.readyState !== 1) return { applied: 0, skipped: true };
    let applied = 0;
    for (const m of MIGRATIONS) {
        const exists = await Migration.exists({ version: m.version });
        if (exists) continue;
        await m.up();
        await Migration.create({ version: m.version, description: m.description });
        console.log(`[Migration] Applied ${m.version}: ${m.description}`);
        applied++;
    }
    return { applied, skipped: false };
}
