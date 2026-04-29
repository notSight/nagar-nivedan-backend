import Complaint from '../complaint/models/complant.model.js';

// webhook to accept ML prediction for a complaint
export const mlUpdateComplaint = async (req, res) => {
  try {
    const { id } = req.params;
    const { priority, mlScore } = req.body;

    // basic auth key check (header 'x-ml-key')
    const key = req.headers['x-ml-key'];
    if (process.env.ML_WEBHOOK_KEY && key !== process.env.ML_WEBHOOK_KEY) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    const complaint = await Complaint.findById(id);
    if (!complaint) return res.status(404).json({ success: false, message: 'Complaint not found' });

    if (priority) complaint.priority = priority;
    if (mlScore !== undefined) complaint.mlScore = mlScore;

    await complaint.save();

    res.status(200).json({ success: true, data: complaint });
  } catch (err) {
    console.error('mlUpdateComplaint error:', err);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// endpoint to kick off batch (stub)
export const mlRunBatch = async (req, res) => {
  // in a real system this would enqueue jobs
  res.status(200).json({ success: true, message: 'ML batch triggered (stub)' });
};
