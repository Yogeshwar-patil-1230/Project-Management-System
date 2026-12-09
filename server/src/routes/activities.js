const express = require('express');
const { query } = require('../config/db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

/**
 * GET /api/activities
 * List the most recent activity logs
 */
router.get('/', authenticateToken, async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit || '50', 10);
    const result = await query(
      `SELECT id, actor, message, type, created_at AS timestamp
       FROM activity_logs
       ORDER BY created_at DESC
       LIMIT $1`,
      [limit]
    );

    const activities = result.rows.map((a) => ({
      id: a.id,
      actor: a.actor,
      message: a.message,
      type: a.type,
      timestamp: a.timestamp ? new Date(a.timestamp).toISOString() : new Date().toISOString(),
    }));

    res.json({
      success: true,
      count: activities.length,
      data: activities,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/activities
 * Manually add an activity log entry
 */
router.post('/', authenticateToken, async (req, res, next) => {
  try {
    const { actor, message, type = 'project' } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ success: false, message: 'Activity message is required.' });
    }

    const id = `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const actualActor = actor || req.user.name || 'You';

    const result = await query(
      `INSERT INTO activity_logs (id, actor, message, type, created_at)
       VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
       RETURNING id, actor, message, type, created_at AS timestamp`,
      [id, actualActor, message.trim(), type]
    );

    res.status(201).json({
      success: true,
      data: {
        ...result.rows[0],
        timestamp: new Date(result.rows[0].timestamp).toISOString(),
      },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
