# AGENTS.md

- The app uses its own Express + SQLite backend in `backend/` (user's choice); add server logic there, not in Lovable Cloud.
- Admin-only routes use `requireAdmin` from `backend/src/middleware/auth.ts`; the frontend reads the role from `/api/auth/me` only to show or hide UI.
- Evaluations: one per participant per activity, only for participants enrolled in the activity's event; enforced in `backend/src/routes/evaluations.ts`.
- Certificates: public `/api/certificates/:code` only for confirmed enrollments of ended events, returning name/event only; PDF via browser print, no PDF library.
- Check-in: QR encodes the enrollment confirmation_code; admin-only `POST /api/checkin/:code`, one row per enrollment in `checkins`, only confirmed enrollments.
- Admin dashboard data comes from admin-only `/api/admin/*`; listing enrollments with payment status is admin-only too (it exposes participant emails).
- Speakers are created with their specialization row (specialists/celebrities) in one transaction; speaker/activity links and activity/event edits are admin-only.
- Ticket stock: checked when a pending enrollment is created and decremented atomically when it is paid (payments route); home filters live in `src/lib/eventFilters.ts`.
- Cancellation: participants cancel their own enrollment only before the event starts; a cancelled paid enrollment returns its ticket to stock.
