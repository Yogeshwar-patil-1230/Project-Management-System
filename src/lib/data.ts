import type { Activity, Member, Project, Task, User } from './types';
import { addDaysISO, hoursAgoISO } from './utils';

export const seedUsers: User[] = [
  {
    id: 'u-demo',
    name: 'Yogeshwar Patil',
    email: 'admin@projecthub.com',
    password: 'demo1234',
    role: 'Lead Project Manager & STQA Engineer',
    phone: '+91 98765 43210',
  },
];

export const seedMembers: Member[] = [
  { id: 'm1', name: 'Sarah Chen', email: 'sarah.chen@projecthub.com', role: 'Project Manager', department: 'Management', phone: '+1 (555) 101-2001', color: '#2563eb', joinedDate: addDaysISO(-420) },
  { id: 'm2', name: 'Ahmed Malik', email: 'ahmed.malik@projecthub.com', role: 'Backend Developer', department: 'Engineering', phone: '+1 (555) 101-2002', color: '#7c3aed', joinedDate: addDaysISO(-380) },
  { id: 'm3', name: 'Priya Sharma', email: 'priya.sharma@projecthub.com', role: 'Frontend Developer', department: 'Engineering', phone: '+1 (555) 101-2003', color: '#db2777', joinedDate: addDaysISO(-300) },
  { id: 'm4', name: "James O'Connor", email: 'james.oconnor@projecthub.com', role: 'QA Engineer', department: 'Quality Assurance', phone: '+1 (555) 101-2004', color: '#059669', joinedDate: addDaysISO(-260) },
  { id: 'm5', name: 'Fatima Al-Zahra', email: 'fatima.az@projecthub.com', role: 'UI/UX Designer', department: 'Design', phone: '+1 (555) 101-2005', color: '#ea580c', joinedDate: addDaysISO(-200) },
  { id: 'm6', name: 'Diego Ramirez', email: 'diego.ramirez@projecthub.com', role: 'DevOps Engineer', department: 'Engineering', phone: '+1 (555) 101-2006', color: '#0891b2', joinedDate: addDaysISO(-150) },
];

export const seedProjects: Project[] = [
  {
    id: 'p1', name: 'E-Commerce Platform Redesign',
    description: 'Complete redesign of the customer-facing e-commerce platform including new checkout flow, product catalog overhaul, and mobile-first responsive UI.',
    startDate: addDaysISO(-45), dueDate: addDaysISO(20), priority: 'High', status: 'In Progress',
    memberIds: ['m1', 'm3', 'm5', 'm2'], createdAt: hoursAgoISO(45 * 24),
  },
  {
    id: 'p2', name: 'Mobile Banking App',
    description: 'Native mobile banking application with biometric login, real-time transactions, budgeting tools, and push notifications.',
    startDate: addDaysISO(-30), dueDate: addDaysISO(45), priority: 'High', status: 'In Progress',
    memberIds: ['m1', 'm2', 'm4', 'm6'], createdAt: hoursAgoISO(30 * 24),
  },
  {
    id: 'p3', name: 'Inventory Management System',
    description: 'Warehouse inventory tracking system with barcode scanning, stock-level alerts, and supplier integration. Successfully delivered to the client.',
    startDate: addDaysISO(-120), dueDate: addDaysISO(-20), priority: 'Medium', status: 'Completed',
    memberIds: ['m2', 'm3', 'm4'], createdAt: hoursAgoISO(120 * 24),
  },
  {
    id: 'p4', name: 'Customer Support Portal',
    description: 'Self-service support portal with ticketing system, knowledge base, live chat widget, and SLA tracking dashboard.',
    startDate: addDaysISO(-20), dueDate: addDaysISO(30), priority: 'Medium', status: 'In Progress',
    memberIds: ['m3', 'm5', 'm4'], createdAt: hoursAgoISO(20 * 24),
  },
  {
    id: 'p5', name: 'Analytics Dashboard',
    description: 'Business intelligence dashboard aggregating sales, marketing, and product usage metrics with exportable reports.',
    startDate: addDaysISO(10), dueDate: addDaysISO(70), priority: 'Low', status: 'Not Started',
    memberIds: ['m1', 'm6'], createdAt: hoursAgoISO(10 * 24),
  },
  {
    id: 'p6', name: 'API Gateway Migration',
    description: 'Migrate legacy REST services to the new API gateway with rate limiting, OAuth2 authentication, and improved observability. Currently paused pending security review.',
    startDate: addDaysISO(-60), dueDate: addDaysISO(5), priority: 'High', status: 'On Hold',
    memberIds: ['m2', 'm6'], createdAt: hoursAgoISO(60 * 24),
  },
  {
    id: 'p7', name: 'HR Payroll System',
    description: 'Payroll automation system with tax calculation, direct deposit, leave management, and compliance reporting. Delivered and in production.',
    startDate: addDaysISO(-200), dueDate: addDaysISO(-60), priority: 'Medium', status: 'Completed',
    memberIds: ['m1', 'm2', 'm3'], createdAt: hoursAgoISO(200 * 24),
  },
  {
    id: 'p8', name: 'Marketing Website Refresh',
    description: 'Refresh of the corporate marketing site with new brand guidelines, CMS integration, SEO improvements, and landing page templates.',
    startDate: addDaysISO(-15), dueDate: addDaysISO(12), priority: 'Low', status: 'In Progress',
    memberIds: ['m5', 'm3'], createdAt: hoursAgoISO(15 * 24),
  },
];

const t = (
  id: string, title: string, description: string, projectId: string,
  assigneeId: string | null, start: number, due: number,
  priority: Task['priority'], status: Task['status'],
): Task => ({
  id, title, description, projectId, assigneeId,
  startDate: addDaysISO(start), dueDate: addDaysISO(due),
  priority, status, createdAt: hoursAgoISO(Math.abs(start) * 24 + 12),
});

export const seedTasks: Task[] = [
  // E-Commerce Platform Redesign
  t('t1', 'Design new checkout flow', 'Create high-fidelity mockups for the 3-step checkout with guest checkout support.', 'p1', 'm5', -40, -3, 'High', 'In Review'),
  t('t2', 'Implement product catalog API', 'Build paginated product search API with filters for category, price, and rating.', 'p1', 'm2', -35, 5, 'High', 'In Progress'),
  t('t3', 'Responsive UI components', 'Convert legacy components to the new mobile-first design system.', 'p1', 'm3', -30, 10, 'Medium', 'In Progress'),
  t('t4', 'Payment gateway integration', 'Integrate Stripe and PayPal with webhook-based order confirmation.', 'p1', 'm2', -10, 15, 'High', 'To Do'),
  t('t5', 'QA test plan for checkout', 'Write and execute end-to-end test scenarios for the checkout funnel.', 'p1', 'm4', -5, 18, 'Medium', 'To Do'),
  // Mobile Banking App
  t('t6', 'Biometric authentication module', 'Implement FaceID / fingerprint login with secure key storage.', 'p2', 'm2', -25, -2, 'High', 'In Progress'),
  t('t7', 'Transaction history screen', 'Build scrollable transaction list with search and monthly grouping.', 'p2', 'm3', -20, 8, 'Medium', 'In Progress'),
  t('t8', 'Push notification service', 'Set up FCM/APNs push notifications for transactions and alerts.', 'p2', 'm6', -15, 12, 'Medium', 'To Do'),
  t('t9', 'Security penetration testing', 'Run penetration tests on authentication and data storage layers.', 'p2', 'm4', -8, 25, 'High', 'To Do'),
  t('t10', 'Budgeting tools UI', 'Design and implement monthly budget tracker with charts.', 'p2', 'm5', -5, 30, 'Low', 'To Do'),
  // Inventory Management System (completed)
  t('t11', 'Barcode scanning module', 'Integrate handheld scanner SDK with stock update workflow.', 'p3', 'm2', -110, -80, 'High', 'Done'),
  t('t12', 'Stock alert notifications', 'Email and in-app alerts when stock falls below reorder level.', 'p3', 'm3', -100, -60, 'Medium', 'Done'),
  t('t13', 'Supplier API integration', 'Sync purchase orders with the top 3 supplier systems.', 'p3', 'm2', -90, -40, 'Medium', 'Done'),
  t('t14', 'Final UAT sign-off', 'User acceptance testing with warehouse staff and sign-off.', 'p3', 'm4', -40, -22, 'High', 'Done'),
  // Customer Support Portal
  t('t15', 'Ticketing system backend', 'Model ticket lifecycle with priorities, SLA timers, and assignments.', 'p4', 'm2', -18, -1, 'High', 'In Progress'),
  t('t16', 'Knowledge base CMS', 'Article editor with categories, versioning, and full-text search.', 'p4', 'm3', -12, 14, 'Medium', 'In Progress'),
  t('t17', 'Live chat widget', 'Embeddable chat widget with agent dashboard and canned responses.', 'p4', 'm5', -6, 22, 'Medium', 'To Do'),
  t('t18', 'SLA dashboard', 'Real-time SLA compliance dashboard for support managers.', 'p4', 'm4', 0, 28, 'Low', 'To Do'),
  // Analytics Dashboard (not started)
  t('t19', 'Define KPI requirements', 'Workshop with stakeholders to finalize the KPI catalog.', 'p5', 'm1', 10, 20, 'Medium', 'To Do'),
  t('t20', 'Data pipeline design', 'Design ETL pipeline from production databases to the warehouse.', 'p5', 'm6', 15, 35, 'High', 'To Do'),
  // API Gateway Migration (on hold)
  t('t21', 'OAuth2 provider setup', 'Configure OAuth2 authorization server with client credentials flow.', 'p6', 'm6', -50, -6, 'High', 'In Progress'),
  t('t22', 'Rate limiting policies', 'Define and test per-client rate limits with burst allowances.', 'p6', 'm2', -40, 2, 'Medium', 'To Do'),
  // HR Payroll System (completed)
  t('t23', 'Tax calculation engine', 'Implement federal and state tax tables with yearly updates.', 'p7', 'm2', -190, -140, 'High', 'Done'),
  t('t24', 'Leave management module', 'PTO accrual, requests, and approval workflow.', 'p7', 'm3', -180, -120, 'Medium', 'Done'),
  t('t25', 'Compliance reports', 'Generate W-2 / 1099 exports for accounting.', 'p7', 'm1', -150, -70, 'Medium', 'Done'),
  // Marketing Website Refresh
  t('t26', 'Homepage redesign', 'New hero section, testimonials, and CTA blocks per brand guide.', 'p8', 'm5', -14, -4, 'Medium', 'In Review'),
  t('t27', 'CMS integration', 'Connect the site to Headless CMS with preview mode.', 'p8', 'm3', -10, 6, 'Medium', 'In Progress'),
  t('t28', 'SEO audit & fixes', 'Meta tags, sitemap, structured data, and Core Web Vitals fixes.', 'p8', null, -3, 11, 'Low', 'To Do'),
];

export const seedActivities: Activity[] = [
  { id: 'a1', message: 'completed task “Compliance reports” in HR Payroll System', actor: 'Sarah Chen', timestamp: hoursAgoISO(2), type: 'task' },
  { id: 'a2', message: 'moved “Design new checkout flow” to In Review', actor: 'Fatima Al-Zahra', timestamp: hoursAgoISO(5), type: 'task' },
  { id: 'a3', message: 'added a comment on “Biometric authentication module”', actor: 'Ahmed Malik', timestamp: hoursAgoISO(8), type: 'task' },
  { id: 'a4', message: 'created project “Marketing Website Refresh”', actor: 'Alex Morgan', timestamp: hoursAgoISO(26), type: 'project' },
  { id: 'a5', message: 'changed status of “API Gateway Migration” to On Hold', actor: 'Sarah Chen', timestamp: hoursAgoISO(30), type: 'project' },
  { id: 'a6', message: 'joined the team as DevOps Engineer', actor: 'Diego Ramirez', timestamp: hoursAgoISO(50), type: 'member' },
  { id: 'a7', message: 'completed task “Final UAT sign-off” in Inventory Management System', actor: "James O'Connor", timestamp: hoursAgoISO(72), type: 'task' },
  { id: 'a8', message: 'marked project “Inventory Management System” as Completed', actor: 'Alex Morgan', timestamp: hoursAgoISO(96), type: 'project' },
];
