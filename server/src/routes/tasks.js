const express = require('express');
const { query } = require('../config/db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

/**
 * Format task DB row to frontend Task model
 */
function formatTask(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description || '',
    projectId: row.project_id,
    assigneeId: row.assignee_id || null,
    startDate: row.start_date instanceof Date ? row.start_date.toISOString().split('T')[0] : String(row.start_date),
    dueDate: row.due_date instanceof Date ? row.due_date.toISOString().split('T')[0] : String(row.due_date),
    priority: row.priority,
    status: row.status,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
  };
}

/**
 * Helper to log activity
 */
async function logActivity(actor, message, type = 'task') {
  try {
    const id = `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    await query(
      'INSERT INTO activity_logs (id, actor, message, type, created_at) VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)',
      [id, actor, message, type]
    );
  } catch (err) {
    console.error('Failed to log activity:', err.message);
  }
}

/**
 * GET /api/tasks
 * Supports filters: search, projectId, assigneeId, status, priority, overdueOnly, sortBy
 */
router.get('/', authenticateToken, async (req, res, next) => {
  try {
    const { search, projectId, assigneeId, status, priority, overdueOnly, sortBy } = req.query;

    let sql = `SELECT * FROM tasks`;
    const conditions = [];
    const params = [];

    if (search && search.trim()) {
      params.push(`%${search.trim().toLowerCase()}%`);
      conditions.push(`(LOWER(title) LIKE $${params.length} OR LOWER(description) LIKE $${params.length})`);
    }

    if (projectId && projectId.trim()) {
      params.push(projectId.trim());
      conditions.push(`project_id = $${params.length}`);
    }

    if (assigneeId && assigneeId.trim()) {
      params.push(assigneeId.trim());
      conditions.push(`assignee_id = $${params.length}`);
    }

    if (status && status.trim()) {
      params.push(status.trim());
      conditions.push(`status = $${params.length}`);
    }

    if (priority && priority.trim()) {
      params.push(priority.trim());
      conditions.push(`priority = $${params.length}`);
    }

    if (overdueOnly === 'true' || overdueOnly === true) {
      conditions.push(`due_date < CURRENT_DATE AND status != 'Done'`);
    }

    if (conditions.length > 0) {
      sql += ` WHERE ${conditions.join(' AND ')}`;
    }

    switch (sortBy) {
      case 'title':
        sql += ` ORDER BY title ASC`;
        break;
      case 'dueDate':
        sql += ` ORDER BY due_date ASC`;
        break;
      case 'priority':
        sql += ` ORDER BY CASE priority WHEN 'High' THEN 1 WHEN 'Medium' THEN 2 WHEN 'Low' THEN 3 ELSE 4 END`;
        break;
      case 'status':
        sql += ` ORDER BY CASE status WHEN 'To Do' THEN 1 WHEN 'In Progress' THEN 2 WHEN 'In Review' THEN 3 WHEN 'Done' THEN 4 ELSE 5 END`;
        break;
      case 'newest':
      default:
        sql += ` ORDER BY created_at DESC`;
        break;
    }

    const result = await query(sql, params);
    const tasks = result.rows.map(formatTask);

    res.json({
      success: true,
      count: tasks.length,
      data: tasks,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/tasks/:id
 */
router.get('/:id', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await query('SELECT * FROM tasks WHERE id = $1', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    res.json({
      success: true,
      data: formatTask(result.rows[0]),
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/tasks
 */
router.post('/', authenticateToken, async (req, res, next) => {
  try {
    const { title, description = '', projectId, assigneeId = null, startDate, dueDate, priority = 'Medium', status = 'To Do' } = req.body;

    if (!title || typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({ success: false, message: 'Task title is required.' });
    }
    if (!projectId) {
      return res.status(400).json({ success: false, message: 'Project assignment is required.' });
    }
    if (!dueDate) {
      return res.status(400).json({ success: false, message: 'Due date is required.' });
    }

    // Verify project exists
    const projCheck = await query('SELECT id FROM projects WHERE id = $1', [projectId]);
    if (projCheck.rows.length === 0) {
      return res.status(400).json({ success: false, message: 'Selected project does not exist.' });
    }

    // Verify assignee exists if provided
    if (assigneeId) {
      const memberCheck = await query('SELECT id FROM team_members WHERE id = $1', [assigneeId]);
      if (memberCheck.rows.length === 0) {
        return res.status(400).json({ success: false, message: 'Selected assignee does not exist.' });
      }
    }

    const validPriorities = ['Low', 'Medium', 'High'];
    const validStatuses = ['To Do', 'In Progress', 'In Review', 'Done'];
    if (!validPriorities.includes(priority)) {
      return res.status(400).json({ success: false, message: 'Invalid priority value.' });
    }
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status value.' });
    }

    const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const actualStartDate = startDate || new Date().toISOString().split('T')[0];

    const insertSql = `
      INSERT INTO tasks (id, title, description, project_id, assignee_id, start_date, due_date, priority, status, created_at, updated_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      RETURNING *
    `;
    const result = await query(insertSql, [
      id,
      title.trim(),
      description.trim(),
      projectId,
      assigneeId || null,
      actualStartDate,
      dueDate,
      priority,
      status,
    ]);

    await logActivity(req.user.name, `created task “${title.trim()}”`, 'task');

    res.status(201).json({
      success: true,
      message: `Task “${title.trim()}” added successfully.`,
      data: formatTask(result.rows[0]),
    });
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/tasks/:id
 */
router.put('/:id', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, description, projectId, assigneeId, startDate, dueDate, priority, status } = req.body;

    const existing = await query('SELECT * FROM tasks WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }
    const current = existing.rows[0];

    if (projectId) {
      const projCheck = await query('SELECT id FROM projects WHERE id = $1', [projectId]);
      if (projCheck.rows.length === 0) {
        return res.status(400).json({ success: false, message: 'Selected project does not exist.' });
      }
    }

    if (assigneeId) {
      const memberCheck = await query('SELECT id FROM team_members WHERE id = $1', [assigneeId]);
      if (memberCheck.rows.length === 0) {
        return res.status(400).json({ success: false, message: 'Selected assignee does not exist.' });
      }
    }

    const updateSql = `
      UPDATE tasks
      SET title = COALESCE($1, title),
          description = COALESCE($2, description),
          project_id = COALESCE($3, project_id),
          assignee_id = CASE WHEN $4 = '__NULL__' THEN NULL WHEN $4 IS NOT NULL THEN $4 ELSE assignee_id END,
          start_date = COALESCE($5, start_date),
          due_date = COALESCE($6, due_date),
          priority = COALESCE($7, priority),
          status = COALESCE($8, status),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $9
      RETURNING *
    `;

    // Handle explicit null assigneeId
    const assigneeParam = assigneeId === null || assigneeId === '' ? '__NULL__' : (assigneeId || null);

    const updateRes = await query(updateSql, [
      title !== undefined ? title.trim() : null,
      description !== undefined ? description.trim() : null,
      projectId || null,
      assigneeParam,
      startDate || null,
      dueDate || null,
      priority || null,
      status || null,
      id,
    ]);

    const updatedTask = updateRes.rows[0];

    if (status && status !== current.status) {
      await logActivity(req.user.name, `moved “${updatedTask.title}” to ${status}`, 'task');
    } else {
      await logActivity(req.user.name, `updated task “${updatedTask.title}”`, 'task');
    }

    res.json({
      success: true,
      message: 'Task updated successfully.',
      data: formatTask(updatedTask),
    });
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/tasks/:id
 */
router.delete('/:id', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;

    const existing = await query('SELECT title FROM tasks WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }
    const taskTitle = existing.rows[0].title;

    await query('DELETE FROM tasks WHERE id = $1', [id]);

    await logActivity(req.user.name, `deleted task “${taskTitle}”`, 'task');

    res.json({
      success: true,
      message: `Task “${taskTitle}” was deleted.`,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
