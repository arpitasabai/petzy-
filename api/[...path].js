import { handlePetzyApiRequest } from '../server/petzy-api.js';

export default async function handler(req, res) {
  return handlePetzyApiRequest(req, res, () => {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'API endpoint not found' }));
  });
}
