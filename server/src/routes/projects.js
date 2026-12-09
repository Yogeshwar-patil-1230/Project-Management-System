const express = require('express');
const { query, pool } = require('../config/db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

/**
 * Format project DB row to frontend Project model
 */
function formatProject(row, memberIds = []) {
  return {
    id: row.id,
    name: row.name,
    description: row.description || '',
    startDate: row.start_date instanceof Date ? row.start_date.toISOString().split('T')[0] : String(row.start_date),
    dueDate: row.due_date instanceof Date ? row.due_date.toISOString().split('T')[0] : String(row.due_date),
    priority: row.priority,
    status: row.status,
    memberIds: memberIds,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
  };
}

/**
 * Helper to log activity
 */
async function logActivity(actor, message, type = 'project') {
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
 * GET /api/projects
 * Supports filtering: search, status, priority, sortBy
 */
router.get('/', authenticateToken, async (req, res, next) => {
  try {
    const { search, status, priority, sortBy } = req.query;

    let sql = `
      SELECT p.*,
             COALESCE(
               array_remove(array_agg(pm.member_id), NULL),
               '{}'
             ) AS member_ids
      FROM projects p
      LEFT JOIN project_members pm ON p.id = pm.project_id
    `;
    const conditions = [];
    const params = [];

    if (search && search.trim()) {
      params.push(`%${search.trim().toLowerCase()}%`);
      conditions.push(`(LOWER(p.name) LIKE $${params.length} OR LOWER(p.description) LIKE $${params.length})`);
    }

    if (status && status.trim()) {
      params.push(status.trim());
      conditions.push(`p.status = $${params.length}`);
    }

    if (priority && priority.trim()) {
      params.push(priority.trim());
      conditions.push(`p.priority = $${params.length}`);
    }

    if (conditions.length > 0) {
      sql += ` WHERE ${conditions.join(' AND ')}`;
    }

    sql += ` GROUP BY p.id`;

    switch (sortBy) {
      case 'name':
        sql += ` ORDER BY p.name ASC`;
        break;
      case 'dueDate':
        sql += ` ORDER BY p.due_date ASC`;
        break;
      case 'priority':
        sql += ` ORDER BY CASE p.priority WHEN 'High' THEN 1 WHEN 'Medium' THEN 2 WHEN 'Low' THEN 3 ELSE 4 END`;
        break;
      case 'status':
        sql += ` ORDER BY CASE p.status WHEN 'In Progress' THEN 1 WHEN 'Not Started' THEN 2 WHEN 'On Hold' THEN 3 WHEN 'Completed' THEN 4 ELSE 5 END`;
        break;
      case 'newest':
      default:
        sql += ` ORDER BY p.created_at DESC`;
        break;
    }

    const result = await query(sql, params);
    const projects = result.rows.map((row) => formatProject(row, row.member_ids || []));

    res.json({
      success: true,
      count: projects.length,
      data: projects,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/projects/:id
 */
router.get('/:id', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;

    const projectResult = await query(
      `SELECT p.*,
              COALESCE(array_remove(array_agg(pm.member_id), NULL), '{}') AS member_ids
       FROM projects p
       LEFT JOIN project_members pm ON p.id = pm.project_id
       WHERE p.id = $1
       GROUP BY p.id`,
      [id]
    );

    if (projectResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Project not found.',
      });
    }

    const project = formatProject(projectResult.rows[0], projectResult.rows[0].member_ids || []);

    // Also get associated tasks
    const tasksResult = await query(
      `SELECT * FROM tasks WHERE project_id = $1 ORDER BY created_at DESC`,
      [id]
    );

    res.json({
      success: true,
      data: {
        ...project,
        tasks: tasksResult.rows.map((t) => ({
          id: t.id,
          title: t.title,
          description: t.description || '',
          projectId: t.project_id,
          assigneeId: t.assignee_id,
          startDate: t.start_date instanceof Date ? t.start_date.toISOString().split('T')[0] : String(t.start_date),
          dueDate: t.due_date instanceof Date ? t.due_date.toISOString().split('T')[0] : String(t.due_date),
          priority: t.priority,
          status: t.status,
          createdAt: t.created_at ? new Date(t.created_at).toISOString() : new Date().toISOString(),
        })),
      },
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/projects
 */
router.post('/', authenticateToken, async (req, res, next) => {
  const client = await pool.connect();
  try {
    const { name, description = '', startDate, dueDate, priority = 'Medium', status = 'Not Started', memberIds = [] } = req.body;

    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Project name is required.' });
    }
    if (!startDate) {
      return res.status(400).json({ success: false, message: 'Start date is required.' });
    }
    if (!dueDate) {
      return res.status(400).json({ success: false, message: 'Due date is required.' });
    }
    if (dueDate < startDate) {
      return res.status(400).json({ success: false, message: 'Due date cannot be before start date.' });
    }

    const validPriorities = ['Low', 'Medium', 'High'];
    const validStatuses = ['Not Started', 'In Progress', 'Completed', 'On Hold'];
    if (!validPriorities.includes(priority)) {
      return res.status(400).json({ success: false, message: 'Invalid priority value.' });
    }
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status value.' });
    }

    await client.query('BEGIN');

    const id = `p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const insertSql = `
      INSERT INTO projects (id, name, description, start_date, due_date, priority, status, created_at, updated_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      RETURNING *
    `;
    const projectRes = await client.query(insertSql, [id, name.trim(), description.trim(), startDate, dueDate, priority, status]);
    const projectRow = projectRes.rows[0];

    // Assign project members
    if (Array.isArray(memberIds) && memberIds.length > 0) {
      for (const mId of memberIds) {
        await client.query(
          'INSERT INTO project_members (project_id, member_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [id, mId]
        );
      }
    }

    await client.query('COMMIT');

    await logActivity(req.user.name, `created project “${name.trim()}”`, 'project');

    res.status(201).json({
      success: true,
      message: `Project “${name.trim()}” created successfully.`,
      data: formatProject(projectRow, memberIds),
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

/**
 * PUT /api/projects/:id
 */
router.put('/:id', authenticateToken, async (req, res, next) => {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const { name, description, startDate, dueDate, priority, status, memberIds } = req.body;

    const existing = await client.query('SELECT * FROM projects WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }
    const current = existing.rows[0];

    if (startDate && dueDate && dueDate < startDate) {
      return res.status(400).json({ success: false, message: 'Due date cannot be before start date.' });
    } else if (dueDate && !startDate && dueDate < (current.start_date instanceof Date ? current.start_date.toISOString().split('T')[0] : current.start_date)) {
      return res.status(400).json({ success: false, message: 'Due date cannot be before start date.' });
    }

    await client.query('BEGIN');

    const updateSql = `
      UPDATE projects
      SET name = COALESCE($1, name),
          description = COALESCE($2, description),
          start_date = COALESCE($3, start_date),
          due_date = COALESCE($4, due_date),
          priority = COALESCE($5, priority),
          status = COALESCE($6, status),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $7
      RETURNING *
    `;
    const updateRes = await client.query(updateSql, [
      name !== undefined ? name.trim() : null,
      description !== undefined ? description.trim() : null,
      startDate || null,
      dueDate || null,
      priority || null,
      status || null,
      id,
    ]);

    let finalMemberIds = [];
    if (Array.isArray(memberIds)) {
      await client.query('DELETE FROM project_members WHERE project_id = $1', [id]);
      for (const mId of memberIds) {
        await client.query(
          'INSERT INTO project_members (project_id, member_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [id, mId]
        );
      }
      finalMemberIds = memberIds;
    } else {
      const pmRes = await client.query('SELECT member_id FROM project_members WHERE project_id = $1', [id]);
      finalMemberIds = pmRes.rows.map((r) => r.member_id);
    }

    await client.query('COMMIT');

    const updatedRow = updateRes.rows[0];
    await logActivity(req.user.name, `updated project “${updatedRow.name}”`, 'project');

    res.json({
      success: true,
      message: 'Project updated successfully.',
      data: formatProject(updatedRow, finalMemberIds),
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

/**
 * DELETE /api/projects/:id
 */
router.delete('/:id', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;

    const existing = await query('SELECT name FROM projects WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }
    const projectName = existing.rows[0].name;

    // Cascade deletes handle tasks and project_members
    await query('DELETE FROM projects WHERE id = $1', [id]);

    await logActivity(req.user.name, `deleted project “${projectName}”`, 'project');

    res.json({
      success: true,
      message: `Project “${projectName}” and its tasks were deleted.`,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
