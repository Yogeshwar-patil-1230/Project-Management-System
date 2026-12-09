const express = require('express');
const { query, pool } = require('../config/db');
const { authenticateToken } = require('../middleware/auth');
const { isValidEmail } = require('../middleware/validate');

const router = express.Router();

function formatMember(row, projectIds = []) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    department: row.department,
    phone: row.phone || '',
    color: row.color || '#2563eb',
    joinedDate: row.joined_date instanceof Date ? row.joined_date.toISOString().split('T')[0] : String(row.joined_date),
    projectIds: projectIds,
  };
}

async function logActivity(actor, message, type = 'member') {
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
 * GET /api/team
 * List team members with project associations
 */
router.get('/', authenticateToken, async (req, res, next) => {
  try {
    const { search } = req.query;

    let sql = `
      SELECT tm.*,
             COALESCE(array_remove(array_agg(pm.project_id), NULL), '{}') AS project_ids
      FROM team_members tm
      LEFT JOIN project_members pm ON tm.id = pm.member_id
    `;
    const params = [];

    if (search && search.trim()) {
      params.push(`%${search.trim().toLowerCase()}%`);
      sql += ` WHERE (LOWER(tm.name) LIKE $1 OR LOWER(tm.role) LIKE $1 OR LOWER(tm.email) LIKE $1 OR LOWER(tm.department) LIKE $1)`;
    }

    sql += ` GROUP BY tm.id ORDER BY tm.joined_date ASC`;

    const result = await query(sql, params);
    const members = result.rows.map((r) => formatMember(r, r.project_ids || []));

    res.json({
      success: true,
      count: members.length,
      data: members,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/team/:id
 */
router.get('/:id', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await query(
      `SELECT tm.*,
              COALESCE(array_remove(array_agg(pm.project_id), NULL), '{}') AS project_ids
       FROM team_members tm
       LEFT JOIN project_members pm ON tm.id = pm.member_id
       WHERE tm.id = $1
       GROUP BY tm.id`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Team member not found.' });
    }

    res.json({
      success: true,
      data: formatMember(result.rows[0], result.rows[0].project_ids || []),
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/team
 */
router.post('/', authenticateToken, async (req, res, next) => {
  const client = await pool.connect();
  try {
    const { name, email, role, department = 'Engineering', phone = '', color = '#2563eb', joinedDate, projectIds = [] } = req.body;

    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Member name is required.' });
    }
    if (!email || !isValidEmail(email)) {
      return res.status(400).json({ success: false, message: 'Enter a valid email address.' });
    }
    if (!role || typeof role !== 'string' || !role.trim()) {
      return res.status(400).json({ success: false, message: 'Role is required.' });
    }

    // Check duplicate email
    const duplicate = await client.query('SELECT id FROM team_members WHERE LOWER(email) = LOWER($1)', [email.trim()]);
    if (duplicate.rows.length > 0) {
      return res.status(409).json({ success: false, message: 'A team member with this email already exists.' });
    }

    await client.query('BEGIN');

    const id = `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const actualJoinedDate = joinedDate || new Date().toISOString().split('T')[0];

    const insertSql = `
      INSERT INTO team_members (id, name, email, role, department, phone, color, joined_date, created_at, updated_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      RETURNING *
    `;
    const memberRes = await client.query(insertSql, [
      id,
      name.trim(),
      email.trim().toLowerCase(),
      role.trim(),
      department.trim(),
      phone.trim(),
      color,
      actualJoinedDate,
    ]);

    // Assign project associations
    if (Array.isArray(projectIds) && projectIds.length > 0) {
      for (const pId of projectIds) {
        await client.query(
          'INSERT INTO project_members (project_id, member_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [pId, id]
        );
      }
    }

    await client.query('COMMIT');

    await logActivity(req.user.name, `added ${name.trim()} to the team`, 'member');

    res.status(201).json({
      success: true,
      message: `${name.trim()} was added to the team.`,
      data: formatMember(memberRes.rows[0], projectIds),
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

/**
 * PUT /api/team/:id
 */
router.put('/:id', authenticateToken, async (req, res, next) => {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const { name, email, role, department, phone, color, joinedDate, projectIds } = req.body;

    const existing = await client.query('SELECT * FROM team_members WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Team member not found.' });
    }

    if (email && email.trim().toLowerCase() !== existing.rows[0].email.toLowerCase()) {
      if (!isValidEmail(email)) {
        return res.status(400).json({ success: false, message: 'Enter a valid email address.' });
      }
      const clash = await client.query('SELECT id FROM team_members WHERE LOWER(email) = LOWER($1) AND id != $2', [email.trim(), id]);
      if (clash.rows.length > 0) {
        return res.status(409).json({ success: false, message: 'Another team member already uses this email.' });
      }
    }

    await client.query('BEGIN');

    const updateSql = `
      UPDATE team_members
      SET name = COALESCE($1, name),
          email = COALESCE(LOWER($2), email),
          role = COALESCE($3, role),
          department = COALESCE($4, department),
          phone = COALESCE($5, phone),
          color = COALESCE($6, color),
          joined_date = COALESCE($7, joined_date),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $8
      RETURNING *
    `;
    const updateRes = await client.query(updateSql, [
      name !== undefined ? name.trim() : null,
      email !== undefined ? email.trim() : null,
      role !== undefined ? role.trim() : null,
      department !== undefined ? department.trim() : null,
      phone !== undefined ? phone.trim() : null,
      color || null,
      joinedDate || null,
      id,
    ]);

    let finalProjectIds = [];
    if (Array.isArray(projectIds)) {
      await client.query('DELETE FROM project_members WHERE member_id = $1', [id]);
      for (const pId of projectIds) {
        await client.query(
          'INSERT INTO project_members (project_id, member_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [pId, id]
        );
      }
      finalProjectIds = projectIds;
    } else {
      const pmRes = await client.query('SELECT project_id FROM project_members WHERE member_id = $1', [id]);
      finalProjectIds = pmRes.rows.map((r) => r.project_id);
    }

    await client.query('COMMIT');

    const updatedMember = updateRes.rows[0];
    await logActivity(req.user.name, `updated member details for ${updatedMember.name}`, 'member');

    res.json({
      success: true,
      message: 'Team member updated successfully.',
      data: formatMember(updatedMember, finalProjectIds),
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

/**
 * PUT /api/team/:id/projects
 * Explicitly update the projects assigned to a team member
 */
router.put('/:id/projects', authenticateToken, async (req, res, next) => {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const { projectIds } = req.body;

    if (!Array.isArray(projectIds)) {
      return res.status(400).json({ success: false, message: 'projectIds must be an array.' });
    }

    await client.query('BEGIN');
    await client.query('DELETE FROM project_members WHERE member_id = $1', [id]);

    for (const pId of projectIds) {
      await client.query(
        'INSERT INTO project_members (project_id, member_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [pId, id]
      );
    }

    await client.query('COMMIT');

    res.json({
      success: true,
      message: 'Member project assignments updated successfully.',
      projectIds,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

/**
 * DELETE /api/team/:id
 */
router.delete('/:id', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await query('SELECT name FROM team_members WHERE id = $1', [id]);

    if (existing.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Team member not found.' });
    }
    const memberName = existing.rows[0].name;

    // Remove from team_members (cascades project_members, sets tasks.assignee_id to NULL)
    await query('DELETE FROM team_members WHERE id = $1', [id]);

    await logActivity(req.user.name, `removed ${memberName} from the team`, 'member');

    res.json({
      success: true,
      message: `${memberName} was removed from the team.`,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
