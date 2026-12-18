import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Brain,
  Calendar,
  Edit3,
  Pin,
  Plus,
  Search,
  Tag,
  Trash2,
} from 'lucide-react';
import { Memory, MemoryCategory } from '../../types';
import { MEMORY_CATEGORIES, memoryService } from '../../services/memoryService';
import { NSButton, NSCard, NSModal, NSPageHeader } from '../shared/NightShieldUI';
import { listItemVariants } from '../../utils/motion';

interface MemoryViewProps {
  memories: Memory[];
  onMemoriesChange: (updated: Memory[]) => void;
  onLogActivity: (title: string, category: string) => void;
}

export default function MemoryView({
  memories,
  onMemoriesChange,
  onLogActivity,
}: MemoryViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | 'Pinned' | MemoryCategory>('All');
  const [selectedId, setSelectedId] = useState<string | null>(memories[0]?.id || null);

  // Modal state for Add / Edit
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMemory, setEditingMemory] = useState<Memory | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formCategory, setFormCategory] = useState<MemoryCategory>('Personal Preferences');
  const [formTags, setFormTags] = useState('');
  const [formPinned, setFormPinned] = useState(false);

  const filteredMemories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return memories
      .filter((m) => {
        if (categoryFilter === 'Pinned' && !m.pinned) return false;
        if (
          categoryFilter !== 'All' &&
          categoryFilter !== 'Pinned' &&
          m.category !== categoryFilter
        ) {
          return false;
        }
        if (!q) return true;
        return (
          m.title.toLowerCase().includes(q) ||
          m.description.toLowerCase().includes(q) ||
          m.tags.some((t) => t.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => Number(b.pinned) - Number(a.pinned));
  }, [memories, searchQuery, categoryFilter]);

  const selectedMemory = useMemo(
    () => memories.find((m) => m.id === selectedId) || filteredMemories[0] || null,
    [memories, selectedId, filteredMemories]
  );

  const openAddModal = () => {
    setEditingMemory(null);
    setFormTitle('');
    setFormDesc('');
    setFormCategory('Personal Preferences');
    setFormTags('');
    setFormPinned(false);
    setModalOpen(true);
  };

  const openEditModal = (memory: Memory) => {
    setEditingMemory(memory);
    setFormTitle(memory.title);
    setFormDesc(memory.description);
    setFormCategory(memory.category);
    setFormTags(memory.tags.join(', '));
    setFormPinned(memory.pinned);
    setModalOpen(true);
  };

  const handleSaveModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formDesc.trim()) return;
    const tags = formTags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    if (editingMemory) {
      const updated = memoryService.updateMemory(editingMemory.id, {
        title: formTitle.trim(),
        description: formDesc.trim(),
        category: formCategory,
        tags,
        pinned: formPinned,
      });
      onMemoriesChange(updated);
      onLogActivity(`Updated memory: ${formTitle.trim()}`, 'Memory Vault');
    } else {
      const updated = memoryService.createMemory({
        title: formTitle.trim(),
        description: formDesc.trim(),
        category: formCategory,
        tags,
        pinned: formPinned,
      });
      onMemoriesChange(updated);
      setSelectedId(updated[0].id);
      onLogActivity(`Saved memory: ${formTitle.trim()}`, 'Memory Vault');
    }
    setModalOpen(false);
  };

  const handleDelete = (id: string) => {
    const target = memories.find((m) => m.id === id);
    const updated = memoryService.deleteMemory(id);
    onMemoriesChange(updated);
    if (selectedId === id) {
      setSelectedId(updated[0]?.id || null);
    }
    if (target) {
      onLogActivity(`Deleted memory: ${target.title}`, 'Memory Vault');
    }
  };

  const handleTogglePin = (id: string) => {
    const updated = memoryService.togglePin(id);
    onMemoriesChange(updated);
  };

  return (
    <div className="space-y-6">
      <NSPageHeader
        title="Memory Vault"
        subtitle="Persistent personal context and pinned preferences stored locally."
        action={
          <NSButton variant="primary" size="sm" onClick={openAddModal}>
            <Plus size={14} />
            <span>Add Memory</span>
          </NSButton>
        }
      />

      {/* Search & Category Filter */}
      <NSCard className="p-4 space-y-3">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search memories by title, description, or tags..."
            className="w-full pl-9 pr-3 py-2.5 rounded-md bg-black/50 border border-white/10 focus:border-white/35 text-xs text-white placeholder-slate-500 outline-none transition-colors"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['All', 'Pinned', ...MEMORY_CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-md text-[11px] font-mono tracking-wide transition-colors cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-white/10 text-white border border-white/30'
                  : 'bg-black/40 text-slate-400 border border-white/10 hover:text-white hover:border-white/20'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </NSCard>

      {/* Main Split: List + Detail Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 space-y-2.5">
          {filteredMemories.length === 0 ? (
            <NSCard className="p-10 text-center space-y-3">
              <Brain size={24} className="mx-auto text-slate-500" />
              <p className="text-sm text-slate-400">No memories match your current filters.</p>
              <NSButton variant="secondary" size="sm" onClick={openAddModal}>
                Create New Memory
              </NSButton>
            </NSCard>
          ) : (
            filteredMemories.map((mem, idx) => {
              const isSelected = selectedMemory?.id === mem.id;
              return (
                <motion.div
                  key={mem.id}
                  variants={listItemVariants}
                  initial="initial"
                  animate="animate"
                  transition={{ delay: Math.min(idx * 0.03, 0.18) }}
                  onClick={() => setSelectedId(mem.id)}
                  className={`p-4 rounded-xl backdrop-blur-lg border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-white/[0.08] border-white/30 shadow-[0_0_30px_rgba(255,255,255,0.06)]'
                      : 'bg-black/60 border-white/10 hover:border-white/25 hover:bg-black/70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        {mem.pinned && <Pin size={12} className="text-blue-300 shrink-0" />}
                        <h3 className="text-sm font-semibold text-white truncate">{mem.title}</h3>
                      </div>
                      <p className="text-xs text-slate-400 line-clamp-2">{mem.description}</p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleTogglePin(mem.id);
                        }}
                        className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                          mem.pinned
                            ? 'text-blue-200 bg-white/10'
                            : 'text-slate-500 hover:text-white'
                        }`}
                        title={mem.pinned ? 'Unpin memory' : 'Pin memory'}
                      >
                        <Pin size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditModal(mem);
                        }}
                        className="p-1.5 rounded-md text-slate-500 hover:text-white cursor-pointer"
                        title="Edit memory"
                      >
                        <Edit3 size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(mem.id);
                        }}
                        className="p-1.5 rounded-md text-slate-500 hover:text-red-400 cursor-pointer"
                        title="Delete memory"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-500">
                    <span className="text-blue-200">{mem.category}</span>
                    <span className="tabular-nums">Updated {mem.updatedAt}</span>
                  </div>
                </motion.div>
              );
            })
          )}
        </section>

        {/* Detail Panel */}
        <aside className="lg:col-span-5">
          {selectedMemory ? (
            <NSCard className="p-5 space-y-5 sticky top-20">
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-white/10">
                <div className="space-y-1 min-w-0">
                  <div className="text-[11px] font-mono text-blue-200 uppercase tracking-wider">
                    {selectedMemory.category}
                  </div>
                  <h3 className="text-lg font-semibold text-white break-words">
                    {selectedMemory.title}
                  </h3>
                </div>
                <NSButton
                  variant="secondary"
                  size="sm"
                  onClick={() => openEditModal(selectedMemory)}
                >
                  <Edit3 size={12} />
                  <span>Edit</span>
                </NSButton>
              </div>

              <div className="space-y-2">
                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  Description
                </div>
                <p className="text-sm text-slate-200 leading-relaxed">
                  {selectedMemory.description}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="p-3 rounded-lg bg-black/50 border border-white/10 space-y-1">
                  <div className="text-[11px] font-mono text-slate-500 flex items-center gap-1">
                    <Calendar size={11} /> Created
                  </div>
                  <div className="text-xs font-mono text-white tabular-nums">
                    {selectedMemory.createdAt}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-black/50 border border-white/10 space-y-1">
                  <div className="text-[11px] font-mono text-slate-500 flex items-center gap-1">
                    <Calendar size={11} /> Last Updated
                  </div>
                  <div className="text-xs font-mono text-white tabular-nums">
                    {selectedMemory.updatedAt}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Tag size={12} /> Tags
                </div>
                <div className="flex flex-wrap gap-2">
                  {selectedMemory.tags.length > 0 ? (
                    selectedMemory.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2.5 py-1 rounded-md bg-black/50 border border-white/10 text-[11px] font-mono text-slate-300"
                      >
                        #{tag}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-500">No tags assigned.</span>
                  )}
                </div>
              </div>
            </NSCard>
          ) : (
            <NSCard className="p-8 text-center text-xs font-mono text-slate-500">
              Select a memory record to inspect its details.
            </NSCard>
          )}
        </aside>
      </div>

      {/* Add / Edit Memory Modal */}
      <NSModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingMemory ? 'Edit Memory Record' : 'Add New Memory'}
        subtitle="Memory Vault"
      >
        <form onSubmit={handleSaveModal} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-mono text-slate-400">Title</span>
            <input
              type="text"
              required
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              placeholder="e.g., Preferred API Design Convention"
              className="w-full px-3 py-2 rounded-md bg-black/60 border border-white/10 focus:border-white/35 text-xs text-white placeholder-slate-500 outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-mono text-slate-400">Category</span>
            <select
              value={formCategory}
              onChange={(e) => setFormCategory(e.target.value as MemoryCategory)}
              className="w-full px-3 py-2 rounded-md bg-[#05070e] border border-white/10 focus:border-white/35 text-xs text-white outline-none"
            >
              {MEMORY_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-mono text-slate-400">Description</span>
            <textarea
              rows={4}
              required
              value={formDesc}
              onChange={(e) => setFormDesc(e.target.value)}
              placeholder="Detailed fact, preference, or insight..."
              className="w-full px-3 py-2 rounded-md bg-black/60 border border-white/10 focus:border-white/35 text-xs text-white placeholder-slate-500 outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-mono text-slate-400">Tags (comma-separated)</span>
            <input
              type="text"
              value={formTags}
              onChange={(e) => setFormTags(e.target.value)}
              placeholder="architecture, preferences, sprint"
              className="w-full px-3 py-2 rounded-md bg-black/60 border border-white/10 focus:border-white/35 text-xs text-white placeholder-slate-500 outline-none"
            />
          </label>

          <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={formPinned}
              onChange={(e) => setFormPinned(e.target.checked)}
              className="accent-white"
            />
            <span>Pin as important memory</span>
          </label>

          <div className="pt-2 flex items-center justify-end gap-2">
            <NSButton type="button" variant="secondary" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </NSButton>
            <NSButton type="submit" variant="primary" size="sm">
              {editingMemory ? 'Save Changes' : 'Save Memory'}
            </NSButton>
          </div>
        </form>
      </NSModal>
    </div>
  );
}
