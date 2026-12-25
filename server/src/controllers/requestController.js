import { createEWasteRequest } from '../services/requestService.js';

/** POST /api/requests — Create a new e-waste intake request. */
export async function createRequest(req, res) {
  const created = await createEWasteRequest(req.validated.body);
  res.setHeader('Cache-Control', 'private, no-store');
  res.status(201).json({ data: created });
}

