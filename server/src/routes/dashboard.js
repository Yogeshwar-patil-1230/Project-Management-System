const express = require('express');
const { query } = require('../config/db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

/**
 * GET /api/dashboard/stats
 * Aggregates all live statistics from PostgreSQL tables
 */
router.get('/stats', authenticateToken, async (req, res, next) => {
  try {
    // 1. Project counts
    const projectStatsRes = await query(`
      SELECT 
        COUNT(*)::int AS total_projects,
        COUNT(*) FILTER (WHERE status = 'In Progress')::int AS active_projects,
        COUNT(*) FILTER (WHERE status = 'Completed')::int AS completed_projects
      FROM projects
    `);
    const projectStats = projectStatsRes.rows[0];

    // 2. Task counts
    const taskStatsRes = await query(`
      SELECT 
        COUNT(*)::int AS total_tasks,
        COUNT(*) FILTER (WHERE status != 'Done')::int AS pending_tasks,
        COUNT(*) FILTER (WHERE due_date < CURRENT_DATE AND status != 'Done')::int AS overdue_tasks,
        COUNT(*) FILTER (WHERE status = 'Done')::int AS completed_tasks
      FROM tasks
    `);
    const taskStats = taskStatsRes.rows[0];

    // 3. Recent 5 projects
    const recentProjectsRes = await query(`
      SELECT p.*,
             COALESCE(array_remove(array_agg(pm.member_id), NULL), '{}') AS member_ids
      FROM projects p
      LEFT JOIN project_members pm ON p.id = pm.project_id
      GROUP BY p.id
      ORDER BY p.created_at DESC
      LIMIT 5
    `);
    const recentProjects = recentProjectsRes.rows.map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description || '',
      startDate: p.start_date instanceof Date ? p.start_date.toISOString().split('T')[0] : String(p.start_date),
      dueDate: p.due_date instanceof Date ? p.due_date.toISOString().split('T')[0] : String(p.due_date),
      priority: p.priority,
      status: p.status,
      memberIds: p.member_ids || [],
      createdAt: p.created_at ? new Date(p.created_at).toISOString() : new Date().toISOString(),
    }));

    // 4. Progress data for active projects (calculated from tasks: Done / Total tasks * 100)
    const progressRes = await query(`
      SELECT p.id, p.name,
             COUNT(t.id)::int AS total_tasks,
             COUNT(t.id) FILTER (WHERE t.status = 'Done')::int AS done_tasks
      FROM projects p
      LEFT JOIN tasks t ON p.id = t.project_id
      WHERE p.status != 'Completed'
      GROUP BY p.id
      ORDER BY p.created_at DESC
      LIMIT 6
    `);
    const progressData = progressRes.rows.map((r) => {
      const progress = r.total_tasks > 0 ? Math.round((r.done_tasks / r.total_tasks) * 100) : 0;
      return {
        id: r.id,
        name: r.name.length > 12 ? r.name.slice(0, 11) + '…' : r.name,
        fullName: r.name,
        progress,
        totalTasks: r.total_tasks,
        doneTasks: r.done_tasks,
      };
    });

    // 5. Recent Activity Logs (latest 10)
    const activitiesRes = await query(`
      SELECT id, actor, message, type, created_at AS timestamp
      FROM activity_logs
      ORDER BY created_at DESC
      LIMIT 10
    `);

    res.json({
      success: true,
      data: {
        totalProjects: projectStats.total_projects,
        activeProjects: projectStats.active_projects,
        completedProjects: projectStats.completed_projects,
        totalTasks: taskStats.total_tasks,
        pendingTasks: taskStats.pending_tasks,
        overdueTasks: taskStats.overdue_tasks,
        completedTasks: taskStats.completed_tasks,
        recentProjects,
        progressData,
        recentActivity: activitiesRes.rows.map((a) => ({
          id: a.id,
          actor: a.actor,
          message: a.message,
          type: a.type,
          timestamp: a.timestamp ? new Date(a.timestamp).toISOString() : new Date().toISOString(),
        })),
      },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
