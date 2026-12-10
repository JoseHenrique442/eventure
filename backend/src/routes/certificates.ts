import express from 'express';
import { queryRows } from '../config/database';
import { getErrorMessage } from '../utils/errors';

const router = express.Router();

// Público: valida um certificado pelo código de confirmação.
// Só emite para inscrições confirmadas de eventos já encerrados e expõe apenas o necessário.
router.get('/:code', async (req, res) => {
  try {
    const [row] = await queryRows(`
      SELECT e.confirmation_code AS code, e.enrollment_status AS status,
        p.full_name AS participant_name, ev.name AS event_name,
        ev.start_date, ev.end_date, ev.location
      FROM enrollments e
      INNER JOIN participants p ON e.participant_id = p.id
      INNER JOIN events ev ON e.event_id = ev.id
      WHERE e.confirmation_code = ?
    `, [req.params.code]) as Record<string, string>[];
    if (!row || row.status !== 'confirmada') {
      return res.status(404).json({ error: 'Certificado não encontrado' });
    }
    if (new Date(row.end_date).getTime() > Date.now()) {
      return res.status(409).json({ error: 'O certificado fica disponível após o fim do evento' });
    }
    const { status: _status, ...certificate } = row;
    res.json(certificate);
  } catch (error) {
    res.status(500).json({ error: getErrorMessage(error) });
  }
});

export default router;
