import Complaint from '../complaint/models/complant.model.js';

export const getOverview = async (req, res) => {
  try {
    const total = await Complaint.countDocuments();
    const byStatusAgg = await Complaint.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);
    const byPriorityAgg = await Complaint.aggregate([
      { $group: { _id: '$priority', count: { $sum: 1 } } }
    ]);

    // recent 7-day counts
    const last7 = new Date();
    last7.setDate(last7.getDate() - 7);
    const recent = await Complaint.aggregate([
      { $match: { createdAt: { $gte: last7 } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);

    res.status(200).json({ success: true, data: { total, byStatus: byStatusAgg, byPriority: byPriorityAgg, recent } });
  } catch (err) {
    console.error('analytics getOverview error:', err);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};
