const assert = require('assert');
const { query, pool } = require('../src/config/db');

async function testDatabase() {
  console.log('🗄️ Starting PostgreSQL Deep Database Integrity & Constraints Test...\n');

  try {
    // 1. Verify schema tables exist
    console.log('1. Checking all required tables exist in projecthub_db ...');
    const tablesRes = await query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name;
    `);
    const tables = tablesRes.rows.map(r => r.table_name);
    const requiredTables = ['activity_logs', 'project_members', 'projects', 'tasks', 'team_members', 'users'];
    for (const t of requiredTables) {
      assert.ok(tables.includes(t), `Table ${t} must exist`);
    }
    console.log(`   ✅ Tables verified: ${tables.join(', ')}\n`);

    // 2. Test Unique Constraint on users.email
    console.log('2. Testing UNIQUE constraint on users(email) ...');
    let duplicateRejected = false;
    try {
      await query(
        `INSERT INTO users (id, name, email, password_hash, role) 
         VALUES ('test-u-dup', 'Duplicate User', 'admin@projecthub.com', 'hash', 'Team Member')`
      );
    } catch (err) {
      if (err.code === '23505') duplicateRejected = true;
    }
    assert.ok(duplicateRejected, 'Duplicate email in users table must throw unique violation (23505)');
    console.log('   ✅ Unique constraint enforced on users(email).\n');

    // 3. Test Foreign Key Cascades on Projects -> Tasks
    console.log('3. Testing Foreign Key ON DELETE CASCADE: Projects -> Tasks & Project_Members ...');
    const testPId = `test-p-${Date.now()}`;
    const testMId = `test-m-${Date.now()}`;
    const testTId = `test-t-${Date.now()}`;

    // Insert dummy member
    await query(`
      INSERT INTO team_members (id, name, email, role, department, joined_date)
      VALUES ($1, 'Cascade Member', $2, 'Tester', 'QA', CURRENT_DATE)
    `, [testMId, `cascade_${Date.now()}@example.com`]);

    // Insert dummy project
    await query(`
      INSERT INTO projects (id, name, start_date, due_date, priority, status)
      VALUES ($1, 'Cascade Project', CURRENT_DATE, CURRENT_DATE + interval '30 days', 'Medium', 'Not Started')
    `, [testPId]);

    // Insert join row
    await query(`
      INSERT INTO project_members (project_id, member_id) VALUES ($1, $2)
    `, [testPId, testMId]);

    // Insert task
    await query(`
      INSERT INTO tasks (id, title, project_id, assignee_id, start_date, due_date, priority, status)
      VALUES ($1, 'Cascade Task', $2, $3, CURRENT_DATE, CURRENT_DATE + interval '10 days', 'Low', 'To Do')
    `, [testTId, testPId, testMId]);

    // Verify task exists
    const tCheck1 = await query('SELECT id FROM tasks WHERE id = $1', [testTId]);
    assert.strictEqual(tCheck1.rows.length, 1);

    // Delete project
    await query('DELETE FROM projects WHERE id = $1', [testPId]);

    // Verify task was automatically deleted via CASCADE
    const tCheck2 = await query('SELECT id FROM tasks WHERE id = $1', [testTId]);
    assert.strictEqual(tCheck2.rows.length, 0, 'Task should be cascade deleted when parent project is deleted');

    // Verify project_members join row was automatically deleted via CASCADE
    const pmCheck = await query('SELECT * FROM project_members WHERE project_id = $1', [testPId]);
    assert.strictEqual(pmCheck.rows.length, 0, 'Project member join row should be cascade deleted');

    console.log('   ✅ ON DELETE CASCADE confirmed: deleting project deleted associated tasks & memberships.\n');

    // 4. Test ON DELETE SET NULL on Tasks.assignee_id
    console.log('4. Testing ON DELETE SET NULL: Team_Members -> Tasks(assignee_id) ...');
    const testPId2 = `test-p2-${Date.now()}`;
    const testTId2 = `test-t2-${Date.now()}`;

    await query(`
      INSERT INTO projects (id, name, start_date, due_date, priority, status)
      VALUES ($1, 'SetNull Project', CURRENT_DATE, CURRENT_DATE + interval '30 days', 'Medium', 'Not Started')
    `, [testPId2]);

    await query(`
      INSERT INTO tasks (id, title, project_id, assignee_id, start_date, due_date, priority, status)
      VALUES ($1, 'SetNull Task', $2, $3, CURRENT_DATE, CURRENT_DATE + interval '10 days', 'Low', 'To Do')
    `, [testTId2, testPId2, testMId]);

    // Delete team member
    await query('DELETE FROM team_members WHERE id = $1', [testMId]);

    // Check task assignee_id is now NULL
    const tCheck3 = await query('SELECT assignee_id FROM tasks WHERE id = $1', [testTId2]);
    assert.strictEqual(tCheck3.rows[0].assignee_id, null, 'Assignee ID must become NULL when member is removed');
    console.log('   ✅ ON DELETE SET NULL confirmed: task remains with assignee_id = null.\n');

    // Cleanup
    await query('DELETE FROM projects WHERE id = $1', [testPId2]);

    // 5. Test Check Constraints (Priority and Status enums)
    console.log('5. Testing CHECK constraints for valid enums ...');
    let badEnumRejected = false;
    try {
      await query(`
        INSERT INTO projects (id, name, start_date, due_date, priority, status)
        VALUES ('bad-proj', 'Bad Status Proj', CURRENT_DATE, CURRENT_DATE, 'InvalidPriority', 'Not Started')
      `);
    } catch (err) {
      if (err.code === '23514') badEnumRejected = true;
    }
    assert.ok(badEnumRejected, 'Invalid priority string must violate check constraint 23514');
    console.log('   ✅ CHECK constraint enforced on projects(priority).\n');

    // 6. Test Performance Indexes
    console.log('6. Verifying database indexes ...');
    const indexRes = await query(`
      SELECT indexname 
      FROM pg_indexes 
      WHERE schemaname = 'public' 
      ORDER BY indexname;
    `);
    const indexes = indexRes.rows.map(r => r.indexname);
    const expectedIndexes = [
      'idx_users_email',
      'idx_projects_status',
      'idx_projects_priority',
      'idx_tasks_project_id',
      'idx_tasks_assignee_id',
      'idx_tasks_status',
      'idx_activity_logs_created_at'
    ];
    for (const idx of expectedIndexes) {
      assert.ok(indexes.includes(idx), `Index ${idx} must be present`);
    }
    console.log(`   ✅ Indexes verified (${indexes.length} total indexes in schema).\n`);

    console.log('====================================================');
    console.log('🎉 ALL 6 DATABASE INTEGRITY TESTS PASSED!');
    console.log('====================================================\n');
  } catch (err) {
    console.error('❌ Database test failed:', err);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

testDatabase();
