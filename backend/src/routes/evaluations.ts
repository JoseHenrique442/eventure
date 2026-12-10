import express from 'express';
import database from '../config/database';
import { authenticateUser, AuthRequest } from '../middleware/auth';
import { getErrorMessage } from '../utils/errors';

const router = express.Router();

const participantOf = (userId?: string) =>
  database.prepare('SELECT id FROM participants WHERE user_id = ?').get(userId) as { id: string } | undefined;

router.get('/mine', authenticateUser, (req: AuthRequest, res) => {
  const participant = participantOf(req.userId);
  if (!participant) return res.json([]);
  res.json(database.prepare(
    'SELECT activity_id, rating, comment FROM evaluations WHERE participant_id = ?'
  ).all(participant.id));
});

// Participante inscrito avalia cada atividade uma única vez (nota 1 a 5).
router.post('/', authenticateUser, (req: AuthRequest, res) => {
  try {
    const activityId = String(req.body.activity_id || '');
    const rating = Number(req.body.rating);
    const comment = req.body.comment ? String(req.body.comment).slice(0, 1000) : null;
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'A nota deve ser um número inteiro de 1 a 5' });
    }
    const participant = participantOf(req.userId);
    if (!participant) return res.status(403).json({ error: 'Faça sua inscrição no evento para avaliar' });

    const enrolled = database.prepare(`
      SELECT 1 FROM activities a
      JOIN enrollments e ON e.event_id = a.event_id
      WHERE a.id = ? AND e.participant_id = ?
    `).get(activityId, participant.id);
    if (!enrolled) return res.status(403).json({ error: 'Apenas inscritos no evento podem avaliar' });

    const existing = database.prepare(
      'SELECT 1 FROM evaluations WHERE participant_id = ? AND activity_id = ?'
    ).get(participant.id, activityId);
    if (existing) return res.status(409).json({ error: 'Você já avaliou esta atividade' });

    database.prepare(
      'INSERT INTO evaluations (participant_id, activity_id, rating, comment) VALUES (?, ?, ?, ?)'
    ).run(participant.id, activityId, rating, comment);
    res.status(201).json({ message: 'Avaliação registrada' });
  } catch (error) {
    res.status(500).json({ error: getErrorMessage(error) });
  }
});

export default router;
