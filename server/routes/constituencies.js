import express from 'express';
import { pool } from '../api-server.js';

const router = express.Router();

// GET /api/constituencies - List all constituencies
router.get('/', async (req, res) => {
  try {
    const { district, party } = req.query;

    let query = 'SELECT * FROM constituencies WHERE 1=1';
    const params = [];

    if (district) {
      params.push(district);
      query += ` AND district = $${params.length}`;
    }

    if (party) {
      params.push(party);
      query += ` AND party = $${params.length}`;
    }

    query += ' ORDER BY name ASC';

    const result = await pool.query(query, params);

    res.json({
      success: true,
      count: result.rows.length,
      constituencies: result.rows
    });
  } catch (error) {
    console.error('Error fetching constituencies:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch constituencies',
      message: error.message
    });
  }
});

// GET /api/constituencies/:id - Get single constituency
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      'SELECT * FROM constituencies WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Constituency not found',
        message: `No constituency found with ID ${id}`
      });
    }

    res.json({
      success: true,
      constituency: result.rows[0]
    });
  } catch (error) {
    console.error('Error fetching constituency:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch constituency',
      message: error.message
    });
  }
});

// GET /api/constituencies/:id/booths - Get booths for a constituency
router.get('/:id/booths', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      'SELECT * FROM booths WHERE constituency_id = $1 ORDER BY booth_number',
      [id]
    );

    res.json({
      success: true,
      count: result.rows.length,
      booths: result.rows
    });
  } catch (error) {
    console.error('Error fetching booths:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch booths',
      message: error.message
    });
  }
});

export default router;
