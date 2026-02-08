import express from 'express';
import { Feedback } from '../../models/Feedback.js';

const router = express.Router();

// Submit feedback (User)
router.post('/', async (req, res) => {
  try {
    const { type, title, description, priority, category, userId, userTag, guildId, attachment } = req.body;

    if (!userId || !userTag) {
      return res.status(400).json({ error: 'User information is required' });
    }

    if (!attachment) {
        return res.status(400).json({ error: 'Image attachment is mandatory' });
    }

    const feedback = new Feedback({
      type,
      title,
      description,
      priority,
      category,
      userId,
      userTag,
      guildId,
      attachment,
    });

    await feedback.save();
    res.status(201).json(feedback);
  } catch (error) {
    console.error('Error submitting feedback:', error);
    res.status(500).json({ error: 'Failed to submit feedback' });
  }
});

// Get user's feedback (User)
router.get('/user/:userId', async (req, res) => {
  try {
    const feedback = await Feedback.find({ userId: req.params.userId }).sort({ createdAt: -1 });
    res.json(feedback);
  } catch (error) {
    console.error('Error fetching user feedback:', error);
    res.status(500).json({ error: 'Failed to fetch feedback' });
  }
});

// Get all feedback (Admin)
// Protected route logic should be handled by middleware, but assuming simplistic auth for now or handled by gateway
router.get('/admin/all', async (req, res) => {
  try {
    const { status, type } = req.query;
    const query = {};
    
    if (status && status !== 'all') query.status = status;
    if (type && type !== 'all') query.type = type;

    const feedback = await Feedback.find(query).sort({ createdAt: -1 });
    res.json(feedback);
  } catch (error) {
    console.error('Error fetching all feedback:', error);
    res.status(500).json({ error: 'Failed to fetch feedback' });
  }
});

// Update feedback status (Admin)
router.patch('/:id/status', async (req, res) => {
  try {
    const { status, adminResponse } = req.body;
    
    if (!['pending', 'in_progress', 'completed', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const updateData = { 
      status,
      updatedAt: Date.now()
    };
    if (adminResponse !== undefined) {
      updateData.adminResponse = adminResponse;
    }

    const feedback = await Feedback.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    );

    if (!feedback) {
      return res.status(404).json({ error: 'Feedback not found' });
    }

    res.json(feedback);
  } catch (error) {
    console.error('Error updating feedback status:', error);
    res.status(500).json({ error: 'Failed to update feedback' });
  }
});

// Delete feedback (Admin)
router.delete('/:id', async (req, res) => {
  try {
    const feedback = await Feedback.findByIdAndDelete(req.params.id);
    
    if (!feedback) {
      return res.status(404).json({ error: 'Feedback not found' });
    }

    res.json({ message: 'Feedback deleted successfully' });
  } catch (error) {
    console.error('Error deleting feedback:', error);
    res.status(500).json({ error: 'Failed to delete feedback' });
  }
});

export default router;
