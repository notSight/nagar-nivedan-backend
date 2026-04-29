// Simple stubbed departments controller
export const getDepartments = async (req, res) => {
  const departments = [
    { id: 'water_supply', name: 'Water Supply' },
    { id: 'road_maintenance', name: 'Road Maintenance' },
    { id: 'waste_management', name: 'Waste Management' },
    { id: 'electricity', name: 'Electricity' },
    { id: 'drainage', name: 'Drainage' },
    { id: 'public_health', name: 'Public Health' },
  ];
  res.status(200).json({ success: true, data: departments });
};
