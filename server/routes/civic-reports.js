import express from 'express';
import { pool } from '../api-server.js';

const router = express.Router();

// POST /api/civic-reports - Submit new report
router.post('/', async (req, res) => {
  try {
    const {
      constituency_id,
      booth_id,
      location_name,
      category,
      severity,
      title,
      description,
      reporter_name,
      reporter_phone,
      reporter_email,
      latitude,
      longitude
    } = req.body;

    // Validation
    if (!constituency_id || !category || !description) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields',
        message: 'constituency_id, category, and description are required',
        received: { constituency_id, category, description: description ? '(provided)' : '(missing)' }
      });
    }

    // Insert into database
    const result = await pool.query(`
      INSERT INTO civic_reports (
        constituency_id, booth_id, location_name, category, severity,
        title, description, reporter_name, reporter_phone, reporter_email,
        latitude, longitude
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      RETURNING *
    `, [
      constituency_id,
      booth_id || null,
      location_name,
      category,
      severity || 'medium',
      title,
      description,
      reporter_name,
      reporter_phone,
      reporter_email,
      latitude,
      longitude
    ]);

    console.log(`✅ New civic report created: ID ${result.rows[0].id} - ${category} in ${location_name || 'Unknown location'}`);

    res.status(201).json({
      success: true,
      message: 'Report submitted successfully',
      report: result.rows[0]
    });
  } catch (error) {
    console.error('Error creating civic report:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create report',
      message: error.message
    });
  }
});

// GET /api/civic-reports - Query reports
router.get('/', async (req, res) => {
  try {
    const {
      constituency_id,
      category,
      severity,
      status = 'open',
      limit = 50,
      offset = 0
    } = req.query;

    let query = `
      SELECT
        cr.*,
        c.name as constituency_name,
        c.district
      FROM civic_reports cr
      JOIN constituencies c ON cr.constituency_id = c.id
      WHERE 1=1
    `;
    const params = [];

    if (constituency_id) {
      params.push(constituency_id);
      query += ` AND cr.constituency_id = $${params.length}`;
    }

    if (category) {
      params.push(category);
      query += ` AND cr.category = $${params.length}`;
    }

    if (severity) {
      params.push(severity);
      query += ` AND cr.severity = $${params.length}`;
    }

    if (status) {
      params.push(status);
      query += ` AND cr.status = $${params.length}`;
    }

    query += ` ORDER BY cr.reported_at DESC`;

    params.push(limit, offset);
    query += ` LIMIT $${params.length - 1} OFFSET $${params.length}`;

    const result = await pool.query(query, params);

    // Get total count
    const countResult = await pool.query(
      'SELECT COUNT(*) FROM civic_reports WHERE status = $1',
      [status]
    );

    res.json({
      success: true,
      reports: result.rows,
      pagination: {
        total: parseInt(countResult.rows[0].count),
        limit: parseInt(limit),
        offset: parseInt(offset),
        hasMore: parseInt(offset) + result.rows.length < parseInt(countResult.rows[0].count)
      }
    });
  } catch (error) {
    console.error('Error fetching civic reports:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch reports',
      message: error.message
    });
  }
});

// GET /api/civic-reports/:id - Get single report
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(`
      SELECT
        cr.*,
        c.name as constituency_name,
        c.district
      FROM civic_reports cr
      JOIN constituencies c ON cr.constituency_id = c.id
      WHERE cr.id = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Report not found',
        message: `No report found with ID ${id}`
      });
    }

    res.json({
      success: true,
      report: result.rows[0]
    });
  } catch (error) {
    console.error('Error fetching report:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch report',
      message: error.message
    });
  }
});

// PATCH /api/civic-reports/:id - Update report status
router.patch('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, assigned_to, priority } = req.body;

    const updates = [];
    const params = [id];

    if (status) {
      params.push(status);
      updates.push(`status = $${params.length}`);

      if (status === 'acknowledged' && !params.acknowledged_at) {
        updates.push(`acknowledged_at = NOW()`);
      } else if (status === 'resolved') {
        updates.push(`resolved_at = NOW()`);
      }
    }

    if (assigned_to !== undefined) {
      params.push(assigned_to);
      updates.push(`assigned_to = $${params.length}`);
    }

    if (priority !== undefined) {
      params.push(priority);
      updates.push(`priority = $${params.length}`);
    }

    if (updates.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No updates provided',
        message: 'Please provide at least one field to update (status, assigned_to, or priority)'
      });
    }

    updates.push('updated_at = NOW()');

    const query = `
      UPDATE civic_reports
      SET ${updates.join(', ')}
      WHERE id = $1
      RETURNING *
    `;

    const result = await pool.query(query, params);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Report not found',
        message: `No report found with ID ${id}`
      });
    }

    res.json({
      success: true,
      message: 'Report updated successfully',
      report: result.rows[0]
    });
  } catch (error) {
    console.error('Error updating report:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update report',
      message: error.message
    });
  }
});

// GET /api/civic-reports/stats/summary - Get statistics
router.get('/stats/summary', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        COUNT(*) as total_reports,
        COUNT(*) FILTER (WHERE status = 'open') as open_reports,
        COUNT(*) FILTER (WHERE status = 'resolved') as resolved_reports,
        COUNT(*) FILTER (WHERE severity = 'high') as high_severity,
        COUNT(*) FILTER (WHERE reported_at > NOW() - INTERVAL '24 hours') as reports_today
      FROM civic_reports
    `);

    const categoryResult = await pool.query(`
      SELECT category, COUNT(*) as count
      FROM civic_reports
      WHERE status = 'open'
      GROUP BY category
      ORDER BY count DESC
      LIMIT 10
    `);

    res.json({
      success: true,
      summary: result.rows[0],
      top_categories: categoryResult.rows
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch statistics',
      message: error.message
    });
  }
});

export default router;
