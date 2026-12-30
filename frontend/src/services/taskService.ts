import { Task, TaskCategory, TaskPriority, TaskStatus } from '../types';
import { apiRequest } from './apiClient';

export interface TaskProposal {
  id: string;
  requestText: string;
  timeZone: string;
  title: string;
  description: string;
  priority: TaskPriority;
  category: TaskCategory;
  dueDate: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  createdAt: string;
}

export interface TaskProposalResult {
  proposal: TaskProposal | null;
  clarificationQuestion: string | null;
}

interface BackendTask {
  _id: string;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  category: TaskCategory;
  dueDate: string | null;
  createdAt: string;
}

interface BackendProposal {
  _id: string;
  requestText: string;
  timeZone: string;
  title: string;
  description: string;
  priority: TaskPriority;
  category: TaskCategory;
  dueDate: string | null;
  status: TaskProposal['status'];
  createdAt: string;
}

const PRIORITIES: TaskPriority[] = ['Low', 'Medium', 'High', 'Critical'];
const STATUSES: TaskStatus[] = ['Pending', 'Scheduled', 'Completed'];
const CATEGORIES: TaskCategory[] = ['Intelligence', 'Engineering', 'Personal', 'System'];

function isTaskPriority(value: unknown): value is TaskPriority {
  return value === 'Low' || value === 'Medium' || value === 'High' || value === 'Critical';
}

function isTaskStatus(value: unknown): value is TaskStatus {
  return value === 'Pending' || value === 'Scheduled' || value === 'Completed';
}

function isTaskCategory(value: unknown): value is TaskCategory {
  return (
    value === 'Intelligence' ||
    value === 'Engineering' ||
    value === 'Personal' ||
    value === 'System'
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isBackendTask(value: unknown): value is BackendTask {
  return (
    isRecord(value) &&
    typeof value._id === 'string' &&
    typeof value.title === 'string' &&
    typeof value.description === 'string' &&
    isTaskPriority(value.priority) &&
    isTaskStatus(value.status) &&
    isTaskCategory(value.category) &&
    (value.dueDate === null || typeof value.dueDate === 'string') &&
    typeof value.createdAt === 'string'
  );
}

function isBackendProposal(value: unknown): value is BackendProposal {
  return (
    isRecord(value) &&
    typeof value._id === 'string' &&
    typeof value.requestText === 'string' &&
    typeof value.timeZone === 'string' &&
    typeof value.title === 'string' &&
    typeof value.description === 'string' &&
    isTaskPriority(value.priority) &&
    isTaskCategory(value.category) &&
    (value.dueDate === null || typeof value.dueDate === 'string') &&
    (value.status === 'Pending' ||
      value.status === 'Approved' ||
      value.status === 'Rejected') &&
    typeof value.createdAt === 'string'
  );
}

function mapTask(record: BackendTask): Task {
  if (!isBackendTask(record)) {
    throw new Error('The backend returned an invalid task.');
  }
  return {
    id: record._id,
    title: record.title,
    description: record.description,
    priority: record.priority,
    status: record.status,
    category: record.category,
    dueDate: record.dueDate || '',
    createdAt: record.createdAt.slice(0, 10),
  };
}

function mapProposal(record: BackendProposal): TaskProposal {
  if (!isBackendProposal(record)) {
    throw new Error('The backend returned an invalid task proposal.');
  }
  return {
    id: record._id,
    requestText: record.requestText,
    timeZone: record.timeZone,
    title: record.title,
    description: record.description,
    priority: record.priority,
    category: record.category,
    dueDate: record.dueDate || '',
    status: record.status,
    createdAt: record.createdAt,
  };
}

export const taskService = {
  async listTasks(): Promise<Task[]> {
    const response = await apiRequest<{ success: boolean; tasks: BackendTask[] }>('/tasks');
    if (
      response.success !== true ||
      !Array.isArray(response.tasks) ||
      !response.tasks.every(isBackendTask)
    ) {
      throw new Error('The backend returned an invalid task list.');
    }
    return response.tasks.map(mapTask);
  },

  async createTask(input: Omit<Task, 'id' | 'createdAt'>): Promise<Task> {
    const response = await apiRequest<{ success: boolean; task: BackendTask }>('/tasks', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    if (response.success !== true || !isBackendTask(response.task)) {
      throw new Error('The backend could not create this task.');
    }
    return mapTask(response.task);
  },

  async updateTask(
    id: string,
    patch: Partial<Omit<Task, 'id' | 'createdAt'>>
  ): Promise<Task> {
    const response = await apiRequest<{ success: boolean; task: BackendTask }>(
      `/tasks/${encodeURIComponent(id)}`,
      {
        method: 'PUT',
        body: JSON.stringify(patch),
      }
    );
    if (response.success !== true || !isBackendTask(response.task)) {
      throw new Error('The backend could not update this task.');
    }
    return mapTask(response.task);
  },

  async deleteTask(id: string): Promise<void> {
    const response = await apiRequest<{ success: boolean }>(
      `/tasks/${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    );
    if (response.success !== true) {
      throw new Error('The backend could not delete this task.');
    }
  },

  async listProposals(): Promise<TaskProposal[]> {
    const response = await apiRequest<{ success: boolean; proposals: BackendProposal[] }>(
      '/tasks/proposals'
    );
    if (
      response.success !== true ||
      !Array.isArray(response.proposals) ||
      !response.proposals.every(isBackendProposal)
    ) {
      throw new Error('The backend returned an invalid task proposal list.');
    }
    return response.proposals.map(mapProposal);
  },

  async createProposal(
    requestText: string,
    timeZone: string
  ): Promise<TaskProposalResult> {
    const response = await apiRequest<{
      success: boolean;
      proposal: BackendProposal | null;
      clarificationQuestion: string | null;
    }>('/tasks/proposals', {
      method: 'POST',
      body: JSON.stringify({ requestText, timeZone }),
    });

    if (
      response.success !== true ||
      (response.proposal !== null && !isBackendProposal(response.proposal)) ||
      (response.clarificationQuestion !== null &&
        typeof response.clarificationQuestion !== 'string')
    ) {
      throw new Error('The backend returned an invalid task proposal response.');
    }

    return {
      proposal: response.proposal ? mapProposal(response.proposal) : null,
      clarificationQuestion: response.clarificationQuestion,
    };
  },

  async approveProposal(id: string): Promise<Task> {
    const response = await apiRequest<{
      success: boolean;
      task: BackendTask;
    }>(`/tasks/proposals/${encodeURIComponent(id)}/approve`, { method: 'PATCH' });
    if (response.success !== true || !isBackendTask(response.task)) {
      throw new Error('The backend could not approve this task proposal.');
    }
    return mapTask(response.task);
  },

  async rejectProposal(id: string): Promise<TaskProposal> {
    const response = await apiRequest<{
      success: boolean;
      proposal: BackendProposal;
    }>(`/tasks/proposals/${encodeURIComponent(id)}/reject`, { method: 'PATCH' });
    if (response.success !== true || !isBackendProposal(response.proposal)) {
      throw new Error('The backend could not reject this task proposal.');
    }
    return mapProposal(response.proposal);
  },
};
