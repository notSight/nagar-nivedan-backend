export const statusLabelMap = {
  registered: 'Registered',
  triaged: 'Triaged',
  assigned: 'Assigned',
  in_progress: 'In Progress',
  resolved: 'Resolved',
  rejected: 'Rejected',
};

export const priorityLabelMap = {
  Low: 'Low',
  Normal: 'Medium',
  High: 'High',
  Critical: 'Critical',
};

/**
 * Flatten a complaint's location into a readable string.
 */
const flattenLocation = (loc) => {
  if (!loc) return '';
  if (typeof loc === 'string') return loc;
  const addr = loc.address;
  if (addr && typeof addr === 'object') {
    return [addr.street, addr.locality, addr.city, addr.ward, addr.district, addr.state, addr.pincode]
      .filter(Boolean)
      .join(', ');
  }
  if (addr && typeof addr === 'string') return addr;
  return '';
};

export const transformComplaint = (c) => {
  const obj = c.toObject ? c.toObject() : { ...c };

  // Populate reportedBy – prefer populated userId object (with username), otherwise fall back
  let reportedBy = 'Unknown';
  if (obj.hideIdentity) {
    reportedBy = 'Anonymous';
  } else if (obj.userId && typeof obj.userId === 'object' && obj.userId.username) {
    reportedBy = obj.userId.username;
  }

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
    department: obj.assignedDepartment || null, // alias used by frontend
    assignedTo: obj.assignedTo || null,
    userId: obj.userId || null,
    reportedBy,
    dateSubmitted: obj.createdAt ? new Date(obj.createdAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' }) : '',
    location: flattenLocation(obj.location),
    mlScore: obj.mlScore ?? null,
    hideIdentity: obj.hideIdentity ?? false,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
  };
};
