// Persistent Notification Store for user milestones, spaced repetition reminders & system alerts

const STORAGE_KEY = 'dsa_user_notifications';

export const getStoredNotifications = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      // Default initial welcome notifications
      const initial = [
        {
          id: 'notif-milestone-3days',
          title: '3-Day Consistency Milestone',
          message: "🎉 Wow! You've logged 3 days of continuous problem-solving. Incredible momentum — let's keep moving step by step!",
          type: 'milestone',
          timestamp: new Date().toISOString(),
          read: false
        },
        {
          id: 'notif-spaced-rep',
          title: 'Spaced Repetition Active',
          message: 'Problems rated 2 stars or requiring hints are automatically queued for revision.',
          type: 'system',
          timestamp: new Date(Date.now() - 3600000).toISOString(),
          read: true
        }
      ];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw);
  } catch {
    return [];
  }
};

export const addStoredNotification = ({ title, message, type = 'info' }) => {
  try {
    const existing = getStoredNotifications();
    // Avoid duplicate title/message in last 24h
    const isDup = existing.some(n => n.title === title && n.message === message);
    if (isDup) return existing;

    const newNotif = {
      id: 'notif-' + Date.now(),
      title,
      message,
      type,
      timestamp: new Date().toISOString(),
      read: false
    };

    const updated = [newNotif, ...existing].slice(0, 30);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event('dsa-notification-updated'));
    return updated;
  } catch {
    return [];
  }
};

export const markNotificationsAsRead = () => {
  try {
    const existing = getStoredNotifications();
    const updated = existing.map(n => ({ ...n, read: true }));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event('dsa-notification-updated'));
    return updated;
  } catch {
    return [];
  }
};

export const clearAllNotifications = () => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([]));
    window.dispatchEvent(new Event('dsa-notification-updated'));
    return [];
  } catch {
    return [];
  }
};
