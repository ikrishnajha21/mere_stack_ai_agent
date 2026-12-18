import { Conversation, ConversationCategory, Message, MessageAttachment } from '../types';
import { readStorage, writeStorage } from './storage';

const STORAGE_KEY = 'darkyn_conversations_v1';

const nowTime = () =>
  new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const SEED_CONVERSATIONS: Conversation[] = [
  {
    id: 'conv_arch_01',
    title: 'Distributed Memory Architecture Plan',
    category: 'Engineering',
    updatedAt: 'Today · 19:42',
    preview: 'Hybrid vector + structured metadata schema for long-term recall.',
    messages: [
      {
        id: 'msg_101',
        conversationId: 'conv_arch_01',
        role: 'user',
        content: 'Outline a clean architecture for long-term personal memory retrieval before we wire MongoDB.',
        timestamp: '19:40',
      },
      {
        id: 'msg_102',
        conversationId: 'conv_arch_01',
        role: 'assistant',
        content: `### Long-Term Memory Pipeline (Prototype Specification)

To keep recall fast and auditable, separate memory storage into **three structured tiers**:

1. **Working Context** — Active conversation turns held in session state.
2. **Structured Vault Records** — Explicit user preferences, project facts, and pinned notes indexed by category and tags.
3. **Semantic Retrieval Layer** — Vector embeddings paired with recency decay scoring for natural recall.

\`\`\`typescript
interface MemoryRecord {
  id: string;
  category: 'Personal Preferences' | 'Projects' | 'Important Notes';
  summary: string;
  confidence: number;
  pinned: boolean;
}
\`\`\`

- Keep write operations **explicit or confirmation-gated** so noisy chat turns never pollute core memory.
- In this frontend prototype, records live in \`memoryService\` and persist to \`localStorage\`.`,
        timestamp: '19:42',
        feedback: 'up',
      },
    ],
  },
  {
    id: 'conv_brief_02',
    title: 'Q3 Security & Reading Synthesis',
    category: 'Research',
    updatedAt: 'Yesterday · 21:15',
    preview: 'Key takeaways from zero-trust personal compute notes.',
    messages: [
      {
        id: 'msg_201',
        conversationId: 'conv_brief_02',
        role: 'user',
        content: 'Summarize the core principles from my recent privacy notes.',
        timestamp: '21:13',
      },
      {
        id: 'msg_202',
        conversationId: 'conv_brief_02',
        role: 'assistant',
        content: `### Privacy & Permission Principles

- **Explicit Action Gating**: Any autonomous task touching files, external endpoints, or schedules must pause for operator approval.
- **Data Minimization**: Store only distilled insights in the Memory Vault rather than raw transcripts.
- **Auditable Trail**: Every approved action records a timestamp, target, and operator confirmation status.`,
        timestamp: '21:15',
        feedback: null,
      },
    ],
  },
  {
    id: 'conv_plan_03',
    title: 'Weekly Deep Work Sprint Schedule',
    category: 'Planning',
    updatedAt: 'Dec 15 · 09:30',
    preview: 'Time-blocked focus sessions and priority review checklist.',
    messages: [
      {
        id: 'msg_301',
        conversationId: 'conv_plan_03',
        role: 'user',
        content: 'Help me structure my deep-work blocks around architecture reviews.',
        timestamp: '09:28',
      },
      {
        id: 'msg_302',
        conversationId: 'conv_plan_03',
        role: 'assistant',
        content: `### Deep-Work Cadence

1. **08:30 – 11:00**: Uninterrupted systems design & TypeScript implementation.
2. **13:30 – 15:00**: Document review and knowledge indexing.
3. **17:00 – 17:30**: Task triage and next-day action queue approval.`,
        timestamp: '09:30',
        feedback: null,
      },
    ],
  },
];

function generateSimulatedResponse(prompt: string, attachments?: MessageAttachment[]): string {
  const lower = prompt.toLowerCase();

  if (attachments && attachments.length > 0) {
    const names = attachments.map((a) => `\`${a.name}\``).join(', ');
    return `### Attachment Inspection (Simulated Frontend Preview)

I received ${names} in the current workspace session.

- **Status**: Queued for local preview (backend document parsing is not connected yet).
- **Recommended Next Step**: Upload permanent reference files inside **Knowledge Base** to simulate indexing and structured Q&A.
- **Key Observation**: Once the Node.js + Express backend is connected, this payload will route directly into the extraction pipeline.`;
  }

  if (lower.includes('technical concept') || lower.includes('explain') || lower.includes('event loop') || lower.includes('zero-trust')) {
    return `### Technical Breakdown: Zero-Trust Agent Execution

A **Zero-Trust AI Agent** treats every model-generated tool call as untrusted until validated against explicit policy boundaries:

1. **Intent Parsing**: The assistant converts natural language into a typed action proposal (\`AIAction\`).
2. **Scope Verification**: Target resource, blast radius, and reversibility are evaluated before display.
3. **Human-in-the-Loop Gate**: Elevated operations require explicit operator confirmation.

\`\`\`typescript
export async function executeApprovedAction(actionId: string, approvedByOperator: boolean) {
  if (!approvedByOperator) {
    return { status: 'Cancelled', reason: 'Operator declined execution' };
  }
  return { status: 'Approved & Executed', actionId, executedAt: new Date().toISOString() };
}
\`\`\`

> Simulated intelligence response — connect an LLM endpoint in the backend phase for live reasoning.`;
  }

  if (lower.includes('document') || lower.includes('pdf') || lower.includes('analyze')) {
    return `### Document Analysis Workflow

To inspect a personal document in this frontend prototype:

- Open **Knowledge Base** from the left navigation rail.
- Drop a PDF, Markdown, or text file into the ingestion zone to simulate the \`Uploaded → Processing → Indexed\` lifecycle.
- Select any indexed entry to open the preview panel and run guided questions like **Summarize**, **Extract Key Concepts**, or **Identify Risks**.`;
  }

  if (lower.includes('search') || lower.includes('online') || lower.includes('web')) {
    return `### Web Intelligence Briefing (Simulated)

Live internet search is currently disabled in this frontend-only stage, but I can walk you through our structured research pipeline in **Web Intelligence**:

- **Query Formulation**: Translates your question into targeted topic queries.
- **Source Triage**: Displays sample verified articles with publication dates and relevance scores.
- **Research Mode**: Synthesizes findings into a persistent Research Brief with citations.`;
  }

  if (lower.includes('task') || lower.includes('organize') || lower.includes('schedule')) {
    return `### Task Organization Plan

Here is a prioritized breakdown you can mirror inside **Task Control**:

1. **Critical Priority**: Finalize API contract interfaces for \`chatService\` and \`memoryService\`.
2. **High Priority**: Audit voice command permissions and fallback states.
3. **Scheduled**: Review indexed knowledge documents every Friday at 17:00.

- Tip: You can also approve or decline proposed AI actions inside the **AI Action Centre** panel in Task Control.`;
  }

  if (lower.includes('summarize') || lower.includes('previous conversation')) {
    return `### Summary of Recent Sessions

Across your stored workspace threads:

- **Distributed Memory Architecture Plan**: Defined a 3-tier memory model separating working context, structured vault records, and semantic recall.
- **Q3 Security & Reading Synthesis**: Established explicit action gating and minimal data retention rules.
- **Weekly Deep Work Sprint Schedule**: Structured daily morning engineering blocks and afternoon triage windows.`;
  }

  if (lower.includes('program') || lower.includes('code') || lower.includes('typescript') || lower.includes('react')) {
    return `### Engineering Guidance: Clean Service Abstraction

Keep UI components decoupled from transport details by routing every operation through typed service interfaces:

\`\`\`typescript
export interface ChatService {
  listConversations(): Promise<Conversation[]>;
  sendMessage(conversationId: string, content: string): Promise<Message>;
}
\`\`\`

- Swapping this mock \`chatService\` for an Express + MongoDB REST/SSE client later requires **zero changes** inside your React views.`;
  }

  return `### DARKYN Simulated Response

I processed your prompt: *"${prompt.slice(0, 120)}${prompt.length > 120 ? '...' : ''}"*

- **Mode**: Frontend Prototype Simulation (no external LLM calls active).
- **Recommended Modules**:
  - Use **Memory Vault** to store persistent preferences or project context.
  - Use **Task Control** to queue and approve structured follow-up actions.
  - Use **Voice Command** for hands-free browser speech capture.`;
}

export const chatService = {
  listConversations(): Conversation[] {
    return readStorage<Conversation[]>(STORAGE_KEY, SEED_CONVERSATIONS);
  },

  saveConversations(conversations: Conversation[]): void {
    writeStorage(STORAGE_KEY, conversations);
  },

  createConversation(category: ConversationCategory = 'General', title = 'New Intelligence Session'): Conversation {
    const conv: Conversation = {
      id: `conv_${Date.now()}`,
      title,
      category,
      updatedAt: `Today · ${nowTime()}`,
      preview: 'Session initialized — awaiting operator prompt.',
      messages: [],
    };
    const existing = this.listConversations();
    const updated = [conv, ...existing];
    this.saveConversations(updated);
    return conv;
  },

  deleteConversation(id: string): Conversation[] {
    const updated = this.listConversations().filter((c) => c.id !== id);
    this.saveConversations(updated);
    return updated;
  },

  clearConversationMessages(id: string): Conversation[] {
    const updated = this.listConversations().map((c) =>
      c.id === id
        ? {
            ...c,
            messages: [],
            preview: 'Conversation cleared.',
            updatedAt: `Today · ${nowTime()}`,
          }
        : c
    );
    this.saveConversations(updated);
    return updated;
  },

  buildUserMessage(conversationId: string, content: string, attachments?: MessageAttachment[]): Message {
    return {
      id: `msg_${Date.now()}_u`,
      conversationId,
      role: 'user',
      content,
      timestamp: nowTime(),
      attachments,
    };
  },

  buildAssistantMessage(conversationId: string, prompt: string, attachments?: MessageAttachment[]): Message {
    return {
      id: `msg_${Date.now()}_a`,
      conversationId,
      role: 'assistant',
      content: generateSimulatedResponse(prompt, attachments),
      timestamp: nowTime(),
      feedback: null,
    };
  },

  setMessageFeedback(conversationId: string, messageId: string, feedback: 'up' | 'down' | null): Conversation[] {
    const updated = this.listConversations().map((conv) => {
      if (conv.id !== conversationId) return conv;
      return {
        ...conv,
        messages: conv.messages.map((m) => (m.id === messageId ? { ...m, feedback } : m)),
      };
    });
    this.saveConversations(updated);
    return updated;
  },
};
