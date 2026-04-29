export const statusLabelMap = {
  registered: 'Registered',
  triaged: 'Triaged',
  assigned: 'Assigned',
  in_progress: 'In Progress',
  resolved: 'Resolved',
  rejected: 'Rejected',
};

export const priorityLabelMap = {
  low: 'Low',
  normal: 'Medium',
  high: 'High',
  critical: 'Critical',
};

export const transformComplaint = (c) => {
  const obj = c.toObject ? c.toObject() : { ...c };
  return {
    id: obj._id?.toString() || obj.id,
    _id: obj._id,
    title: obj.title,
    category: obj.category,
    description: obj.description,
    photos: obj.photos || [],
    priority: obj.priority,
    priorityLabel: priorityLabelMap[obj.priority] || obj.priority,
    status: obj.status,
    statusLabel: statusLabelMap[obj.status] || obj.status,
    assignedDepartment: obj.assignedDepartment || null,
    assignedTo: obj.assignedTo || null,
    userId: obj.userId || null,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
    displayLocation: obj.location?.address ? [obj.location.address.locality, obj.location.address.city].filter(Boolean).join(', ') : obj.location || '',
  };
};
