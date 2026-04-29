import Alert from '../models/alert.model.js';

export const getUserAlerts = async (req, res) => {
  try {
    const alerts = await Alert.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(50);
    res.status(200).json({ success: true, data: alerts });
  } catch (err) {
    console.error('getUserAlerts error:', err);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

export const markAlertRead = async (req, res) => {
  try {
    const { id } = req.params;
    await Alert.findByIdAndUpdate(id, { isRead: true });
    res.status(200).json({ success: true });
  } catch (err) {
    console.error('markAlertRead error:', err);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

export const createAlert = async ({ userId, complaintId = null, type, message, meta = {} }) => {
  try {
    const a = new Alert({ userId, complaintId, type, message, meta });
    await a.save();
    return a;
  } catch (err) {
    console.error('createAlert error:', err);
    return null;
  }
};
