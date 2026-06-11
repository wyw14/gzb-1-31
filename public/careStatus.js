window.careStatus = (function() {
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
    const daysToWater = getDaysDiff(plant.nextWatering, now);
    if (daysToWater < 0) return 'overdue';
    if (daysToWater <= THRESHOLDS.WARNING_DAYS) return 'warning';
    return 'healthy';
  };

  const getFertilizingStatus = (plant, now = new Date()) => {
    const daysToFertilize = getDaysDiff(plant.nextFertilizing, now);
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
    const daysToWater = getDaysDiff(plant.nextWatering, now);
    const daysToFertilize = getDaysDiff(plant.nextFertilizing, now);
    return {
      isUrgent: daysToWater <= THRESHOLDS.WARNING_DAYS || daysToFertilize <= THRESHOLDS.WARNING_DAYS,
      daysToWater,
      daysToFertilize
    };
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

  const getNotificationClass = (notification, now = new Date()) => {
    return getNotificationGroup(notification, now);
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

  const getDateTagType = (dateStr, now = new Date()) => {
    const days = getDaysDiff(dateStr, now);
    if (days <= 0) return 'danger';
    if (days <= THRESHOLDS.WARNING_DAYS) return 'warning';
    return 'success';
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    const date = new Date(dateStr);
    const now = new Date();
    const diff = date - now;
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    
    const formatStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    
    if (days === 0) return `${formatStr} (今天)`;
    if (days === 1) return `${formatStr} (明天)`;
    if (days === -1) return `${formatStr} (昨天)`;
    if (days > 1 && days <= 7) return `${formatStr} (${days}天后)`;
    if (days < -1 && days >= -7) return `${formatStr} (${Math.abs(days)}天前)`;
    return formatStr;
  };

  return {
    THRESHOLDS,
    getDaysDiff,
    isOverdue,
    isDueToday,
    isUpcoming,
    getWateringStatus,
    getFertilizingStatus,
    getPlantStatus,
    getPlantUrgency,
    getNotificationGroup,
    groupNotifications,
    getNotificationClass,
    getStatusTagType,
    getStatusText,
    getDateTagType,
    formatDate
  };
})();
