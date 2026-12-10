import { getErrorMessage } from '../utils/errors';
import express from 'express';
import { query, queryRows, transaction } from '../config/database';
import { requireAdmin } from '../middleware/auth';
import database from '../config/database';

const router = express.Router();

interface SpeakerRow extends Record<string, unknown> {
  specialist_area: string | null;
  celebrity_area: string | null;
}

// GET speakers with details
router.get('/with-details', async (req, res) => {
  try {
    const typeFilter = req.query.type === 'especialista' ? ' WHERE s.speaker_type = ?' : '';
    const speakers = await queryRows<SpeakerRow>(`
      SELECT 
        s.*,
        sp.area_atuacao as specialist_area,
        c.area_fama as celebrity_area
      FROM speakers s
      LEFT JOIN specialists sp ON s.id = sp.speaker_id
      LEFT JOIN celebrities c ON s.id = c.speaker_id${typeFilter}
      ORDER BY s.name ASC
    `, typeFilter ? ['especialista'] : []);
    res.json(speakers.map((speaker) => ({
      ...speaker,
      specialists: speaker.specialist_area ? { area_atuacao: speaker.specialist_area } : null,
      celebrities: speaker.celebrity_area ? { area_fama: speaker.celebrity_area } : null,
    })));
  } catch (error) {
    res.status(500).json({ error: getErrorMessage(error) });
  }
});

// GET speakers by activity
router.get('/by-activity/:activityId', async (req, res) => {
  try {
    const speakers = await queryRows<SpeakerRow>(`
      SELECT 
        s.*,
        sp.area_atuacao as specialist_area,
        c.area_fama as celebrity_area
      FROM speakers s
      INNER JOIN activity_speakers asp ON s.id = asp.speaker_id
      LEFT JOIN specialists sp ON s.id = sp.speaker_id
      LEFT JOIN celebrities c ON s.id = c.speaker_id
      WHERE asp.activity_id = ?
    `, [req.params.activityId]);
    
    res.json(speakers.map((speaker) => ({
      ...speaker,
      specialists: speaker.specialist_area ? { area_atuacao: speaker.specialist_area } : null,
      celebrities: speaker.celebrity_area ? { area_fama: speaker.celebrity_area } : null,
    })));
  } catch (error) {
    res.status(500).json({ error: getErrorMessage(error) });
  }
});

// POST create speaker with its specialization (admin only)
router.post('/', requireAdmin, (req, res) => {
  const { name, bio, photo_url, speaker_type, area } = req.body ?? {};
  if (!name || !['especialista', 'celebridade'].includes(speaker_type) || !area) {
    return res.status(400).json({ error: 'Nome, tipo e área são obrigatórios' });
  }
  try {
    const id = transaction(() => {
      const row = database.prepare(
        'INSERT INTO speakers (name, bio, photo_url, speaker_type) VALUES (?, ?, ?, ?) RETURNING id'
      ).get(name, bio ?? null, photo_url ?? null, speaker_type) as { id: string };
      const table = speaker_type === 'especialista' ? 'specialists (speaker_id, area_atuacao)' : 'celebrities (speaker_id, area_fama)';
      database.prepare(`INSERT INTO ${table} VALUES (?, ?)`).run(row.id, area);
      return row.id;
    });
    res.status(201).json({ id, message: 'Palestrante cadastrado' });
  } catch (error) {
    res.status(500).json({ error: getErrorMessage(error) });
  }
});

// DELETE speaker (admin only)
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    await query('DELETE FROM speakers WHERE id = ?', [req.params.id]);
    res.json({ message: 'Palestrante excluído' });
  } catch (error) {
    res.status(500).json({ error: getErrorMessage(error) });
  }
});

// Link / unlink speaker and activity (admin only)
router.post('/:id/activities/:activityId', requireAdmin, async (req, res) => {
  try {
    await query('INSERT OR IGNORE INTO activity_speakers (activity_id, speaker_id) VALUES (?, ?)', [req.params.activityId, req.params.id]);
    res.status(201).json({ message: 'Palestrante vinculado' });
  } catch (error) {
    res.status(500).json({ error: getErrorMessage(error) });
  }
});

router.delete('/:id/activities/:activityId', requireAdmin, async (req, res) => {
  try {
    await query('DELETE FROM activity_speakers WHERE activity_id = ? AND speaker_id = ?', [req.params.activityId, req.params.id]);
    res.json({ message: 'Vínculo removido' });
  } catch (error) {
    res.status(500).json({ error: getErrorMessage(error) });
  }
});

export default router;
