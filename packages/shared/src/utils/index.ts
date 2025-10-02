import { UserRole, Permission } from '../types';

// Utility functions for common operations
export const generateId = (): string => {
  return crypto.randomUUID();
};

export const slugify = (text: string): string => {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

export const formatBytes = (bytes: number, decimals = 2): string => {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];

  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
};

export const formatDuration = (seconds: number): string => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  }
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
};

export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const isValidUrl = (url: string): boolean => {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};

export const debounce = <T extends (...args: any[]) => any>(
  func: T,
  wait: number
): ((...args: Parameters<T>) => void) => {
  let timeout: NodeJS.Timeout;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
};

export const throttle = <T extends (...args: any[]) => any>(
  func: T,
  limit: number
): ((...args: Parameters<T>) => void) => {
  let inThrottle: boolean;
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
};

export const retry = async <T>(
  fn: () => Promise<T>,
  maxAttempts: number = 3,
  delay: number = 1000
): Promise<T> => {
  let lastError: Error;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;
      if (attempt === maxAttempts) {
        throw lastError;
      }
      await new Promise(resolve => setTimeout(resolve, delay * attempt));
    }
  }

  throw lastError!;
};

export const chunk = <T>(array: T[], size: number): T[][] => {
  const chunks: T[][] = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
};

export const unique = <T>(array: T[]): T[] => {
  return Array.from(new Set(array));
};

export const groupBy = <T, K extends keyof any>(
  array: T[],
  key: (item: T) => K
): Record<K, T[]> => {
  return array.reduce((groups, item) => {
    const groupKey = key(item);
    if (!groups[groupKey]) {
      groups[groupKey] = [];
    }
    groups[groupKey].push(item);
    return groups;
  }, {} as Record<K, T[]>);
};

export const omit = <T, K extends keyof T>(
  obj: T,
  keys: K[]
): Omit<T, K> => {
  const result = { ...obj };
  keys.forEach(key => delete result[key]);
  return result;
};

export const pick = <T, K extends keyof T>(
  obj: T,
  keys: K[]
): Pick<T, K> => {
  const result = {} as Pick<T, K>;
  keys.forEach(key => {
    if (key in obj) {
      result[key] = obj[key];
    }
  });
  return result;
};

// Permission and RBAC utilities
export const DEFAULT_PERMISSIONS: Record<UserRole, Permission[]> = {
  [UserRole.SUPER_ADMIN]: [
    { resource: '*', action: '*' }
  ],
  [UserRole.ORG_ADMIN]: [
    { resource: 'organization', action: '*' },
    { resource: 'user', action: '*' },
    { resource: 'device', action: '*' },
    { resource: 'asset', action: '*' },
    { resource: 'template', action: '*' },
    { resource: 'playlist', action: '*' },
    { resource: 'schedule', action: '*' },
    { resource: 'analytics', action: 'read' }
  ],
  [UserRole.CONTENT_MANAGER]: [
    { resource: 'asset', action: '*' },
    { resource: 'template', action: '*' },
    { resource: 'playlist', action: '*' },
    { resource: 'schedule', action: '*' },
    { resource: 'device', action: 'read' }
  ],
  [UserRole.DEVICE_OPERATOR]: [
    { resource: 'device', action: '*' },
    { resource: 'playlist', action: 'read' },
    { resource: 'schedule', action: 'read' },
    { resource: 'asset', action: 'read' }
  ],
  [UserRole.VIEWER]: [
    { resource: 'device', action: 'read' },
    { resource: 'playlist', action: 'read' },
    { resource: 'schedule', action: 'read' },
    { resource: 'asset', action: 'read' },
    { resource: 'template', action: 'read' },
    { resource: 'analytics', action: 'read' }
  ]
};

export const hasPermission = (
  userRole: UserRole,
  resource: string,
  action: string
): boolean => {
  const permissions = DEFAULT_PERMISSIONS[userRole];
  
  return permissions.some(permission => {
    const resourceMatch = permission.resource === '*' || permission.resource === resource;
    const actionMatch = permission.action === '*' || permission.action === action;
    return resourceMatch && actionMatch;
  });
};

export const filterByPermissions = <T extends { organizationId?: string }>(
  items: T[],
  userRole: UserRole,
  userOrgId: string,
  resource: string,
  action: string
): T[] => {
  if (!hasPermission(userRole, resource, action)) {
    return [];
  }

  // Super admins can see everything
  if (userRole === UserRole.SUPER_ADMIN) {
    return items;
  }

  // Other roles can only see items from their organization
  return items.filter(item => item.organizationId === userOrgId);
};

// Date and time utilities
export const isTimeInRange = (
  time: string,
  startTime: string,
  endTime: string
): boolean => {
  const [timeHour, timeMinute] = time.split(':').map(Number);
  const [startHour, startMinute] = startTime.split(':').map(Number);
  const [endHour, endMinute] = endTime.split(':').map(Number);

  const timeMinutes = timeHour * 60 + timeMinute;
  const startMinutes = startHour * 60 + startMinute;
  const endMinutes = endHour * 60 + endMinute;

  if (startMinutes <= endMinutes) {
    return timeMinutes >= startMinutes && timeMinutes <= endMinutes;
  } else {
    // Handle overnight ranges (e.g., 22:00 - 06:00)
    return timeMinutes >= startMinutes || timeMinutes <= endMinutes;
  }
};

export const getCurrentTimeString = (): string => {
  const now = new Date();
  return `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
};

export const addDays = (date: Date, days: number): Date => {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
};

export const startOfDay = (date: Date): Date => {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
};

export const endOfDay = (date: Date): Date => {
  const result = new Date(date);
  result.setHours(23, 59, 59, 999);
  return result;
};

// Asset utilities
export const getAssetTypeFromMimeType = (mimeType: string): string => {
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType.startsWith('video/')) return 'video';
  if (mimeType.startsWith('audio/')) return 'audio';
  if (mimeType.includes('pdf') || mimeType.includes('document')) return 'document';
  return 'unknown';
};

export const isImageMimeType = (mimeType: string): boolean => {
  return mimeType.startsWith('image/');
};

export const isVideoMimeType = (mimeType: string): boolean => {
  return mimeType.startsWith('video/');
};

export const isAudioMimeType = (mimeType: string): boolean => {
  return mimeType.startsWith('audio/');
};

// Device utilities
export const calculateDeviceUptime = (lastSeen: Date): number => {
  const now = new Date();
  const diffMs = now.getTime() - lastSeen.getTime();
  return Math.floor(diffMs / 1000); // Return uptime in seconds
};

export const isDeviceOnline = (lastSeen: Date, timeoutMinutes: number = 5): boolean => {
  const now = new Date();
  const diffMs = now.getTime() - lastSeen.getTime();
  const diffMinutes = diffMs / (1000 * 60);
  return diffMinutes <= timeoutMinutes;
};

// Validation utilities
export const validateTimeSlot = (startTime: string, endTime: string): boolean => {
  const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
  return timeRegex.test(startTime) && timeRegex.test(endTime);
};

export const validateResolution = (width: number, height: number): boolean => {
  return width > 0 && height > 0 && width <= 7680 && height <= 4320; // Max 8K resolution
};

export const validateDuration = (duration: number): boolean => {
  return duration > 0 && duration <= 86400; // Max 24 hours
};