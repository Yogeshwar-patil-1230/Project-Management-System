const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { query } = require('../config/db');
const { authenticateToken } = require('../middleware/auth');
const { validateRegister, validateLogin, isValidEmail } = require('../middleware/validate');

const router = express.Router();

/**
 * Generate JWT Token
 */
function generateToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET || 'projecthub_fallback_secret',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

/**
 * Helper to log activity
 */
async function logActivity(actor, message, type) {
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
 * POST /api/auth/register
 */
router.post('/register', validateRegister, async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    // Check duplicate email
    const existing = await query('SELECT id FROM users WHERE LOWER(email) = LOWER($1)', [email]);
    if (existing.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const userId = `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const role = 'Team Member';

    const insertResult = await query(
      `INSERT INTO users (id, name, email, password_hash, role, phone)
       VALUES ($1, $2, $3, $4, $5, '')
       RETURNING id, name, email, role, phone, created_at`,
      [userId, name, email, passwordHash, role]
    );

    const newUser = insertResult.rows[0];
    const token = generateToken(newUser);

    await logActivity(newUser.name, 'created an account', 'auth');

    res.status(201).json({
      success: true,
      message: 'Account registered successfully.',
      token,
      user: newUser,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/auth/login
 */
router.post('/login', validateLogin, async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const result = await query(
      'SELECT id, name, email, password_hash, role, phone FROM users WHERE LOWER(email) = LOWER($1)',
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'No account found with this email address.',
      });
    }

    const user = result.rows[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Incorrect password. Please try again.',
      });
    }

    const token = generateToken(user);
    const safeUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone || '',
    };

    await logActivity(user.name, 'signed in to ProjectHub', 'auth');

    res.json({
      success: true,
      message: 'Signed in successfully.',
      token,
      user: safeUser,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/auth/me (Get current authenticated user)
 */
router.get('/me', authenticateToken, async (req, res) => {
  res.json({
    success: true,
    user: req.user,
  });
});

/**
 * POST /api/auth/forgot-password
 */
router.post('/forgot-password', async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email || !isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        message: 'Enter a valid email address.',
      });
    }

    const result = await query('SELECT id, name FROM users WHERE LOWER(email) = LOWER($1)', [email.trim()]);
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No account found with this email address.',
      });
    }

    res.json({
      success: true,
      message: 'Password reset link sent to your email address.',
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/auth/reset-password
 */
router.post('/reset-password', async (req, res, next) => {
  try {
    const { email, newPassword } = req.body;
    if (!email || !isValidEmail(email)) {
      return res.status(400).json({ success: false, message: 'Valid email is required.' });
    }
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
    }

    const result = await query('SELECT id, name FROM users WHERE LOWER(email) = LOWER($1)', [email.trim()]);
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'No account found with this email address.' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    await query(
      'UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [passwordHash, result.rows[0].id]
    );

    await logActivity(result.rows[0].name, 'reset their password', 'auth');

    res.json({
      success: true,
      message: 'Password reset successfully.',
    });
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/auth/profile
 */
router.put('/profile', authenticateToken, async (req, res, next) => {
  try {
    const { name, email, phone, role } = req.body;
    const userId = req.user.id;

    if (email && email.trim().toLowerCase() !== req.user.email.toLowerCase()) {
      if (!isValidEmail(email)) {
        return res.status(400).json({ success: false, message: 'Enter a valid email address.' });
      }
      const clash = await query(
        'SELECT id FROM users WHERE LOWER(email) = LOWER($1) AND id != $2',
        [email.trim(), userId]
      );
      if (clash.rows.length > 0) {
        return res.status(409).json({ success: false, message: 'Another account already uses this email.' });
      }
    }

    const updated = await query(
      `UPDATE users
       SET name = COALESCE($1, name),
           email = COALESCE(LOWER($2), email),
           phone = COALESCE($3, phone),
           role = COALESCE($4, role),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $5
       RETURNING id, name, email, role, phone`,
      [
        name ? name.trim() : null,
        email ? email.trim() : null,
        phone !== undefined ? phone.trim() : null,
        role || null,
        userId,
      ]
    );

    res.json({
      success: true,
      message: 'Profile updated successfully.',
      user: updated.rows[0],
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/auth/change-password
 */
router.post('/change-password', authenticateToken, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Both current and new passwords are required.' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters.' });
    }

    const result = await query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
    const isMatch = await bcrypt.compare(currentPassword, result.rows[0].password_hash);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect.' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    await query(
      'UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [passwordHash, req.user.id]
    );

    await logActivity(req.user.name, 'changed account password', 'auth');

    res.json({
      success: true,
      message: 'Password changed successfully.',
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/auth/logout
 */
router.post('/logout', authenticateToken, async (req, res) => {
  await logActivity(req.user.name, 'signed out from ProjectHub', 'auth');
  res.json({
    success: true,
    message: 'Logged out successfully.',
  });
});

module.exports = router;
