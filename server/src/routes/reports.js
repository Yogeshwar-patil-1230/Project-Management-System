const express = require('express');
const { query } = require('../config/db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

/**
 * GET /api/reports
 * Comprehensive reporting metrics
 */
router.get('/', authenticateToken, async (req, res, next) => {
  try {
    // 1. Overall Projects and Tasks Summary
    const summaryRes = await query(`
      SELECT
        (SELECT COUNT(*)::int FROM projects) AS total_projects,
        (SELECT COUNT(*)::int FROM projects WHERE status = 'Completed') AS completed_projects,
        (SELECT COUNT(*)::int FROM tasks) AS total_tasks,
        (SELECT COUNT(*)::int FROM tasks WHERE status = 'Done') AS done_tasks,
        (SELECT COUNT(*)::int FROM tasks WHERE due_date < CURRENT_DATE AND status != 'Done') AS overdue_tasks
    `);
    const s = summaryRes.rows[0];
    const projectRate = s.total_projects ? Math.round((s.completed_projects / s.total_projects) * 100) : 0;
    const taskRate = s.total_tasks ? Math.round((s.done_tasks / s.total_tasks) * 100) : 0;

    // 2. Project Completion Progress
    const projectProgressRes = await query(`
      SELECT p.id, p.name, p.status, p.priority,
             COUNT(t.id)::int AS total_tasks,
             COUNT(t.id) FILTER (WHERE t.status = 'Done')::int AS done_tasks
      FROM projects p
      LEFT JOIN tasks t ON p.id = t.project_id
      GROUP BY p.id
      ORDER BY p.created_at DESC
    `);
    const projectCompletion = projectProgressRes.rows.map((p) => {
      let completion = 0;
      if (p.status === 'Completed') {
        completion = 100;
      } else if (p.total_tasks > 0) {
        completion = Math.round((p.done_tasks / p.total_tasks) * 100);
      }
      return {
        id: p.id,
        name: p.name.length > 16 ? p.name.slice(0, 15) + '…' : p.name,
        fullName: p.name,
        status: p.status,
        priority: p.priority,
        completion,
        totalTasks: p.total_tasks,
        doneTasks: p.done_tasks,
      };
    });

    const avgProgress = projectCompletion.length
      ? Math.round(projectCompletion.reduce((acc, p) => acc + p.completion, 0) / projectCompletion.length)
      : 0;

    // 3. Task Status Distribution
    const taskStatusRes = await query(`
      SELECT status, COUNT(*)::int AS count
      FROM tasks
      GROUP BY status
    `);
    const taskStatusMap = { 'To Do': 0, 'In Progress': 0, 'In Review': 0, Done: 0 };
    taskStatusRes.rows.forEach((r) => {
      taskStatusMap[r.status] = r.count;
    });
    const taskStatusData = Object.entries(taskStatusMap).map(([name, value]) => ({ name, value }));

    // 4. Overdue Tasks with Project and Assignee Details
    const overdueTasksRes = await query(`
      SELECT t.*, p.name AS project_name, tm.name AS assignee_name, tm.color AS assignee_color
      FROM tasks t
      JOIN projects p ON t.project_id = p.id
      LEFT JOIN team_members tm ON t.assignee_id = tm.id
      WHERE t.due_date < CURRENT_DATE AND t.status != 'Done'
      ORDER BY t.due_date ASC
    `);

    // 5. Team Workload Metrics
    const teamWorkloadRes = await query(`
      SELECT tm.id, tm.name, tm.email, tm.role, tm.department, tm.color,
             COUNT(t.id)::int AS assigned_tasks,
             COUNT(t.id) FILTER (WHERE t.status = 'Done')::int AS completed_tasks,
             COUNT(t.id) FILTER (WHERE t.due_date < CURRENT_DATE AND t.status != 'Done')::int AS overdue_tasks,
             COUNT(DISTINCT pm.project_id)::int AS assigned_projects
      FROM team_members tm
      LEFT JOIN tasks t ON tm.id = t.assignee_id
      LEFT JOIN project_members pm ON tm.id = pm.member_id
      GROUP BY tm.id
      ORDER BY assigned_tasks DESC
    `);

    res.json({
      success: true,
      data: {
        summary: {
          totalProjects: s.total_projects,
          completedProjects: s.completed_projects,
          projectRate,
          totalTasks: s.total_tasks,
          doneTasks: s.done_tasks,
          taskRate,
          overdue: s.overdue_tasks,
          avgProgress,
        },
        projectCompletion,
        taskStatusData,
        overdueTasks: overdueTasksRes.rows.map((t) => ({
          id: t.id,
          title: t.title,
          description: t.description || '',
          projectId: t.project_id,
          projectName: t.project_name,
          assigneeId: t.assignee_id,
          assigneeName: t.assignee_name || 'Unassigned',
          assigneeColor: t.assignee_color || '#94a3b8',
          dueDate: t.due_date instanceof Date ? t.due_date.toISOString().split('T')[0] : String(t.due_date),
          priority: t.priority,
          status: t.status,
        })),
        teamWorkload: teamWorkloadRes.rows,
      },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
