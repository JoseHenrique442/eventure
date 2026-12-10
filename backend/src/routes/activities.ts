import { getErrorMessage } from '../utils/errors';
import express from 'express';
import { query, queryRows } from '../config/database';
import { requireAdmin } from '../middleware/auth';

const router = express.Router();

interface ActivityRow extends Record<string, unknown> {
  lecture_tema: string | null;
  workshop_instrutor: string | null;
  workshop_vagas: number | null;
}

const withSpecialization = (activity: ActivityRow) => ({
  ...activity,
  lecture: activity.lecture_tema ? { tema: activity.lecture_tema } : null,
  workshop: activity.workshop_instrutor ? {
    instrutor: activity.workshop_instrutor,
    vagas: activity.workshop_vagas,
  } : null,
});

// GET activities with details (lectures/workshops)
router.get('/with-details', async (req, res) => {
  try {
    const { event_id } = req.query;
    
    let sql = `
      SELECT 
        a.*,
        l.tema as lecture_tema,
        w.instrutor as workshop_instrutor,
        w.vagas as workshop_vagas
      FROM activities a
      LEFT JOIN lectures l ON a.id = l.activity_id
      LEFT JOIN workshops w ON a.id = w.activity_id
    `;
    
    const params = [];
    if (event_id) {
      sql += ' WHERE a.event_id = ?';
      params.push(event_id);
    }
    
    sql += ' ORDER BY a.activity_date ASC';
    
    const activities = await queryRows<ActivityRow>(sql, params);
    res.json(activities.map(withSpecialization));
  } catch (error) {
    res.status(500).json({ error: getErrorMessage(error) });
  }
});

// GET activities ranking
router.get('/ranking', async (req, res) => {
  try {
    const { limit = 5 } = req.query;
    
    const ranking = await queryRows(`
      SELECT 
        a.id,
        a.title,
        COUNT(ev.id) as total_avaliacoes,
        AVG(ev.rating) as media_notas
      FROM activities a
      LEFT JOIN evaluations ev ON a.id = ev.activity_id
      GROUP BY a.id, a.title
      HAVING total_avaliacoes > 0
      ORDER BY total_avaliacoes DESC, media_notas DESC
      LIMIT ?
    `, [parseInt(limit as string)]);
    
    res.json(ranking);
  } catch (error) {
    res.status(500).json({ error: getErrorMessage(error) });
  }
});

// GET activities by event
router.get('/by-event/:eventId', async (req, res) => {
  try {
    const sql = `
      SELECT 
        a.*,
        l.tema as lecture_tema,
        w.instrutor as workshop_instrutor,
        w.vagas as workshop_vagas
      FROM activities a
      LEFT JOIN lectures l ON a.id = l.activity_id
      LEFT JOIN workshops w ON a.id = w.activity_id
      WHERE a.event_id = ?
      ORDER BY a.activity_date ASC
    `;
    
    const activities = await queryRows<ActivityRow>(sql, [req.params.eventId]);
    res.json(activities.map(withSpecialization));
  } catch (error) {
    res.status(500).json({ error: getErrorMessage(error) });
  }
});

// POST create activity (requires auth)
router.post('/', requireAdmin, async (req, res) => {
  try {
    const { event_id, title, description, activity_type, activity_date, duration, location } = req.body;
    
    const result = await query(
      `INSERT INTO activities (event_id, title, description, activity_type, activity_date, duration, location)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [event_id, title, description, activity_type, activity_date, duration, location]
    );
    
    if (activity_type === 'palestra' && req.body.lecture_data?.tema) {
      await query('INSERT INTO lectures (activity_id, tema) VALUES (?, ?)', [
        result.insertId, req.body.lecture_data.tema,
      ]);
    } else if (activity_type === 'oficina' && req.body.workshop_data) {
      await query('INSERT INTO workshops (activity_id, instrutor, vagas) VALUES (?, ?, ?)', [
        result.insertId, req.body.workshop_data.instrutor, req.body.workshop_data.vagas,
      ]);
    }

    res.status(201).json({ id: result.insertId, message: 'Activity created successfully' });
  } catch (error) {
    res.status(500).json({ error: getErrorMessage(error) });
  }
});

// PUT update activity (admin only)
router.put('/:id', requireAdmin, async (req, res) => {
  try {
    const { title, description, activity_date, duration, location } = req.body;
    if (!title || !activity_date || !(Number(duration) > 0)) {
      return res.status(400).json({ error: 'Título, data e duração são obrigatórios' });
    }
    const result = await query(
      'UPDATE activities SET title = ?, description = ?, activity_date = ?, duration = ?, location = ? WHERE id = ?',
      [title, description ?? null, activity_date, Number(duration), location ?? null, req.params.id]
    );
    if (!result.affectedRows) return res.status(404).json({ error: 'Atividade não encontrada' });
    res.json({ message: 'Atividade atualizada' });
  } catch (error) {
    res.status(500).json({ error: getErrorMessage(error) });
  }
});

// DELETE activity (admin only)
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const result = await query('DELETE FROM activities WHERE id = ?', [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ error: 'Atividade não encontrada' });
    res.json({ message: 'Atividade excluída' });
  } catch (error) {
    res.status(500).json({ error: getErrorMessage(error) });
  }
});

export default router;
