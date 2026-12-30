import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Bell,
  Check,
  Clock,
  Edit3,
  History,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import {
  Reminder,
  ReminderNotification,
  Task,
  TaskCategory,
  TaskPriority,
  TaskRecurrence,
  TaskStatus,
} from '../../types';
import { reminderService } from '../../services/reminderService';
import { TaskProposal, taskService } from '../../services/taskService';
import { NSButton, NSCard, NSModal, NSPageHeader } from '../shared/NightShieldUI';
import { listItemVariants } from '../../utils/motion';

interface TaskControlViewProps {
  assistantName: string;
  tasks: Task[];
  onTasksChange: (updated: Task[]) => void;
  requireApproval: boolean;
  onLogActivity: (title: string, category: string) => void;
}

const PRIORITIES: TaskPriority[] = ['Low', 'Medium', 'High', 'Critical'];
const STATUSES: TaskStatus[] = ['Pending', 'Scheduled', 'Completed'];
const CATEGORIES: TaskCategory[] = ['Intelligence', 'Engineering', 'Personal', 'System'];
const RECURRENCES: TaskRecurrence[] = ['none', 'daily', 'weekly'];

const PRIORITY_TEXT: Record<TaskPriority, string> = {
  Low: 'text-slate-400',
  Medium: 'text-slate-200',
  High: 'text-blue-200',
  Critical: 'text-red-400',
};

function toLocalDateTimeValue(date: Date): string {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 16);
}

function formatDateTime(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Unknown time'
    : date.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
}

function formatRecurrence(value: TaskRecurrence): string {
  if (value === 'daily') return 'Daily';
  if (value === 'weekly') return 'Weekly';
  return 'One time';
}

export default function TaskControlView({
  assistantName,
  tasks,
  onTasksChange,
  requireApproval,
  onLogActivity,
}: TaskControlViewProps) {
  const [proposals, setProposals] = useState<TaskProposal[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [notifications, setNotifications] = useState<ReminderNotification[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | TaskStatus>('All');
  const [priorityFilter, setPriorityFilter] = useState<'All' | TaskPriority>('All');
  const [categoryFilter, setCategoryFilter] = useState<'All' | TaskCategory>('All');
  const [isLoading, setIsLoading] = useState(true);
  const [isBusy, setIsBusy] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [notificationError, setNotificationError] = useState<string | null>(null);
  const [naturalLanguageRequest, setNaturalLanguageRequest] = useState('');
  const [clarificationQuestion, setClarificationQuestion] = useState<string | null>(null);
  const [proposalMessage, setProposalMessage] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formPriority, setFormPriority] = useState<TaskPriority>('Medium');
  const [formStatus, setFormStatus] = useState<TaskStatus>('Pending');
  const [formCategory, setFormCategory] = useState<TaskCategory>('Engineering');
  const [formDueDate, setFormDueDate] = useState('');

  const [reminderTask, setReminderTask] = useState<Task | null>(null);
  const [reminderDateTime, setReminderDateTime] = useState('');
  const [reminderMessage, setReminderMessage] = useState('');
  const [reminderRecurrence, setReminderRecurrence] = useState<TaskRecurrence>('none');

  useEffect(() => {
    let active = true;
    const loadTaskData = async () => {
      try {
        const [loadedProposals, loadedReminders] = await Promise.all([
          taskService.listProposals(),
          reminderService.listReminders(),
        ]);
        if (!active) return;
        setProposals(loadedProposals);
        setReminders(loadedReminders);
        setRequestError(null);
      } catch (error) {
        if (active) {
          setRequestError(
            error instanceof Error ? error.message : 'Unable to load task control data.'
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };

    const pollNotifications = async () => {
      try {
        const loaded = await reminderService.listNotifications();
        if (!active) return;
        setNotifications(loaded);
        setNotificationError(null);
      } catch (error) {
        if (active) {
          setNotificationError(
            error instanceof Error ? error.message : 'Unable to retrieve reminders.'
          );
        }
      }
    };

    void loadTaskData();
    void pollNotifications();
    const intervalId = window.setInterval(() => void pollNotifications(), 30000);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, []);

  const filteredTasks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return tasks.filter((task) => {
      if (statusFilter !== 'All' && task.status !== statusFilter) return false;
      if (priorityFilter !== 'All' && task.priority !== priorityFilter) return false;
      if (categoryFilter !== 'All' && task.category !== categoryFilter) return false;
      if (!query) return true;
      return (
        task.title.toLowerCase().includes(query) ||
        task.description.toLowerCase().includes(query) ||
        task.category.toLowerCase().includes(query)
      );
    });
  }, [tasks, searchQuery, statusFilter, priorityFilter, categoryFilter]);

  const openCreateModal = () => {
    setEditingTask(null);
    setFormTitle('');
    setFormDesc('');
    setFormPriority('Medium');
    setFormStatus('Pending');
    setFormCategory('Engineering');
    setFormDueDate('');
    setRequestError(null);
    setModalOpen(true);
  };

  const openEditModal = (task: Task) => {
    setEditingTask(task);
    setFormTitle(task.title);
    setFormDesc(task.description);
    setFormPriority(task.priority);
    setFormStatus(task.status);
    setFormCategory(task.category);
    setFormDueDate(task.dueDate);
    setRequestError(null);
    setModalOpen(true);
  };

  const handleSaveTask = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!formTitle.trim() || isBusy) return;

    setIsBusy(true);
    setRequestError(null);
    try {
      const input = {
        title: formTitle.trim(),
        description: formDesc.trim(),
        priority: formPriority,
        status: formStatus,
        category: formCategory,
        dueDate: formDueDate,
      };
      if (editingTask) {
        const updatedTask = await taskService.updateTask(editingTask.id, input);
        onTasksChange(tasks.map((task) => (task.id === updatedTask.id ? updatedTask : task)));
        onLogActivity(`Updated task: ${updatedTask.title}`, 'Task Control');
      } else {
        const createdTask = await taskService.createTask(input);
        onTasksChange([createdTask, ...tasks]);
        onLogActivity(`Created task: ${createdTask.title}`, 'Task Control');
      }
      setModalOpen(false);
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : 'Unable to save task.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleDeleteTask = async (task: Task) => {
    if (isBusy) return;
    setIsBusy(true);
    setRequestError(null);
    try {
      await taskService.deleteTask(task.id);
      onTasksChange(tasks.filter((item) => item.id !== task.id));
      setReminders((current) =>
        current.map((reminder) =>
          reminder.taskId === task.id && reminder.status === 'pending'
            ? { ...reminder, status: 'cancelled' }
            : reminder
        )
      );
      onLogActivity(`Deleted task: ${task.title}`, 'Task Control');
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : 'Unable to delete task.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleToggleTask = async (task: Task) => {
    if (isBusy) return;
    setIsBusy(true);
    setRequestError(null);
    try {
      const updatedTask = await taskService.updateTask(task.id, {
        status: task.status === 'Completed' ? 'Pending' : 'Completed',
      });
      onTasksChange(tasks.map((item) => (item.id === task.id ? updatedTask : item)));
      onLogActivity(
        `${updatedTask.status === 'Completed' ? 'Completed' : 'Reopened'} task: ${task.title}`,
        'Task Control'
      );
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : 'Unable to update task status.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleCreateProposal = async (event: React.FormEvent) => {
    event.preventDefault();
    const request = naturalLanguageRequest.trim();
    if (!request || isBusy) return;

    setIsBusy(true);
    setRequestError(null);
    setClarificationQuestion(null);
    setProposalMessage(null);
    try {
      const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
      const response = await taskService.createProposal(request, timeZone);
      if (response.proposal) {
        const updated = await taskService.listProposals();
        setProposals(updated);
        setProposalMessage('Review the proposed task below. It will not be saved until you approve it.');
        onLogActivity(`Prepared task proposal: ${response.proposal.title}`, 'Task Control');
      } else {
        setClarificationQuestion(
          response.clarificationQuestion || 'Please clarify the task details.'
        );
      }
    } catch (error) {
      setRequestError(
        error instanceof Error ? error.message : 'Unable to prepare a task proposal.'
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleApproveProposal = async (proposal: TaskProposal) => {
    if (isBusy) return;
    setIsBusy(true);
    setRequestError(null);
    try {
      const createdTask = await taskService.approveProposal(proposal.id);
      onTasksChange([createdTask, ...tasks.filter((task) => task.id !== createdTask.id)]);
      setProposals(await taskService.listProposals());
      setProposalMessage(`Approved and saved "${createdTask.title}".`);
      onLogActivity(`Approved AI task proposal: ${createdTask.title}`, 'Task Control');
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : 'Unable to approve task proposal.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleRejectProposal = async (proposal: TaskProposal) => {
    if (isBusy) return;
    setIsBusy(true);
    setRequestError(null);
    try {
      await taskService.rejectProposal(proposal.id);
      setProposals(await taskService.listProposals());
      onLogActivity(`Rejected AI task proposal: ${proposal.title}`, 'Task Control');
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : 'Unable to reject proposal.');
    } finally {
      setIsBusy(false);
    }
  };

  const openReminderModal = (task: Task) => {
    const defaultTime = new Date(Date.now() + 60 * 60 * 1000);
    setReminderTask(task);
    setReminderDateTime(toLocalDateTimeValue(defaultTime));
    setReminderMessage(`Reminder: ${task.title}`);
    setReminderRecurrence('none');
    setRequestError(null);
  };

  const handleCreateReminder = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!reminderTask || isBusy) return;
    const scheduledDate = new Date(reminderDateTime);
    if (Number.isNaN(scheduledDate.getTime()) || scheduledDate <= new Date()) {
      setRequestError('Choose a reminder time in the future.');
      return;
    }

    setIsBusy(true);
    setRequestError(null);
    try {
      const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
      const reminder = await reminderService.createReminder({
        taskId: reminderTask.id,
        message: reminderMessage.trim(),
        scheduledAt: scheduledDate.toISOString(),
        timeZone,
        recurrence: reminderRecurrence,
      });
      setReminders((current) => [reminder, ...current]);
      setReminderTask(null);
      onLogActivity(`Scheduled reminder for: ${reminderTask.title}`, 'Task Control');
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : 'Unable to schedule reminder.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleCancelReminder = async (reminder: Reminder) => {
    if (isBusy) return;
    setIsBusy(true);
    setRequestError(null);
    try {
      await reminderService.cancelReminder(reminder.id);
      setReminders((current) =>
        current.map((item) =>
          item.id === reminder.id ? { ...item, status: 'cancelled' } : item
        )
      );
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : 'Unable to cancel reminder.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleAcknowledgeNotification = async (notification: ReminderNotification) => {
    try {
      await reminderService.acknowledgeNotification(notification.id);
      setNotifications((current) =>
        current.filter((item) => item.id !== notification.id)
      );
    } catch (error) {
      setNotificationError(
        error instanceof Error ? error.message : 'Unable to acknowledge reminder.'
      );
    }
  };

  const pendingProposals = proposals.filter((proposal) => proposal.status === 'Pending');
  const resolvedProposals = proposals
    .filter((proposal) => proposal.status !== 'Pending')
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <NSPageHeader
        title="Task Control"
        subtitle="Manage persistent tasks, scheduled reminders, and approval-gated AI proposals."
        action={
          <NSButton variant="primary" size="sm" onClick={openCreateModal}>
            <Plus size={14} />
            <span>Create Task</span>
          </NSButton>
        }
      />

      {requestError && (
        <div
          role="alert"
          className="rounded-lg border border-red-900/50 bg-red-950/30 px-4 py-3 text-xs font-mono text-red-300"
        >
          {requestError}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <section className="xl:col-span-7 space-y-4">
          <NSCard className="p-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
              <div className="relative sm:col-span-2 xl:col-span-1">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search tasks..."
                  className="w-full pl-9 pr-3 py-2 rounded-md bg-black/60 border border-white/10 focus:border-white/35 text-xs text-white placeholder-slate-500 outline-none"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value as 'All' | TaskStatus)}
                className="px-3 py-2 rounded-md bg-[#05070e] border border-white/10 text-xs text-white outline-none"
              >
                <option value="All">All Statuses</option>
                {STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
              </select>
              <select
                value={priorityFilter}
                onChange={(event) => setPriorityFilter(event.target.value as 'All' | TaskPriority)}
                className="px-3 py-2 rounded-md bg-[#05070e] border border-white/10 text-xs text-white outline-none"
              >
                <option value="All">All Priorities</option>
                {PRIORITIES.map((priority) => <option key={priority} value={priority}>{priority}</option>)}
              </select>
              <select
                value={categoryFilter}
                onChange={(event) => setCategoryFilter(event.target.value as 'All' | TaskCategory)}
                className="px-3 py-2 rounded-md bg-[#05070e] border border-white/10 text-xs text-white outline-none"
              >
                <option value="All">All Categories</option>
                {CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}
              </select>
            </div>
          </NSCard>

          <div className="space-y-2.5">
            {isLoading ? (
              <NSCard className="p-8 text-center text-xs font-mono text-slate-400">
                Loading task controls...
              </NSCard>
            ) : filteredTasks.length === 0 ? (
              <NSCard className="p-8 text-center text-xs font-mono text-slate-500">
                No tasks match your current filters.
              </NSCard>
            ) : (
              filteredTasks.map((task, index) => {
                const isDone = task.status === 'Completed';
                return (
                  <motion.div
                    key={task.id}
                    variants={listItemVariants}
                    initial="initial"
                    animate="animate"
                    transition={{ delay: Math.min(index * 0.03, 0.18) }}
                    className="p-4 rounded-xl bg-black/60 backdrop-blur-lg border border-white/10 hover:border-white/25 transition-all flex items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleToggleTask(task)}
                        className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                          isDone
                            ? 'bg-white border-white text-black'
                            : 'bg-black/60 border-white/25 hover:border-white'
                        }`}
                        aria-label={isDone ? 'Mark pending' : 'Mark complete'}
                      >
                        {isDone && <Check size={12} />}
                      </button>

                      <div className="min-w-0 space-y-1">
                        <div className={`text-sm font-medium ${isDone ? 'line-through text-slate-500' : 'text-white'}`}>
                          {task.title}
                        </div>
                        {task.description && (
                          <p className="text-xs text-slate-400 leading-relaxed">{task.description}</p>
                        )}
                        <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-mono pt-1">
                          <span className={PRIORITY_TEXT[task.priority]}>{task.priority}</span>
                          <span className="text-slate-600">·</span>
                          <span className="text-slate-400">{task.category}</span>
                          <span className="text-slate-600">·</span>
                          <span className="text-slate-500 tabular-nums">
                            {task.dueDate ? `Due ${task.dueDate}` : 'No due date'}
                          </span>
                          <span className="text-slate-600">·</span>
                          <span className="text-blue-200">{task.status}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => openReminderModal(task)}
                        className="p-1.5 rounded-md text-slate-500 hover:text-blue-200 cursor-pointer disabled:opacity-40"
                        title="Schedule reminder"
                        aria-label={`Schedule reminder for ${task.title}`}
                      >
                        <Bell size={13} />
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => openEditModal(task)}
                        className="p-1.5 rounded-md text-slate-500 hover:text-white cursor-pointer disabled:opacity-40"
                        title="Edit task"
                        aria-label={`Edit ${task.title}`}
                      >
                        <Edit3 size={13} />
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleDeleteTask(task)}
                        className="p-1.5 rounded-md text-slate-500 hover:text-red-400 cursor-pointer disabled:opacity-40"
                        title="Delete task"
                        aria-label={`Delete ${task.title}`}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>
        </section>

        <aside className="xl:col-span-5 space-y-6">
          <NSCard className="p-5 space-y-4">
            <div className="flex items-center gap-2">
              <ShieldAlert size={15} className="text-blue-200" />
              <h3 className="text-xs font-mono uppercase tracking-[0.18em] text-white">
                AI Task Proposal
              </h3>
            </div>
            <p className="text-xs text-slate-400">
              {assistantName || 'DARKYN'} can interpret a task request. No task is saved until you approve its proposal.
            </p>
            <form onSubmit={(event) => void handleCreateProposal(event)} className="space-y-2.5">
              <textarea
                rows={3}
                maxLength={1000}
                value={naturalLanguageRequest}
                onChange={(event) => setNaturalLanguageRequest(event.target.value)}
                placeholder="e.g., Create a task to revise Java tomorrow"
                className="w-full px-3 py-2 rounded-md bg-black/60 border border-white/10 focus:border-white/35 text-xs text-white placeholder-slate-500 outline-none"
              />
              <NSButton
                type="submit"
                variant="secondary"
                disabled={isBusy || !naturalLanguageRequest.trim()}
              >
                <span>{isBusy ? 'Working...' : 'Prepare Proposal'}</span>
              </NSButton>
            </form>

            {clarificationQuestion && (
              <p role="status" className="rounded-md border border-amber-900/40 bg-amber-950/20 p-3 text-xs text-amber-200">
                {clarificationQuestion} Revise the request above and try again.
              </p>
            )}
            {proposalMessage && (
              <p role="status" className="text-xs text-blue-200">{proposalMessage}</p>
            )}

            <div className="space-y-3">
              {pendingProposals.length === 0 ? (
                <p className="text-xs text-slate-500">No proposals awaiting approval.</p>
              ) : (
                pendingProposals.map((proposal) => (
                  <div key={proposal.id} className="p-4 rounded-lg bg-black/55 border border-white/10 space-y-3">
                    <div className="space-y-1 text-xs">
                      <div className="text-slate-500 font-mono">Request: “{proposal.requestText}”</div>
                      <div className="font-semibold text-white">{proposal.title}</div>
                      {proposal.description && <p className="text-slate-400">{proposal.description}</p>}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-400">
                      <span className={PRIORITY_TEXT[proposal.priority]}>{proposal.priority}</span>
                      <span>·</span>
                      <span>{proposal.category}</span>
                      <span>·</span>
                      <span>{proposal.dueDate ? `Due ${proposal.dueDate}` : 'No due date'}</span>
                    </div>
                    <div className="flex justify-end gap-2">
                      <NSButton variant="secondary" size="sm" disabled={isBusy} onClick={() => void handleRejectProposal(proposal)}>
                        Reject
                      </NSButton>
                      <NSButton variant="primary" size="sm" disabled={isBusy} onClick={() => void handleApproveProposal(proposal)}>
                        Approve & Create
                      </NSButton>
                    </div>
                  </div>
                ))
              )}
            </div>
            {resolvedProposals.length > 0 && (
              <div className="space-y-2 border-t border-white/10 pt-3">
                <h4 className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  Proposal History
                </h4>
                {resolvedProposals.map((proposal) => (
                  <div key={proposal.id} className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-slate-300 truncate">{proposal.title}</span>
                    <span className={proposal.status === 'Approved' ? 'text-blue-200' : 'text-red-300'}>
                      {proposal.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
            {!requireApproval && (
              <p className="text-[10px] font-mono text-amber-200">
                Approval is still required for AI-generated task proposals.
              </p>
            )}
          </NSCard>

          <NSCard className="p-5 space-y-3">
            <h3 className="text-xs font-mono uppercase tracking-[0.18em] text-white flex items-center gap-2">
              <Clock size={14} className="text-blue-200" />
              Scheduled Reminders
            </h3>
            {reminders.length === 0 ? (
              <p className="text-xs text-slate-500">No reminders scheduled.</p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {reminders.map((reminder) => (
                  <div key={reminder.id} className="flex items-start justify-between gap-2 rounded-lg bg-black/45 border border-white/10 p-3">
                    <div className="min-w-0">
                      <div className="text-xs text-white truncate">{reminder.taskTitle}</div>
                      <div className="text-[10px] font-mono text-slate-400">
                        {formatDateTime(reminder.scheduledAt)} · {formatRecurrence(reminder.recurrence)}
                      </div>
                      <div className="text-[10px] font-mono text-slate-500">
                        {reminder.status} · {reminder.timeZone}
                      </div>
                    </div>
                    {reminder.status === 'pending' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleCancelReminder(reminder)}
                        className="text-[10px] font-mono text-slate-500 hover:text-red-300 disabled:opacity-40"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </NSCard>

          <NSCard className="p-5 space-y-3">
            <h3 className="text-xs font-mono uppercase tracking-[0.18em] text-white flex items-center gap-2">
              <History size={14} className="text-slate-400" />
              Reminder Notifications
            </h3>
            {notificationError && (
              <p role="alert" className="text-xs text-red-300">{notificationError}</p>
            )}
            {notifications.length === 0 ? (
              <p className="text-xs text-slate-500">No unacknowledged reminders.</p>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {notifications.map((notification) => (
                  <div key={notification.id} className="rounded-lg bg-blue-950/20 border border-blue-900/30 p-3 space-y-2">
                    <div className="text-xs text-white">{notification.message}</div>
                    <div className="text-[10px] font-mono text-slate-400">
                      {notification.taskTitle} · Scheduled {formatDateTime(notification.scheduledFor)}
                      {new Date(notification.deliveredAt).getTime() -
                        new Date(notification.scheduledFor).getTime() >
                        60000 && ' · Delivered late'}
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleAcknowledgeNotification(notification)}
                      className="text-[10px] font-mono text-blue-200 hover:text-white"
                    >
                      Acknowledge
                    </button>
                  </div>
                ))}
              </div>
            )}
          </NSCard>
        </aside>
      </div>

      <NSModal
        open={modalOpen}
        onClose={() => {
          if (!isBusy) setModalOpen(false);
        }}
        title={editingTask ? 'Edit Task' : 'Create New Task'}
        subtitle="Task Control"
      >
        <form onSubmit={(event) => void handleSaveTask(event)} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-mono text-slate-400">Task Title</span>
            <input
              type="text"
              required
              maxLength={160}
              value={formTitle}
              onChange={(event) => setFormTitle(event.target.value)}
              placeholder="e.g., Implement Express API routes"
              className="w-full px-3 py-2 rounded-md bg-black/60 border border-white/10 focus:border-white/35 text-xs text-white outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-mono text-slate-400">Description</span>
            <textarea
              rows={3}
              maxLength={2000}
              value={formDesc}
              onChange={(event) => setFormDesc(event.target.value)}
              placeholder="Task scope or notes..."
              className="w-full px-3 py-2 rounded-md bg-black/60 border border-white/10 focus:border-white/35 text-xs text-white outline-none"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-mono text-slate-400">Priority</span>
              <select value={formPriority} onChange={(event) => setFormPriority(event.target.value as TaskPriority)} className="w-full px-3 py-2 rounded-md bg-[#05070e] border border-white/10 text-xs text-white outline-none">
                {PRIORITIES.map((priority) => <option key={priority} value={priority}>{priority}</option>)}
              </select>
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-mono text-slate-400">Status</span>
              <select value={formStatus} onChange={(event) => setFormStatus(event.target.value as TaskStatus)} className="w-full px-3 py-2 rounded-md bg-[#05070e] border border-white/10 text-xs text-white outline-none">
                {STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-mono text-slate-400">Category</span>
              <select value={formCategory} onChange={(event) => setFormCategory(event.target.value as TaskCategory)} className="w-full px-3 py-2 rounded-md bg-[#05070e] border border-white/10 text-xs text-white outline-none">
                {CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}
              </select>
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-mono text-slate-400">Due Date</span>
              <input
                type="date"
                value={formDueDate}
                onChange={(event) => setFormDueDate(event.target.value)}
                className="w-full px-3 py-2 rounded-md bg-black/60 border border-white/10 text-xs text-white outline-none"
              />
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <NSButton variant="secondary" type="button" disabled={isBusy} onClick={() => setModalOpen(false)}>
              Cancel
            </NSButton>
            <NSButton variant="primary" type="submit" disabled={isBusy || !formTitle.trim()}>
              {isBusy ? 'Saving...' : editingTask ? 'Save Changes' : 'Create Task'}
            </NSButton>
          </div>
        </form>
      </NSModal>

      <NSModal
        open={Boolean(reminderTask)}
        onClose={() => {
          if (!isBusy) setReminderTask(null);
        }}
        title="Schedule Reminder"
        subtitle={reminderTask?.title || 'Task Control'}
      >
        <form onSubmit={(event) => void handleCreateReminder(event)} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-mono text-slate-400">Reminder Message</span>
            <input
              type="text"
              maxLength={500}
              value={reminderMessage}
              onChange={(event) => setReminderMessage(event.target.value)}
              className="w-full px-3 py-2 rounded-md bg-black/60 border border-white/10 text-xs text-white outline-none"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-mono text-slate-400">Date and Time (your local time)</span>
            <input
              type="datetime-local"
              required
              min={toLocalDateTimeValue(new Date())}
              value={reminderDateTime}
              onChange={(event) => setReminderDateTime(event.target.value)}
              className="w-full px-3 py-2 rounded-md bg-black/60 border border-white/10 text-xs text-white outline-none"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-mono text-slate-400">Repeat</span>
            <select
              value={reminderRecurrence}
              onChange={(event) => setReminderRecurrence(event.target.value as TaskRecurrence)}
              className="w-full px-3 py-2 rounded-md bg-[#05070e] border border-white/10 text-xs text-white outline-none"
            >
              {RECURRENCES.map((recurrence) => (
                <option key={recurrence} value={recurrence}>{formatRecurrence(recurrence)}</option>
              ))}
            </select>
          </label>
          <p className="text-[10px] font-mono text-slate-500">
            Time zone: {Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'}. Reminders are scheduled by the backend and remain stored if the app closes.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <NSButton variant="secondary" type="button" disabled={isBusy} onClick={() => setReminderTask(null)}>
              Cancel
            </NSButton>
            <NSButton variant="primary" type="submit" disabled={isBusy || !reminderDateTime}>
              {isBusy ? 'Scheduling...' : 'Schedule Reminder'}
            </NSButton>
          </div>
        </form>
      </NSModal>
    </div>
  );
}
