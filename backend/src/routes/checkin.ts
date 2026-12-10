import express from 'express';
import database, { queryRows } from '../config/database';
import { requireAdmin, AuthRequest } from '../middleware/auth';
import { getErrorMessage } from '../utils/errors';

const router = express.Router();

// Admin valida o código do QR do ingresso e registra a entrada uma única vez.
router.post('/:code', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const [row] = await queryRows(`
      SELECT e.id, e.enrollment_status, p.full_name, ev.name AS event_name, t.ticket_type,
        c.checked_in_at
      FROM enrollments e
      INNER JOIN participants p ON e.participant_id = p.id
      INNER JOIN events ev ON e.event_id = ev.id
      LEFT JOIN tickets t ON e.ticket_id = t.id
      LEFT JOIN checkins c ON c.enrollment_id = e.id
      WHERE e.confirmation_code = ?
    `, [req.params.code.trim()]) as Record<string, string>[];
    if (!row) return res.status(404).json({ error: 'Ingresso não encontrado' });
    const info = { participant_name: row.full_name, event_name: row.event_name, ticket_type: row.ticket_type };
    if (row.enrollment_status !== 'confirmada') {
      return res.status(409).json({ error: 'Inscrição não confirmada (pagamento pendente ou cancelada)', ...info });
    }
    if (row.checked_in_at) {
      return res.status(409).json({ error: 'Check-in já realizado', checked_in_at: row.checked_in_at, ...info });
    }
    database.prepare('INSERT INTO checkins (enrollment_id, checked_in_by) VALUES (?, ?)').run(row.id, req.userId);
    res.status(201).json({ message: 'Check-in realizado', ...info });
  } catch (error) {
    res.status(500).json({ error: getErrorMessage(error) });
  }
});

export default router;
