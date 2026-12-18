import { AIAction, ActionHistoryItem, Task } from '../types';
import { readStorage, writeStorage } from './storage';

const TASKS_KEY = 'darkyn_tasks_v1';
const ACTIONS_KEY = 'darkyn_ai_actions_v1';
const HISTORY_KEY = 'darkyn_action_history_v1';

const SEED_TASKS: Task[] = [
  {
    id: 'task_01',
    title: 'Finalize Backend API Contract for Memory Vault',
    description: 'Align TypeScript Memory interface fields with planned Express + MongoDB schema.',
    priority: 'High',
    status: 'Pending',
    category: 'Engineering',
    dueDate: '2026-12-19',
    createdAt: '2026-12-15',
  },
  {
    id: 'task_02',
    title: 'Review Indexed PDF Reference Notes',
    description: 'Verify key extracted concepts inside Knowledge Base before next research sprint.',
    priority: 'Medium',
    status: 'Scheduled',
    category: 'Intelligence',
    dueDate: '2026-12-20',
    createdAt: '2026-12-16',
  },
  {
    id: 'task_03',
    title: 'Audit Voice Permission Fallback Copy',
    description: 'Confirm clear operator messages when SpeechRecognition is unsupported or muted.',
    priority: 'Low',
    status: 'Completed',
    category: 'System',
    dueDate: '2026-12-17',
    createdAt: '2026-12-14',
  },
  {
    id: 'task_04',
    title: 'Prepare Weekly Priority Synthesis',
    description: 'Consolidate pinned memories and active tasks into a Monday briefing.',
    priority: 'Critical',
    status: 'Pending',
    category: 'Personal',
    dueDate: '2026-12-18',
    createdAt: '2026-12-16',
  },
];

const SEED_ACTIONS: AIAction[] = [
  {
    id: 'act_01',
    userRequest: 'Open my project overview dashboard.',
    assistantProposal: 'I can navigate directly to your Overview command view and refresh local metrics.',
    requestedAction: 'Navigate Workspace View',
    description: 'Switch active workspace route to Overview and surface current task counters.',
    target: 'Workspace / Overview',
    targetNav: 'overview',
    riskLevel: 'Low',
    status: 'Awaiting Approval',
    timestamp: '19:44',
  },
  {
    id: 'act_02',
    userRequest: 'Archive completed system tasks into Memory Vault insights.',
    assistantProposal: 'I prepared a summary memory entry from completed tasks. Approve to save it locally.',
    requestedAction: 'Create Memory Entry',
    description: 'Write a structured Conversation Insight entry summarizing completed tasks to local Memory Vault.',
    target: 'Memory Vault / Conversation Insights',
    targetNav: 'memory',
    riskLevel: 'Moderate',
    status: 'Awaiting Approval',
    timestamp: '19:48',
  },
];

const SEED_HISTORY: ActionHistoryItem[] = [
  {
    id: 'hist_01',
    actionName: 'Navigate to Knowledge Base Preview',
    timestamp: 'Today · 18:12',
    status: 'Executed',
    approvalState: 'Approved by Operator',
  },
  {
    id: 'hist_02',
    actionName: 'Export Conversation Transcript (Declined)',
    timestamp: 'Yesterday · 20:05',
    status: 'Cancelled',
    approvalState: 'Declined by Operator',
  },
];

export const taskService = {
  listTasks(): Task[] {
    return readStorage<Task[]>(TASKS_KEY, SEED_TASKS);
  },

  saveTasks(tasks: Task[]): void {
    writeStorage(TASKS_KEY, tasks);
  },

  createTask(input: Omit<Task, 'id' | 'createdAt'>): Task[] {
    const today = new Date().toISOString().slice(0, 10);
    const created: Task = {
      ...input,
      id: `task_${Date.now()}`,
      createdAt: today,
    };
    const updated = [created, ...this.listTasks()];
    this.saveTasks(updated);
    return updated;
  },

  updateTask(id: string, patch: Partial<Omit<Task, 'id' | 'createdAt'>>): Task[] {
    const updated = this.listTasks().map((t) => (t.id === id ? { ...t, ...patch } : t));
    this.saveTasks(updated);
    return updated;
  },

  deleteTask(id: string): Task[] {
    const updated = this.listTasks().filter((t) => t.id !== id);
    this.saveTasks(updated);
    return updated;
  },

  toggleTaskStatus(id: string): Task[] {
    const updated = this.listTasks().map((t) =>
      t.id === id ? { ...t, status: t.status === 'Completed' ? 'Pending' : ('Completed' as Task['status']) } : t
    );
    this.saveTasks(updated);
    return updated;
  },

  listProposedActions(): AIAction[] {
    return readStorage<AIAction[]>(ACTIONS_KEY, SEED_ACTIONS);
  },

  saveProposedActions(actions: AIAction[]): void {
    writeStorage(ACTIONS_KEY, actions);
  },

  listActionHistory(): ActionHistoryItem[] {
    return readStorage<ActionHistoryItem[]>(HISTORY_KEY, SEED_HISTORY);
  },

  saveActionHistory(history: ActionHistoryItem[]): void {
    writeStorage(HISTORY_KEY, history);
  },

  resolveAction(actionId: string, approved: boolean): { actions: AIAction[]; history: ActionHistoryItem[] } {
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const actions = this.listProposedActions();
    const target = actions.find((a) => a.id === actionId);

    const updatedActions = actions.map((a) =>
      a.id === actionId
        ? {
            ...a,
            status: approved ? ('Approved & Executed' as const) : ('Cancelled' as const),
          }
        : a
    );
    this.saveProposedActions(updatedActions);

    const history = this.listActionHistory();
    const updatedHistory: ActionHistoryItem[] = target
      ? [
          {
            id: `hist_${Date.now()}`,
            actionName: target.requestedAction,
            timestamp: `Today · ${nowTime}`,
            status: approved ? 'Executed' : 'Cancelled',
            approvalState: approved ? 'Approved by Operator' : 'Declined by Operator',
          },
          ...history,
        ]
      : history;
    this.saveActionHistory(updatedHistory);

    return { actions: updatedActions, history: updatedHistory };
  },

  resetDemoActions(): AIAction[] {
    this.saveProposedActions(SEED_ACTIONS);
    return SEED_ACTIONS;
  },
};
