import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  History,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import {
  AIAction,
  ActionHistoryItem,
  NavSection,
  Task,
  TaskCategory,
  TaskPriority,
  TaskStatus,
} from '../../types';
import { taskService } from '../../services/taskService';
import { NSButton, NSCard, NSModal, NSPageHeader } from '../shared/NightShieldUI';
import { listItemVariants } from '../../utils/motion';

interface TaskControlViewProps {
  assistantName: string;
  tasks: Task[];
  onTasksChange: (updated: Task[]) => void;
  requireApproval: boolean;
  onNavigate: (nav: NavSection) => void;
  onLogActivity: (title: string, category: string) => void;
}

const PRIORITIES: TaskPriority[] = ['Low', 'Medium', 'High', 'Critical'];
const STATUSES: TaskStatus[] = ['Pending', 'Scheduled', 'Completed'];
const CATEGORIES: TaskCategory[] = ['Intelligence', 'Engineering', 'Personal', 'System'];

const PRIORITY_TEXT: Record<TaskPriority, string> = {
  Low: 'text-slate-400',
  Medium: 'text-slate-200',
  High: 'text-blue-200',
  Critical: 'text-red-400',
};

export default function TaskControlView({
  assistantName,
  tasks,
  onTasksChange,
  requireApproval,
  onNavigate,
  onLogActivity,
}: TaskControlViewProps) {
  const [actions, setActions] = useState<AIAction[]>(() => taskService.listProposedActions());
  const [history, setHistory] = useState<ActionHistoryItem[]>(() =>
    taskService.listActionHistory()
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | TaskStatus>('All');
  const [priorityFilter, setPriorityFilter] = useState<'All' | TaskPriority>('All');

  // Task Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formPriority, setFormPriority] = useState<TaskPriority>('Medium');
  const [formStatus, setFormStatus] = useState<TaskStatus>('Pending');
  const [formCategory, setFormCategory] = useState<TaskCategory>('Engineering');
  const [formDueDate, setFormDueDate] = useState('2026-12-20');

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((t) => {
      if (statusFilter !== 'All' && t.status !== statusFilter) return false;
      if (priorityFilter !== 'All' && t.priority !== priorityFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
      );
    });
  }, [tasks, searchQuery, statusFilter, priorityFilter]);

  const openCreateModal = () => {
    setEditingTask(null);
    setFormTitle('');
    setFormDesc('');
    setFormPriority('Medium');
    setFormStatus('Pending');
    setFormCategory('Engineering');
    setFormDueDate(new Date().toISOString().slice(0, 10));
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
    setModalOpen(true);
  };

  const handleSaveTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;

    if (editingTask) {
      const updated = taskService.updateTask(editingTask.id, {
        title: formTitle.trim(),
        description: formDesc.trim(),
        priority: formPriority,
        status: formStatus,
        category: formCategory,
        dueDate: formDueDate,
      });
      onTasksChange(updated);
      onLogActivity(`Updated task: ${formTitle.trim()}`, 'Task Control');
    } else {
      const updated = taskService.createTask({
        title: formTitle.trim(),
        description: formDesc.trim(),
        priority: formPriority,
        status: formStatus,
        category: formCategory,
        dueDate: formDueDate,
      });
      onTasksChange(updated);
      onLogActivity(`Created task: ${formTitle.trim()}`, 'Task Control');
    }
    setModalOpen(false);
  };

  const handleResolveAction = (action: AIAction, approved: boolean) => {
    const res = taskService.resolveAction(action.id, approved);
    setActions(res.actions);
    setHistory(res.history);
    onLogActivity(
      approved
        ? `Approved AI action: ${action.requestedAction}`
        : `Cancelled AI action: ${action.requestedAction}`,
      'Task Control'
    );

    if (approved && action.targetNav) {
      window.setTimeout(() => {
        onNavigate(action.targetNav!);
      }, 650);
    }
  };

  const handleResetDemoActions = () => {
    setActions(taskService.resetDemoActions());
  };

  return (
    <div className="space-y-6">
      <NSPageHeader
        title="Task Control"
        subtitle={
          requireApproval
            ? 'Manage tasks and approve proposed assistant actions.'
            : 'Manage tasks and review assistant action queue.'
        }
        action={
          <NSButton variant="primary" size="sm" onClick={openCreateModal}>
            <Plus size={14} />
            <span>Create Task</span>
          </NSButton>
        }
      />

      {/* Main Split: Task Manager & AI Action Centre */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left: Task Manager */}
        <section className="xl:col-span-7 space-y-4">
          <NSCard className="p-4">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tasks..."
                  className="w-full pl-9 pr-3 py-2 rounded-md bg-black/60 border border-white/10 focus:border-white/35 text-xs text-white placeholder-slate-500 outline-none"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'All' | TaskStatus)}
                className="px-3 py-2 rounded-md bg-[#05070e] border border-white/10 text-xs text-white outline-none"
              >
                <option value="All">All Statuses</option>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>

              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value as 'All' | TaskPriority)}
                className="px-3 py-2 rounded-md bg-[#05070e] border border-white/10 text-xs text-white outline-none"
              >
                <option value="All">All Priorities</option>
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </NSCard>

          <div className="space-y-2.5">
            {filteredTasks.length === 0 ? (
              <NSCard className="p-8 text-center text-xs font-mono text-slate-500">
                No tasks match your current filters.
              </NSCard>
            ) : (
              filteredTasks.map((task, idx) => {
                const isDone = task.status === 'Completed';
                return (
                  <motion.div
                    key={task.id}
                    variants={listItemVariants}
                    initial="initial"
                    animate="animate"
                    transition={{ delay: Math.min(idx * 0.03, 0.18) }}
                    className="p-4 rounded-xl bg-black/60 backdrop-blur-lg border border-white/10 hover:border-white/25 transition-all flex items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => {
                          const updated = taskService.toggleTaskStatus(task.id);
                          onTasksChange(updated);
                          onLogActivity(
                            `${isDone ? 'Reopened' : 'Completed'} task: ${task.title}`,
                            'Task Control'
                          );
                        }}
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
                        <div
                          className={`text-sm font-medium ${
                            isDone ? 'line-through text-slate-500' : 'text-white'
                          }`}
                        >
                          {task.title}
                        </div>
                        {task.description && (
                          <p className="text-xs text-slate-400 leading-relaxed">
                            {task.description}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-mono pt-1">
                          <span className={PRIORITY_TEXT[task.priority]}>{task.priority}</span>
                          <span className="text-slate-600">·</span>
                          <span className="text-slate-400">{task.category}</span>
                          <span className="text-slate-600">·</span>
                          <span className="text-slate-500 tabular-nums">Due {task.dueDate}</span>
                          <span className="text-slate-600">·</span>
                          <span className="text-blue-200">{task.status}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(task)}
                        className="p-1.5 rounded-md text-slate-500 hover:text-white cursor-pointer"
                        title="Edit task"
                      >
                        <Edit3 size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onTasksChange(taskService.deleteTask(task.id));
                          onLogActivity(`Deleted task: ${task.title}`, 'Task Control');
                        }}
                        className="p-1.5 rounded-md text-slate-500 hover:text-red-400 cursor-pointer"
                        title="Delete task"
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

        {/* Right: AI Action Centre & Activity History */}
        <aside className="xl:col-span-5 space-y-6">
          <NSCard className="p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldAlert size={15} className="text-blue-200" />
                <h3 className="text-xs font-mono uppercase tracking-[0.18em] text-white">
                  AI Action Queue
                </h3>
              </div>
              <button
                type="button"
                onClick={handleResetDemoActions}
                className="text-[11px] font-mono text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw size={11} />
                <span>Reset</span>
              </button>
            </div>

            <div className="space-y-3">
              {actions.map((act) => {
                const pending = act.status === 'Awaiting Approval';
                return (
                  <div
                    key={act.id}
                    className="p-4 rounded-lg bg-black/55 border border-white/10 space-y-3"
                  >
                    <div className="space-y-1 text-xs">
                      <div className="text-slate-500 font-mono">"{act.userRequest}"</div>
                      <div className="text-blue-200">
                        {assistantName || 'DARKYN'}: "{act.assistantProposal}"
                      </div>
                    </div>

                    <div className="p-3 rounded-md bg-black/60 border border-white/10 space-y-1 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-white">{act.requestedAction}</span>
                        <span className="text-[10px] font-mono text-slate-400">
                          {act.riskLevel} Risk
                        </span>
                      </div>
                      <p className="text-slate-400">{act.description}</p>
                      <div className="text-[11px] font-mono text-slate-500">
                        Target: {act.target}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span
                        className={`text-[11px] font-mono flex items-center gap-1 ${
                          act.status === 'Approved & Executed'
                            ? 'text-white'
                            : act.status === 'Cancelled'
                            ? 'text-red-400'
                            : 'text-blue-200'
                        }`}
                      >
                        {act.status === 'Approved & Executed' && <CheckCircle2 size={12} />}
                        {act.status === 'Awaiting Approval' && <Clock size={12} />}
                        {act.status}
                      </span>

                      {pending && (
                        <div className="flex items-center gap-2">
                          <NSButton
                            variant="secondary"
                            size="sm"
                            onClick={() => handleResolveAction(act, false)}
                          >
                            Cancel
                          </NSButton>
                          <NSButton
                            variant="primary"
                            size="sm"
                            onClick={() => handleResolveAction(act, true)}
                          >
                            Approve
                          </NSButton>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </NSCard>

          <NSCard className="p-5 space-y-3">
            <h3 className="text-xs font-mono uppercase tracking-[0.18em] text-white flex items-center gap-2">
              <History size={14} className="text-slate-400" />
              Action History
            </h3>

            <div className="divide-y divide-white/10 max-h-60 overflow-y-auto">
              {history.map((item) => (
                <div key={item.id} className="py-2.5 space-y-0.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-white truncate">{item.actionName}</span>
                    <span
                      className={`font-mono text-[11px] shrink-0 ${
                        item.status === 'Executed' ? 'text-blue-200' : 'text-red-400'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono">
                    <span>{item.approvalState}</span>
                    <span>{item.timestamp}</span>
                  </div>
                </div>
              ))}
            </div>
          </NSCard>
        </aside>
      </div>

      {/* Create / Edit Task Modal */}
      <NSModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTask ? 'Edit Task' : 'Create New Task'}
        subtitle="Task Control"
      >
        <form onSubmit={handleSaveTask} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-mono text-slate-400">Task Title</span>
            <input
              type="text"
              required
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              placeholder="e.g., Implement Express API routes"
              className="w-full px-3 py-2 rounded-md bg-black/60 border border-white/10 focus:border-white/35 text-xs text-white outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-mono text-slate-400">Description</span>
            <textarea
              rows={3}
              value={formDesc}
              onChange={(e) => setFormDesc(e.target.value)}
              placeholder="Task scope or notes..."
              className="w-full px-3 py-2 rounded-md bg-black/60 border border-white/10 focus:border-white/35 text-xs text-white outline-none"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-mono text-slate-400">Priority</span>
              <select
                value={formPriority}
                onChange={(e) => setFormPriority(e.target.value as TaskPriority)}
                className="w-full px-3 py-2 rounded-md bg-[#05070e] border border-white/10 text-xs text-white outline-none"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-mono text-slate-400">Status</span>
              <select
                value={formStatus}
                onChange={(e) => setFormStatus(e.target.value as TaskStatus)}
                className="w-full px-3 py-2 rounded-md bg-[#05070e] border border-white/10 text-xs text-white outline-none"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-mono text-slate-400">Category</span>
              <select
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value as TaskCategory)}
                className="w-full px-3 py-2 rounded-md bg-[#05070e] border border-white/10 text-xs text-white outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-mono text-slate-400">Due Date</span>
              <input
                type="date"
                value={formDueDate}
                onChange={(e) => setFormDueDate(e.target.value)}
                className="w-full px-3 py-2 rounded-md bg-black/60 border border-white/10 text-xs text-white outline-none"
              />
            </label>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <NSButton type="button" variant="secondary" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </NSButton>
            <NSButton type="submit" variant="primary" size="sm">
              {editingTask ? 'Save Task' : 'Create Task'}
            </NSButton>
          </div>
        </form>
      </NSModal>
    </div>
  );
}
