import { Router } from 'express';
import LinkAttributionService from '../../services/LinkAttributionService.js';

const router = Router();

router.get('/:code', async (req, res) => {
  try {
    const destinationUrl = await LinkAttributionService.trackRedirect(req.params.code, req);
    res.redirect(302, destinationUrl);
  } catch (error) {
    if ((error.status || 500) === 404) {
      return res.status(404).json({ error: 'Link not found' });
    }

    console.error('Public link redirect error:', error);
    res.status(500).json({ error: 'Redirect failed' });
  }
});

export default router;
