import {
  getAdminRequestById,
  getAdminSummary,
  listAdminRequests,
  transitionRequestStatus,
} from '../services/adminService.js';

/** GET /api/admin/requests */
export async function listRequests(req, res) {
  const result = await listAdminRequests(req.validated.query);
  res.setHeader('Cache-Control', 'private, no-store');
  res.json({ data: result.items, pagination: result.pagination });
}

/** GET /api/admin/requests/:id */
export async function getRequest(req, res) {
  const record = await getAdminRequestById(req.validated.params.id);
  res.setHeader('Cache-Control', 'private, no-store');
  res.json({ data: record });
}

/** PATCH /api/admin/requests/:id/status */
export async function updateStatus(req, res) {
  const result = await transitionRequestStatus(
    req.validated.params.id,
    req.validated.body,
    req.user.id
  );
  res.setHeader('Cache-Control', 'private, no-store');
  res.json({ data: result });
}

/** GET /api/admin/summary */
export async function getSummary(_req, res) {
  const summary = await getAdminSummary();
  res.setHeader('Cache-Control', 'private, no-store');
  res.json({ data: summary });
}

