const assert = require('assert');

const BASE_URL = 'http://localhost:5000/api';

async function req(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function runTests() {
  console.log('🧪 Starting ProjectHub Comprehensive API Test Suite...\n');
  let token = '';
  let testUserId = '';
  let testProjectId = '';
  let testMemberId = '';
  let testTaskId = '';

  const testEmail = `testuser_${Date.now()}@example.com`;

  try {
    // 1. Health Check
    console.log('1. Testing /api/health ...');
    const health = await req('/health');
    assert.strictEqual(health.status, 200);
    assert.strictEqual(health.data.status, 'UP');
    assert.strictEqual(health.data.database.status, 'CONNECTED');
    console.log('   ✅ Health check passed. Database connected.\n');

    // 2. Authentication - Registration
    console.log('2. Testing /api/auth/register ...');
    const regRes = await req('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'STQA Automation Tester',
        email: testEmail,
        password: 'password123',
      }),
    });
    assert.strictEqual(regRes.status, 201);
    assert.strictEqual(regRes.data.success, true);
    assert.ok(regRes.data.token, 'Token must be returned on registration');
    assert.strictEqual(regRes.data.user.email, testEmail.toLowerCase());
    token = regRes.data.token;
    testUserId = regRes.data.user.id;
    console.log(`   ✅ User registered successfully with id: ${testUserId}\n`);

    // 3. Duplicate Registration Detection
    console.log('3. Testing duplicate email registration rejection ...');
    const dupRes = await req('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Duplicate Tester',
        email: testEmail,
        password: 'password123',
      }),
    });
    assert.strictEqual(dupRes.status, 409);
    assert.strictEqual(dupRes.data.success, false);
    console.log('   ✅ Duplicate registration properly rejected (409 Conflict).\n');

    // 4. Invalid Credentials Login
    console.log('4. Testing invalid login credentials ...');
    const badLogin = await req('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: testEmail,
        password: 'wrong_password_xyz',
      }),
    });
    assert.strictEqual(badLogin.status, 401);
    assert.strictEqual(badLogin.data.success, false);
    console.log('   ✅ Invalid password properly rejected (401 Unauthorized).\n');

    // 5. Valid Login
    console.log('5. Testing valid login ...');
    const loginRes = await req('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: testEmail,
        password: 'password123',
      }),
    });
    assert.strictEqual(loginRes.status, 200);
    assert.strictEqual(loginRes.data.success, true);
    assert.ok(loginRes.data.token);
    token = loginRes.data.token;
    console.log('   ✅ Login successful, JWT received.\n');

    // 6. Protected /api/auth/me
    console.log('6. Testing protected /api/auth/me ...');
    const meRes = await req('/auth/me', { token });
    assert.strictEqual(meRes.status, 200);
    assert.strictEqual(meRes.data.user.id, testUserId);
    console.log('   ✅ Protected user session verified.\n');

    // 7. Team Management - Add Member
    console.log('7. Testing /api/team (Create Member) ...');
    const memberEmail = `member_${Date.now()}@example.com`;
    const memberRes = await req('/team', {
      method: 'POST',
      token,
      body: JSON.stringify({
        name: 'Elena Rostova',
        email: memberEmail,
        role: 'Full-Stack Developer',
        department: 'Engineering',
        phone: '+1 555 444 3333',
        color: '#7c3aed',
        joinedDate: '2026-01-15',
      }),
    });
    assert.strictEqual(memberRes.status, 201);
    assert.strictEqual(memberRes.data.success, true);
    testMemberId = memberRes.data.data.id;
    console.log(`   ✅ Team member created with id: ${testMemberId}\n`);

    // 8. Projects Management - Create Project
    console.log('8. Testing /api/projects (Create Project) ...');
    const projRes = await req('/projects', {
      method: 'POST',
      token,
      body: JSON.stringify({
        name: 'AI-Powered Search Engine',
        description: 'Next-generation semantic search and recommendation platform.',
        startDate: '2026-02-01',
        dueDate: '2026-06-30',
        priority: 'High',
        status: 'In Progress',
        memberIds: [testMemberId],
      }),
    });
    assert.strictEqual(projRes.status, 201);
    assert.strictEqual(projRes.data.success, true);
    assert.ok(projRes.data.data.memberIds.includes(testMemberId));
    testProjectId = projRes.data.data.id;
    console.log(`   ✅ Project created with id: ${testProjectId}\n`);

    // 9. Tasks Management - Create Task
    console.log('9. Testing /api/tasks (Create Task) ...');
    const taskRes = await req('/tasks', {
      method: 'POST',
      token,
      body: JSON.stringify({
        title: 'Build Vector Index Pipeline',
        description: 'Implement HNSW vector embeddings indexing in PostgreSQL.',
        projectId: testProjectId,
        assigneeId: testMemberId,
        startDate: '2026-02-05',
        dueDate: '2026-03-01',
        priority: 'High',
        status: 'To Do',
      }),
    });
    assert.strictEqual(taskRes.status, 201);
    assert.strictEqual(taskRes.data.success, true);
    assert.strictEqual(taskRes.data.data.projectId, testProjectId);
    assert.strictEqual(taskRes.data.data.assigneeId, testMemberId);
    testTaskId = taskRes.data.data.id;
    console.log(`   ✅ Task created with id: ${testTaskId}\n`);

    // 10. Task Status Update (Kanban Drag & Drop flow)
    console.log('10. Testing /api/tasks/:id (Update Status to In Progress) ...');
    const updateTaskRes = await req(`/tasks/${testTaskId}`, {
      method: 'PUT',
      token,
      body: JSON.stringify({
        status: 'In Progress',
      }),
    });
    assert.strictEqual(updateTaskRes.status, 200);
    assert.strictEqual(updateTaskRes.data.data.status, 'In Progress');
    console.log('   ✅ Task status updated to In Progress.\n');

    // 11. Dashboard Live Stats
    console.log('11. Testing /api/dashboard/stats ...');
    const dashRes = await req('/dashboard/stats', { token });
    assert.strictEqual(dashRes.status, 200);
    assert.strictEqual(dashRes.data.success, true);
    assert.ok(dashRes.data.data.totalProjects > 0);
    assert.ok(dashRes.data.data.totalTasks > 0);
    assert.ok(Array.isArray(dashRes.data.data.progressData));
    assert.ok(Array.isArray(dashRes.data.data.recentProjects));
    console.log(`   ✅ Dashboard stats: ${dashRes.data.data.totalProjects} projects, ${dashRes.data.data.totalTasks} tasks.\n`);

    // 12. Reports API
    console.log('12. Testing /api/reports ...');
    const repRes = await req('/reports', { token });
    assert.strictEqual(repRes.status, 200);
    assert.strictEqual(repRes.data.success, true);
    assert.ok(repRes.data.data.summary);
    assert.ok(Array.isArray(repRes.data.data.projectCompletion));
    assert.ok(Array.isArray(repRes.data.data.taskStatusData));
    assert.ok(Array.isArray(repRes.data.data.teamWorkload));
    console.log('   ✅ Reports metrics successfully computed from database.\n');

    // 13. Activities Feed
    console.log('13. Testing /api/activities ...');
    const actRes = await req('/activities', { token });
    assert.strictEqual(actRes.status, 200);
    assert.strictEqual(actRes.data.success, true);
    assert.ok(actRes.data.data.length > 0);
    console.log(`   ✅ Retrieved ${actRes.data.data.length} activity logs.\n`);

    // 14. Cleanup Test Artifacts
    console.log('14. Testing Deletion & Cascades ...');
    const delTask = await req(`/tasks/${testTaskId}`, { method: 'DELETE', token });
    assert.strictEqual(delTask.status, 200);
    const delProj = await req(`/projects/${testProjectId}`, { method: 'DELETE', token });
    assert.strictEqual(delProj.status, 200);
    const delMember = await req(`/team/${testMemberId}`, { method: 'DELETE', token });
    assert.strictEqual(delMember.status, 200);
    console.log('   ✅ Cleaned up test records via cascading deletes.\n');

    console.log('====================================================');
    console.log('🎉 ALL 14 TEST SUITES PASSED FLAWLESSLY!');
    console.log('====================================================\n');
  } catch (err) {
    console.error('❌ Test failed:', err);
    process.exit(1);
  }
}

runTests();
