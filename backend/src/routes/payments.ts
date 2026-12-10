import { getErrorMessage } from '../utils/errors';
import express from 'express';
import database, { queryRows, transaction } from '../config/database';

class PaymentError extends Error {}
import { authenticateUser, AuthRequest } from '../middleware/auth';

const router = express.Router();

// POST create payment
router.post('/', authenticateUser, async (req: AuthRequest, res) => {
  try {
    const { enrollment_id, amount, payment_method } = req.body;

    const ownedEnrollment = await queryRows(`
      SELECT e.id FROM enrollments e
      INNER JOIN participants p ON p.id = e.participant_id
      WHERE e.id = ? AND p.user_id = ?
    `, [enrollment_id, req.userId]);
    if (!ownedEnrollment.length) return res.status(404).json({ error: 'Inscrição não encontrada' });
    
    const result = transaction(() => {
      const enrollment = database.prepare(
        'SELECT enrollment_status, ticket_id FROM enrollments WHERE id = ?'
      ).get(enrollment_id) as { enrollment_status: string; ticket_id: string | null };
      if (enrollment.enrollment_status !== 'pendente') throw new PaymentError('Esta inscrição não está aguardando pagamento');
      if (enrollment.ticket_id) {
        const updated = database.prepare(
          'UPDATE tickets SET quantity_available = quantity_available - 1 WHERE id = ? AND quantity_available > 0'
        ).run(enrollment.ticket_id);
        if (!updated.changes) throw new PaymentError('Ingresso esgotado');
      }
      const payment = database.prepare(
        "INSERT INTO payments (enrollment_id, amount, payment_method, payment_status) VALUES (?, ?, ?, 'confirmado') RETURNING id"
      ).get(enrollment_id, amount, payment_method) as { id: string };
      database.prepare("UPDATE enrollments SET enrollment_status = 'confirmada' WHERE id = ?").run(enrollment_id);
      return { insertId: payment.id };
    });

    res.status(201).json({ id: result.insertId, message: 'Payment created' });
  } catch (error) {
    if (error instanceof PaymentError) return res.status(409).json({ error: error.message });
    res.status(500).json({ error: getErrorMessage(error) });
  }
});

export default router;
