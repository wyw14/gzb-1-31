const DAY_MS = 24 * 60 * 60 * 1000;

const THRESHOLDS = {
  WARNING_DAYS: 3,
  UPCOMING_DAYS: 7,
  NOTIFICATION_DAYS: 3
};

const getDaysDiff = (dateStr, now = new Date()) => {
  if (!dateStr) return 0;
  const date = new Date(dateStr);
  const diff = date - now;
  return Math.ceil(diff / DAY_MS);
};

const calculateNextCare = (plant, now = new Date()) => {
  const lastWatering = plant.lastWatering ? new Date(plant.lastWatering) : now;
  const lastFertilizing = plant.lastFertilizing ? new Date(plant.lastFertilizing) : now;
  
  const nextWatering = new Date(lastWatering.getTime() + plant.wateringCycle * DAY_MS);
  const nextFertilizing = new Date(lastFertilizing.getTime() + plant.fertilizingCycle * DAY_MS);
  
  return {
    nextWatering: nextWatering.toISOString(),
    nextFertilizing: nextFertilizing.toISOString()
  };
};

const isOverdue = (dateStr, now = new Date()) => {
  if (!dateStr) return false;
  return new Date(dateStr) < now;
};

const isDueToday = (dateStr, now = new Date()) => {
  if (!dateStr) return false;
  const date = new Date(dateStr);
  return date.toDateString() === now.toDateString();
};

const isUpcoming = (dateStr, days, now = new Date()) => {
  if (!dateStr) return false;
  const threshold = new Date(now.getTime() + days * DAY_MS);
  const date = new Date(dateStr);
  return date >= now && date <= threshold;
};

const getWateringStatus = (plant, now = new Date()) => {
  const nextCare = calculateNextCare(plant, now);
  const daysToWater = getDaysDiff(nextCare.nextWatering, now);
  
  if (daysToWater < 0) return 'overdue';
  if (daysToWater <= THRESHOLDS.WARNING_DAYS) return 'warning';
  return 'healthy';
};

const getFertilizingStatus = (plant, now = new Date()) => {
  const nextCare = calculateNextCare(plant, now);
  const daysToFertilize = getDaysDiff(nextCare.nextFertilizing, now);
  
  if (daysToFertilize < 0) return 'overdue';
  if (daysToFertilize <= THRESHOLDS.WARNING_DAYS) return 'warning';
  return 'healthy';
};

const getPlantStatus = (plant, now = new Date()) => {
  const wateringStatus = getWateringStatus(plant, now);
  const fertilizingStatus = getFertilizingStatus(plant, now);
  
  if (wateringStatus === 'overdue' || fertilizingStatus === 'overdue') return 'overdue';
  if (wateringStatus === 'warning' || fertilizingStatus === 'warning') return 'warning';
  return 'healthy';
};

const getPlantUrgency = (plant, now = new Date()) => {
  const nextCare = calculateNextCare(plant, now);
  const daysToWater = getDaysDiff(nextCare.nextWatering, now);
  const daysToFertilize = getDaysDiff(nextCare.nextFertilizing, now);
  
  return {
    isUrgent: daysToWater <= THRESHOLDS.WARNING_DAYS || daysToFertilize <= THRESHOLDS.WARNING_DAYS,
    daysToWater,
    daysToFertilize,
    ...nextCare
  };
};

const calculateOverdueCount = (plants, now = new Date()) => {
  return plants.filter(plant => getPlantStatus(plant, now) === 'overdue').length;
};

const calculateUpcomingCount = (plants, now = new Date()) => {
  return plants.filter(plant => {
    const nextCare = calculateNextCare(plant, now);
    const nextWatering = new Date(nextCare.nextWatering);
    const nextFertilizing = new Date(nextCare.nextFertilizing);
    const sevenDaysLater = new Date(now.getTime() + THRESHOLDS.UPCOMING_DAYS * DAY_MS);
    
    const waterUpcoming = nextWatering >= now && nextWatering <= sevenDaysLater;
    const fertilizeUpcoming = nextFertilizing >= now && nextFertilizing <= sevenDaysLater;
    
    return waterUpcoming || fertilizeUpcoming;
  }).length;
};

const generateNotifications = (plants, now = new Date()) => {
  const notifications = [];
  const threeDaysLater = new Date(now.getTime() + THRESHOLDS.NOTIFICATION_DAYS * DAY_MS);
  
  plants.forEach(plant => {
    const nextCare = calculateNextCare(plant, now);
    const nextWatering = new Date(nextCare.nextWatering);
    const nextFertilizing = new Date(nextCare.nextFertilizing);
    
    if (nextWatering <= threeDaysLater) {
      const isOverdueWater = nextWatering < now;
      notifications.push({
        id: `water-${plant.id}`,
        plantId: plant.id,
        plantName: plant.name,
        type: 'watering',
        date: nextCare.nextWatering,
        isOverdue: isOverdueWater,
        message: `${plant.name} ${isOverdueWater ? '已过期' : '需要'}浇水`,
        daysDiff: getDaysDiff(nextCare.nextWatering, now)
      });
    }
    
    if (nextFertilizing <= threeDaysLater) {
      const isOverdueFert = nextFertilizing < now;
      notifications.push({
        id: `fert-${plant.id}`,
        plantId: plant.id,
        plantName: plant.name,
        type: 'fertilizing',
        date: nextCare.nextFertilizing,
        isOverdue: isOverdueFert,
        message: `${plant.name} ${isOverdueFert ? '已过期' : '需要'}施肥`,
        daysDiff: getDaysDiff(nextCare.nextFertilizing, now)
      });
    }
  });
  
  notifications.sort((a, b) => new Date(a.date) - new Date(b.date));
  return notifications;
};

const getNotificationGroup = (notification, now = new Date()) => {
  if (notification.isOverdue) return 'overdue';
  const days = getDaysDiff(notification.date, now);
  if (days <= 1) return 'today';
  return 'upcoming';
};

const groupNotifications = (notifications, now = new Date()) => {
  const overdue = notifications.filter(n => getNotificationGroup(n, now) === 'overdue');
  const today = notifications.filter(n => getNotificationGroup(n, now) === 'today');
  const upcoming = notifications.filter(n => getNotificationGroup(n, now) === 'upcoming');
  
  return [
    { title: '已过期', items: overdue, type: 'overdue' },
    { title: '今天', items: today, type: 'today' },
    { title: '即将到来', items: upcoming, type: 'upcoming' }
  ].filter(g => g.items.length > 0);
};

const getStatusTagType = (status) => {
  const map = {
    overdue: 'danger',
    warning: 'warning',
    healthy: 'success'
  };
  return map[status] || 'info';
};

const getStatusText = (status) => {
  const map = {
    overdue: '已过期',
    warning: '即将到期',
    healthy: '状态良好'
  };
  return map[status] || status;
};

module.exports = {
  THRESHOLDS,
  getDaysDiff,
  calculateNextCare,
  isOverdue,
  isDueToday,
  isUpcoming,
  getWateringStatus,
  getFertilizingStatus,
  getPlantStatus,
  getPlantUrgency,
  calculateOverdueCount,
  calculateUpcomingCount,
  generateNotifications,
  getNotificationGroup,
  groupNotifications,
  getStatusTagType,
  getStatusText
};
