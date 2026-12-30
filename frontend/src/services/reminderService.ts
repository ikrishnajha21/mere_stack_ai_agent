import { Reminder, ReminderNotification, TaskRecurrence } from '../types';
import { apiRequest } from './apiClient';

type PopulatedTask = string | { _id: string; title?: string };

interface BackendReminder {
  _id: string;
  taskId: PopulatedTask;
  taskTitle: string;
  message: string;
  scheduledAt: string;
  timeZone: string;
  recurrence: TaskRecurrence;
  status: Reminder['status'];
  lastDeliveredAt: string | null;
}

interface BackendNotification {
  _id: string;
  reminderId: string;
  taskId: PopulatedTask;
  taskTitle: string;
  message: string;
  scheduledFor: string;
  deliveredAt: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function getTaskReference(value: unknown): { id: string; title: string } | null {
  if (typeof value === 'string') return { id: value, title: 'Task' };
  if (isRecord(value) && typeof value._id === 'string') {
    return {
      id: value._id,
      title: typeof value.title === 'string' ? value.title : 'Task',
    };
  }
  return null;
}

function isBackendReminder(value: unknown): value is BackendReminder {
  return (
    isRecord(value) &&
    typeof value._id === 'string' &&
    getTaskReference(value.taskId) !== null &&
    typeof value.taskTitle === 'string' &&
    typeof value.message === 'string' &&
    typeof value.scheduledAt === 'string' &&
    typeof value.timeZone === 'string' &&
    (value.recurrence === 'none' ||
      value.recurrence === 'daily' ||
      value.recurrence === 'weekly') &&
    (value.status === 'pending' ||
      value.status === 'processing' ||
      value.status === 'delivered' ||
      value.status === 'cancelled' ||
      value.status === 'failed') &&
    (value.lastDeliveredAt === null || typeof value.lastDeliveredAt === 'string')
  );
}

function isBackendNotification(value: unknown): value is BackendNotification {
  return (
    isRecord(value) &&
    typeof value._id === 'string' &&
    typeof value.reminderId === 'string' &&
    getTaskReference(value.taskId) !== null &&
    typeof value.taskTitle === 'string' &&
    typeof value.message === 'string' &&
    typeof value.scheduledFor === 'string' &&
    typeof value.deliveredAt === 'string'
  );
}

function mapReminder(record: BackendReminder): Reminder {
  const task = getTaskReference(record.taskId);
  if (!task) throw new Error('The backend returned an invalid reminder task.');
  return {
    id: record._id,
    taskId: task.id,
    taskTitle: record.taskTitle || task.title,
    message: record.message,
    scheduledAt: record.scheduledAt,
    timeZone: record.timeZone,
    recurrence: record.recurrence,
    status: record.status,
    lastDeliveredAt: record.lastDeliveredAt,
  };
}

function mapNotification(record: BackendNotification): ReminderNotification {
  const task = getTaskReference(record.taskId);
  if (!task) throw new Error('The backend returned an invalid notification task.');
  return {
    id: record._id,
    reminderId: record.reminderId,
    taskId: task.id,
    taskTitle: record.taskTitle || task.title,
    message: record.message,
    scheduledFor: record.scheduledFor,
    deliveredAt: record.deliveredAt,
  };
}

export const reminderService = {
  async listReminders(): Promise<Reminder[]> {
    const response = await apiRequest<{
      success: boolean;
      reminders: BackendReminder[];
    }>('/reminders');
    if (
      response.success !== true ||
      !Array.isArray(response.reminders) ||
      !response.reminders.every(isBackendReminder)
    ) {
      throw new Error('The backend returned an invalid reminder list.');
    }
    return response.reminders.map(mapReminder);
  },

  async createReminder(input: {
    taskId: string;
    message?: string;
    scheduledAt: string;
    timeZone: string;
    recurrence: TaskRecurrence;
  }): Promise<Reminder> {
    const response = await apiRequest<{ success: boolean; reminder: BackendReminder }>(
      '/reminders',
      {
        method: 'POST',
        body: JSON.stringify(input),
      }
    );
    if (response.success !== true || !isBackendReminder(response.reminder)) {
      throw new Error('The backend could not schedule this reminder.');
    }
    return mapReminder(response.reminder);
  },

  async cancelReminder(id: string): Promise<void> {
    const response = await apiRequest<{ success: boolean }>(
      `/reminders/${encodeURIComponent(id)}/cancel`,
      { method: 'PATCH' }
    );
    if (response.success !== true) {
      throw new Error('The backend could not cancel this reminder.');
    }
  },

  async listNotifications(): Promise<ReminderNotification[]> {
    const response = await apiRequest<{
      success: boolean;
      notifications: BackendNotification[];
    }>('/reminders/notifications');
    if (
      response.success !== true ||
      !Array.isArray(response.notifications) ||
      !response.notifications.every(isBackendNotification)
    ) {
      throw new Error('The backend returned an invalid reminder notification list.');
    }
    return response.notifications.map(mapNotification);
  },

  async acknowledgeNotification(id: string): Promise<void> {
    const response = await apiRequest<{ success: boolean }>(
      `/reminders/notifications/${encodeURIComponent(id)}/acknowledge`,
      { method: 'PATCH' }
    );
    if (response.success !== true) {
      throw new Error('The backend could not acknowledge this reminder.');
    }
  },
};
