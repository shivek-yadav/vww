/**
 * Zero-dependency HTTP concurrency & latency load test script.
 * Usage: node server/scripts/loadtest.mjs [baseUrl] [concurrency] [totalRequests]
 */
const baseUrl = (process.argv[2] || 'http://127.0.0.1:5000').replace(/\/+$/, '');
const concurrency = Math.max(1, Number(process.argv[3] || 20));
const totalRequests = Math.max(10, Number(process.argv[4] || 200));

const endpoints = ['/api/v1/health', '/api/v1/settings/public', '/api/v1/products'];

const latencies = [];
let successCount = 0;
let failCount = 0;
let cursor = 0;

async function worker() {
    while (true) {
        const idx = cursor++;
        if (idx >= totalRequests) break;
        const path = endpoints[idx % endpoints.length];
        const t0 = performance.now();
        try {
            const res = await fetch(`${baseUrl}${path}`, { signal: AbortSignal.timeout(10000) });
            await res.arrayBuffer();
            const ms = performance.now() - t0;
            latencies.push(ms);
            if (res.ok) successCount++;
            else failCount++;
        } catch {
            latencies.push(performance.now() - t0);
            failCount++;
        }
    }
}

const started = performance.now();
await Promise.all(Array.from({ length: concurrency }, () => worker()));
const totalSec = (performance.now() - started) / 1000;

latencies.sort((a, b) => a - b);
const p = (pct) => latencies[Math.min(latencies.length - 1, Math.floor((pct / 100) * latencies.length))] || 0;
const avg = latencies.reduce((a, b) => a + b, 0) / Math.max(1, latencies.length);

console.log(`Load Test Complete -> Target: ${baseUrl}`);
console.log(`Requests: ${totalRequests} | Concurrency: ${concurrency} | Duration: ${totalSec.toFixed(2)}s | RPS: ${(totalRequests / totalSec).toFixed(1)}`);
console.log(`Success: ${successCount} | Failed: ${failCount}`);
console.log(`Latency (ms) -> Avg: ${avg.toFixed(1)} | p50: ${p(50).toFixed(1)} | p95: ${p(95).toFixed(1)} | max: ${p(100).toFixed(1)}`);

if (failCount > 0) {
    process.exitCode = 1;
}
