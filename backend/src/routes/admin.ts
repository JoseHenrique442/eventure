import express from 'express';
import { queryRows } from '../config/database';
import { requireAdmin } from '../middleware/auth';
import { getErrorMessage } from '../utils/errors';

const router = express.Router();

router.get('/stats', requireAdmin, async (_req, res) => {
  try {
    const [totals] = await queryRows(`
      SELECT
        (SELECT COUNT(*) FROM enrollments) AS total_enrollments,
        (SELECT COUNT(*) FROM enrollments WHERE enrollment_status = 'confirmada') AS confirmed_enrollments,
        (SELECT COUNT(*) FROM enrollments WHERE enrollment_status = 'pendente') AS pending_enrollments,
        (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE payment_status IN ('confirmado','pago')) AS total_revenue,
        (SELECT COUNT(*) FROM checkins) AS total_checkins`);
    const byEvent = await queryRows(`
      SELECT e.id, e.name, e.start_date,
        COUNT(DISTINCT en.id) AS enrollments,
        COUNT(DISTINCT CASE WHEN en.enrollment_status = 'confirmada' THEN en.id END) AS confirmed,
        COALESCE((SELECT SUM(p.amount) FROM payments p JOIN enrollments e2 ON e2.id = p.enrollment_id
                  WHERE e2.event_id = e.id AND p.payment_status IN ('confirmado','pago')), 0) AS revenue
      FROM events e LEFT JOIN enrollments en ON en.event_id = e.id
      GROUP BY e.id ORDER BY e.start_date DESC`);
    const byTicket = await queryRows(`
      SELECT t.ticket_type, COUNT(en.id) AS sold
      FROM tickets t LEFT JOIN enrollments en ON en.ticket_id = t.id AND en.enrollment_status = 'confirmada'
      GROUP BY t.ticket_type ORDER BY t.ticket_type`);
    const pending = await queryRows(`
      SELECT en.id, en.enrollment_date, p.full_name AS participant_name, p.email AS participant_email,
        e.name AS event_name, t.ticket_type, t.price
      FROM enrollments en
      JOIN participants p ON p.id = en.participant_id
      JOIN events e ON e.id = en.event_id
      LEFT JOIN tickets t ON t.id = en.ticket_id
      WHERE en.enrollment_status = 'pendente'
      ORDER BY en.enrollment_date DESC`);
    res.json({ totals, byEvent, byTicket, pending });
  } catch (error) {
    res.status(500).json({ error: getErrorMessage(error) });
  }
});

router.get('/events/:id/enrollments', requireAdmin, async (req, res) => {
  try {
    const rows = await queryRows(`
      SELECT p.full_name, p.email, p.phone, p.participant_type, t.ticket_type,
        en.enrollment_status, en.enrollment_date, en.confirmation_code,
        CASE WHEN c.id IS NULL THEN 'nao' ELSE 'sim' END AS checked_in
      FROM enrollments en
      JOIN participants p ON p.id = en.participant_id
      LEFT JOIN tickets t ON t.id = en.ticket_id
      LEFT JOIN checkins c ON c.enrollment_id = en.id
      WHERE en.event_id = ? ORDER BY p.full_name`, [req.params.id]);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: getErrorMessage(error) });
  }
});

export default router;
