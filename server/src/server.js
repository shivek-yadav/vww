import 'dotenv/config';
import { connectDatabase, cleanMongoUri, isFallbackActive } from './config/database.js';
import { app } from './app.js';
if (process.env.NODE_ENV !== 'test') {
    const port = Number(process.env.PORT || 5000);
    if (!cleanMongoUri()) {
        console.error('MONGO_URI is missing. Copy server/.env.example to server/.env');
        process.exit(1);
    }
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
        console.error('JWT_SECRET must have at least 32 characters');
        process.exit(1);
    }
    try {
        await connectDatabase();
        if (isFallbackActive()) {
            console.log('Database mode: resilient local fallback (background Atlas reconnect enabled)');
        } else {
            console.log('Database mode: MongoDB Atlas connected');
        }
        app.listen(port, '0.0.0.0', () => console.log(`Vijay Woollen Works API listening on port ${port}`));
    }
    catch (e) {
        console.error('Server startup failed:', e.message);
        process.exit(1);
    }
}
