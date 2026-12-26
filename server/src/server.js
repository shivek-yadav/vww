import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDatabase, cleanMongoUri, isFallbackActive } from './config/database.js';
import { runMigrations } from './migrations/index.js';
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
            await runMigrations().catch((err) => console.warn('[Migration notice]:', err.message));
        }

        const httpServer = app.listen(port, '0.0.0.0', () => {
            console.log(`Vijay Woollen Work API listening on port ${port}`);
        });

        let shuttingDown = false;
        const shutdown = (signal) => {
            if (shuttingDown) return;
            shuttingDown = true;
            console.log(`[Shutdown] Received ${signal}. Closing HTTP server & DB connections cleanly...`);
            httpServer.close(async () => {
                try {
                    if (mongoose.connection.readyState === 1) {
                        await mongoose.connection.close();
                    }
                    console.log('[Shutdown] Clean exit complete.');
                    process.exit(0);
                } catch (err) {
                    console.error('[Shutdown] Error closing DB:', err.message);
                    process.exit(1);
                }
            });
            setTimeout(() => {
                console.error('[Shutdown] Timed out after 10s; forcing exit.');
                process.exit(1);
            }, 10000).unref();
        };

        process.on('SIGTERM', () => shutdown('SIGTERM'));
        process.on('SIGINT', () => shutdown('SIGINT'));
    }
    catch (e) {
        console.error('Server startup failed:', e.message);
        process.exit(1);
    }
}
