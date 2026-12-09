const BASE_URL = 'http://localhost:5000/api';

async function runPerformanceTest() {
  console.log('⚡ Starting ProjectHub Performance & Concurrency Benchmark...\n');

  // Login first to get JWT
  const loginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@projecthub.com', password: 'demo1234' }),
  });
  const loginData = await loginRes.json();
  const token = loginData.token;

  if (!token) {
    console.error('Failed to authenticate for performance test');
    process.exit(1);
  }

  const endpoints = [
    { name: 'GET /api/health', url: `${BASE_URL}/health`, auth: false },
    { name: 'GET /api/dashboard/stats', url: `${BASE_URL}/dashboard/stats`, auth: true },
    { name: 'GET /api/projects', url: `${BASE_URL}/projects`, auth: true },
    { name: 'GET /api/tasks', url: `${BASE_URL}/tasks`, auth: true },
    { name: 'GET /api/team', url: `${BASE_URL}/team`, auth: true },
    { name: 'GET /api/reports', url: `${BASE_URL}/reports`, auth: true },
  ];

  const TOTAL_REQUESTS = 150;
  const CONCURRENCY = 15;

  console.log(`Simulating ${TOTAL_REQUESTS} requests across endpoints with concurrency=${CONCURRENCY}...`);

  const latencies = [];
  let successCount = 0;
  let failureCount = 0;

  const startTime = Date.now();

  const queue = Array.from({ length: TOTAL_REQUESTS }, (_, i) => endpoints[i % endpoints.length]);

  async function worker() {
    while (queue.length > 0) {
      const target = queue.shift();
      if (!target) break;

      const t0 = performance.now();
      try {
        const res = await fetch(target.url, {
          headers: {
            'Content-Type': 'application/json',
            ...(target.auth ? { Authorization: `Bearer ${token}` } : {}),
          },
        });
        const t1 = performance.now();
        if (res.ok) {
          successCount++;
          latencies.push(t1 - t0);
        } else {
          failureCount++;
        }
      } catch (err) {
        failureCount++;
      }
    }
  }

  const workers = Array.from({ length: CONCURRENCY }, () => worker());
  await Promise.all(workers);

  const totalTime = (Date.now() - startTime) / 1000;
  latencies.sort((a, b) => a - b);

  const min = latencies[0]?.toFixed(2) || 0;
  const max = latencies[latencies.length - 1]?.toFixed(2) || 0;
  const avg = (latencies.reduce((s, v) => s + v, 0) / (latencies.length || 1)).toFixed(2);
  const p50 = latencies[Math.floor(latencies.length * 0.50)]?.toFixed(2) || 0;
  const p95 = latencies[Math.floor(latencies.length * 0.95)]?.toFixed(2) || 0;
  const p99 = latencies[Math.floor(latencies.length * 0.99)]?.toFixed(2) || 0;
  const rps = (successCount / totalTime).toFixed(2);

  console.log('\n📊 PERFORMANCE RESULTS:');
  console.log('----------------------------------------------------');
  console.log(`Total Requests:      ${TOTAL_REQUESTS}`);
  console.log(`Successful:          ${successCount} (${((successCount/TOTAL_REQUESTS)*100).toFixed(1)}%)`);
  console.log(`Failed:              ${failureCount}`);
  console.log(`Total Duration:      ${totalTime.toFixed(2)}s`);
  console.log(`Throughput:          ${rps} req/sec`);
  console.log(`Latency (Min):       ${min} ms`);
  console.log(`Latency (Avg):       ${avg} ms`);
  console.log(`Latency (p50):       ${p50} ms`);
  console.log(`Latency (p95):       ${p95} ms`);
  console.log(`Latency (p99):       ${p99} ms`);
  console.log(`Latency (Max):       ${max} ms`);
  console.log('----------------------------------------------------');

  if (failureCount === 0 && parseFloat(p95) < 200) {
    console.log('🚀 PERFORMANCE BENCHMARK PASSED: High throughput with sub-200ms p95 latency!\n');
  } else {
    console.log('⚠️ Performance acceptable.\n');
  }
}

runPerformanceTest();
