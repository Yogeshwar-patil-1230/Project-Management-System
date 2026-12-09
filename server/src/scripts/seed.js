const bcrypt = require('bcryptjs');
const { pool, initializeDatabase } = require('../config/db');

function addDays(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

async function seedDatabase() {
  const client = await pool.connect();
  try {
    console.log('[Seed] Starting database migration & seeding...');
    await initializeDatabase();

    await client.query('BEGIN');

    // 1. Seed Users
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash('demo1234', salt);

    await client.query(
      `INSERT INTO users (id, name, email, password_hash, role, phone)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (email) DO UPDATE
       SET password_hash = EXCLUDED.password_hash, name = EXCLUDED.name`,
      ['u-demo', 'Yogeshwar Patil', 'admin@projecthub.com', passwordHash, 'Lead Project Manager & STQA Engineer', '+91 98765 43210']
    );
    console.log('[Seed] Seeded default admin user: admin@projecthub.com / demo1234');

    // 2. Seed Team Members
    const members = [
      { id: 'm1', name: 'Sarah Chen', email: 'sarah.chen@projecthub.com', role: 'Project Manager', department: 'Management', phone: '+1 (555) 101-2001', color: '#2563eb', joinedDate: addDays(-420) },
      { id: 'm2', name: 'Ahmed Malik', email: 'ahmed.malik@projecthub.com', role: 'Backend Developer', department: 'Engineering', phone: '+1 (555) 101-2002', color: '#7c3aed', joinedDate: addDays(-380) },
      { id: 'm3', name: 'Priya Sharma', email: 'priya.sharma@projecthub.com', role: 'Frontend Developer', department: 'Engineering', phone: '+1 (555) 101-2003', color: '#db2777', joinedDate: addDays(-300) },
      { id: 'm4', name: "James O'Connor", email: 'james.oconnor@projecthub.com', role: 'QA Engineer', department: 'Quality Assurance', phone: '+1 (555) 101-2004', color: '#059669', joinedDate: addDays(-260) },
      { id: 'm5', name: 'Fatima Al-Zahra', email: 'fatima.az@projecthub.com', role: 'UI/UX Designer', department: 'Design', phone: '+1 (555) 101-2005', color: '#ea580c', joinedDate: addDays(-200) },
      { id: 'm6', name: 'Diego Ramirez', email: 'diego.ramirez@projecthub.com', role: 'DevOps Engineer', department: 'Engineering', phone: '+1 (555) 101-2006', color: '#0891b2', joinedDate: addDays(-150) },
    ];

    for (const m of members) {
      await client.query(
        `INSERT INTO team_members (id, name, email, role, department, phone, color, joined_date)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (id) DO UPDATE
         SET name = EXCLUDED.name, email = EXCLUDED.email, role = EXCLUDED.role, department = EXCLUDED.department, phone = EXCLUDED.phone`,
        [m.id, m.name, m.email, m.role, m.department, m.phone, m.color, m.joinedDate]
      );
    }
    console.log(`[Seed] Seeded ${members.length} team members.`);

    // 3. Seed Projects
    const projects = [
      {
        id: 'p1', name: 'E-Commerce Platform Redesign',
        description: 'Complete redesign of the customer-facing e-commerce platform including new checkout flow, product catalog overhaul, and mobile-first responsive UI.',
        startDate: addDays(-45), dueDate: addDays(20), priority: 'High', status: 'In Progress',
        memberIds: ['m1', 'm3', 'm5', 'm2'],
      },
      {
        id: 'p2', name: 'Mobile Banking App',
        description: 'Native mobile banking application with biometric login, real-time transactions, budgeting tools, and push notifications.',
        startDate: addDays(-30), dueDate: addDays(45), priority: 'High', status: 'In Progress',
        memberIds: ['m1', 'm2', 'm4', 'm6'],
      },
      {
        id: 'p3', name: 'Inventory Management System',
        description: 'Warehouse inventory tracking system with barcode scanning, stock-level alerts, and supplier integration. Successfully delivered to the client.',
        startDate: addDays(-120), dueDate: addDays(-20), priority: 'Medium', status: 'Completed',
        memberIds: ['m2', 'm3', 'm4'],
      },
      {
        id: 'p4', name: 'Customer Support Portal',
        description: 'Self-service support portal with ticketing system, knowledge base, live chat widget, and SLA tracking dashboard.',
        startDate: addDays(-20), dueDate: addDays(30), priority: 'Medium', status: 'In Progress',
        memberIds: ['m3', 'm5', 'm4'],
      },
      {
        id: 'p5', name: 'Analytics Dashboard',
        description: 'Business intelligence dashboard aggregating sales, marketing, and product usage metrics with exportable reports.',
        startDate: addDays(10), dueDate: addDays(70), priority: 'Low', status: 'Not Started',
        memberIds: ['m1', 'm6'],
      },
      {
        id: 'p6', name: 'API Gateway Migration',
        description: 'Migrate legacy REST services to the new API gateway with rate limiting, OAuth2 authentication, and improved observability. Currently paused pending security review.',
        startDate: addDays(-60), dueDate: addDays(5), priority: 'High', status: 'On Hold',
        memberIds: ['m2', 'm6'],
      },
      {
        id: 'p7', name: 'HR Payroll System',
        description: 'Payroll automation system with tax calculation, direct deposit, leave management, and compliance reporting. Delivered and in production.',
        startDate: addDays(-200), dueDate: addDays(-60), priority: 'Medium', status: 'Completed',
        memberIds: ['m1', 'm2', 'm3'],
      },
      {
        id: 'p8', name: 'Marketing Website Refresh',
        description: 'Refresh of the corporate marketing site with new brand guidelines, CMS integration, SEO improvements, and landing page templates.',
        startDate: addDays(-15), dueDate: addDays(12), priority: 'Low', status: 'In Progress',
        memberIds: ['m5', 'm3'],
      },
    ];

    for (const p of projects) {
      await client.query(
        `INSERT INTO projects (id, name, description, start_date, due_date, priority, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (id) DO UPDATE
         SET name = EXCLUDED.name, description = EXCLUDED.description, start_date = EXCLUDED.start_date, due_date = EXCLUDED.due_date, priority = EXCLUDED.priority, status = EXCLUDED.status`,
        [p.id, p.name, p.description, p.startDate, p.dueDate, p.priority, p.status]
      );

      // Project members
      await client.query('DELETE FROM project_members WHERE project_id = $1', [p.id]);
      for (const mId of p.memberIds) {
        await client.query(
          'INSERT INTO project_members (project_id, member_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [p.id, mId]
        );
      }
    }
    console.log(`[Seed] Seeded ${projects.length} projects with member associations.`);

    // 4. Seed Tasks
    const tasks = [
      { id: 't1', title: 'Design new checkout flow', description: 'Create high-fidelity mockups for the 3-step checkout with guest checkout support.', projectId: 'p1', assigneeId: 'm5', start: -40, due: -3, priority: 'High', status: 'In Review' },
      { id: 't2', title: 'Implement product catalog API', description: 'Build paginated product search API with filters for category, price, and rating.', projectId: 'p1', assigneeId: 'm2', start: -35, due: 5, priority: 'High', status: 'In Progress' },
      { id: 't3', title: 'Responsive UI components', description: 'Convert legacy components to the new mobile-first design system.', projectId: 'p1', assigneeId: 'm3', start: -30, due: 10, priority: 'Medium', status: 'In Progress' },
      { id: 't4', title: 'Payment gateway integration', description: 'Integrate Stripe and PayPal with webhook-based order confirmation.', projectId: 'p1', assigneeId: 'm2', start: -10, due: 15, priority: 'High', status: 'To Do' },
      { id: 't5', title: 'QA test plan for checkout', description: 'Write and execute end-to-end test scenarios for the checkout funnel.', projectId: 'p1', assigneeId: 'm4', start: -5, due: 18, priority: 'Medium', status: 'To Do' },
      { id: 't6', title: 'Biometric authentication module', description: 'Implement FaceID / fingerprint login with secure key storage.', projectId: 'p2', assigneeId: 'm2', start: -25, due: -2, priority: 'High', status: 'In Progress' },
      { id: 't7', title: 'Transaction history screen', description: 'Build scrollable transaction list with search and monthly grouping.', projectId: 'p2', assigneeId: 'm3', start: -20, due: 8, priority: 'Medium', status: 'In Progress' },
      { id: 't8', title: 'Push notification service', description: 'Set up FCM/APNs push notifications for transactions and alerts.', projectId: 'p2', assigneeId: 'm6', start: -15, due: 12, priority: 'Medium', status: 'To Do' },
      { id: 't9', title: 'Security penetration testing', description: 'Run penetration tests on authentication and data storage layers.', projectId: 'p2', assigneeId: 'm4', start: -8, due: 25, priority: 'High', status: 'To Do' },
      { id: 't10', title: 'Budgeting tools UI', description: 'Design and implement monthly budget tracker with charts.', projectId: 'p2', assigneeId: 'm5', start: -5, due: 30, priority: 'Low', status: 'To Do' },
      { id: 't11', title: 'Barcode scanning module', description: 'Integrate handheld scanner SDK with stock update workflow.', projectId: 'p3', assigneeId: 'm2', start: -110, due: -80, priority: 'High', status: 'Done' },
      { id: 't12', title: 'Stock alert notifications', description: 'Email and in-app alerts when stock falls below reorder level.', projectId: 'p3', assigneeId: 'm3', start: -100, due: -60, priority: 'Medium', status: 'Done' },
    ];

    for (const t of tasks) {
      await client.query(
        `INSERT INTO tasks (id, title, description, project_id, assignee_id, start_date, due_date, priority, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (id) DO UPDATE
         SET title = EXCLUDED.title, description = EXCLUDED.description, project_id = EXCLUDED.project_id, assignee_id = EXCLUDED.assignee_id, start_date = EXCLUDED.start_date, due_date = EXCLUDED.due_date, priority = EXCLUDED.priority, status = EXCLUDED.status`,
        [t.id, t.title, t.description, t.projectId, t.assigneeId, addDays(t.start), addDays(t.due), t.priority, t.status]
      );
    }
    console.log(`[Seed] Seeded ${tasks.length} tasks.`);

    // 5. Seed Activity Logs
    const activities = [
      { id: 'act-1', actor: 'Sarah Chen', message: 'updated project “E-Commerce Platform Redesign”', type: 'project' },
      { id: 'act-2', actor: 'Ahmed Malik', message: 'moved “Implement product catalog API” to In Progress', type: 'task' },
      { id: 'act-3', actor: 'Priya Sharma', message: 'created task “Responsive UI components”', type: 'task' },
      { id: 'act-4', actor: 'Alex Morgan', message: 'added Diego Ramirez to the team', type: 'member' },
      { id: 'act-5', actor: 'Alex Morgan', message: 'signed in to ProjectHub', type: 'auth' },
    ];

    for (const a of activities) {
      await client.query(
        `INSERT INTO activity_logs (id, actor, message, type, created_at)
         VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP - interval '1 hour')
         ON CONFLICT (id) DO NOTHING`,
        [a.id, a.actor, a.message, a.type]
      );
    }
    console.log(`[Seed] Seeded ${activities.length} activity logs.`);

    await client.query('COMMIT');
    console.log('[Seed] Seeding completed successfully!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[Seed] Seeding failed:', err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

if (require.main === module) {
  seedDatabase();
}

module.exports = { seedDatabase };
