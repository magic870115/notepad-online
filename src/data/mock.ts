import type { FileNode, SpreadsheetData, WordContent, MarkdownContent } from '../types'

export const workspaceTree: FileNode[] = [
  {
    id: 'workspace',
    name: 'Acme Inc.',
    type: 'folder',
    expanded: true,
    children: [
      {
        id: 'product',
        name: 'Product',
        type: 'folder',
        expanded: true,
        children: [
          { id: 'roadmap', name: 'Roadmap', type: 'file', fileType: 'markdown' },
          { id: 'prd', name: 'PRD — Q3 Launch', type: 'file', fileType: 'word' },
          { id: 'metrics', name: 'Metrics', type: 'file', fileType: 'excel' },
          { id: 'scratchpad', name: 'Scratchpad Draft', type: 'file', fileType: 'text' },
        ],
      },
      {
        id: 'design',
        name: 'Design',
        type: 'folder',
        expanded: false,
        children: [
          { id: 'design-system', name: 'Design System', type: 'file', fileType: 'word' },
          { id: 'figma-notes', name: 'Figma Handoff Notes', type: 'file', fileType: 'markdown' },
          { id: 'research', name: 'User Research', type: 'file', fileType: 'excel' },
        ],
      },
      {
        id: 'engineering',
        name: 'Engineering',
        type: 'folder',
        expanded: false,
        children: [
          { id: 'architecture', name: 'Architecture Overview', type: 'file', fileType: 'markdown' },
          { id: 'api-spec', name: 'API Specification', type: 'file', fileType: 'word' },
          { id: 'release-notes', name: 'Release Notes Draft', type: 'file', fileType: 'text' },
          { id: 'sprint-planning', name: 'Sprint Planning', type: 'file', fileType: 'excel' },
        ],
      },
      {
        id: 'marketing',
        name: 'Marketing',
        type: 'folder',
        expanded: false,
        children: [
          { id: 'strategy', name: 'Go-to-Market Strategy', type: 'file', fileType: 'word' },
          { id: 'content-cal', name: 'Content Calendar', type: 'file', fileType: 'excel' },
        ],
      },
    ],
  },
]

export const roadmapContent: MarkdownContent = {
  source: `# Q3 2026 Product Roadmap

## 🎯 Strategic Priorities

Our north star metric remains **weekly active teams**. Every feature on this roadmap must demonstrably move that number.

---

## 📊 Core Schedule & Ownership

| Deliverable | Owner | Estimated Effort | Status |
| :--- | :--- | :--- | :--- |
| Real-time Collaboration Engine | Marcus Rivera | 4 Weeks | In Progress |
| Rich Text 2.0 (Slash Menu) | Sarah Chen | 3 Weeks | Planning |
| Database Migration Script | Yuki Tanaka | 2 Weeks | Done |
| Security & Permissions Audit | Priya Patel | 2 Weeks | Reviewing |

---

## 🛠️ Architecture Flow (Mermaid)

Below is the state synchronization flowchart for Nodepad workspace data:

\`\`\`mermaid
graph TD
    A[User Types Content] --> B{Offline?}
    B -- Yes --> C[Save to local IndexedDB Queue]
    B -- No --> D[Transmit WebSocket Message]
    D --> E[Yjs CRDT Conflict Resolution]
    E --> F[Push Updates to Collaborators]
    C --> G[Reconnected? Sync back to Server]
    G --> D
\`\`\`

---

## 💻 Tech Implementation Example

Here is a snippet showing how we model conflict-free sync inside our workspace:

\`\`\`javascript
// Conflict-Free Replicated Data Type (CRDT) Initialization
import * as Y from 'yjs'

export function initializeSyncSession(documentId) {
  const doc = new Y.Doc()
  const ytext = doc.getText(\`document-\${documentId}\`)
  
  // Observe changes locally and sync with other peers
  ytext.observe(event => {
    console.log('[Sync Engine] Local delta applied:', event.changes.delta)
  })
  
  return { doc, ytext }
}
\`\`\`

---

## Phase 1 — Foundation (Weeks 1–4)

### Real-time Collaboration Engine
- CRDT-based conflict resolution
- WebSocket presence sync
- Offline queue with retry logic

### Permission System v2
- Role-based access (Owner, Editor, Viewer, Guest)
- Token-gated sharing links
- Audit log for compliance

---

## Phase 2 — Editor Enhancements (Weeks 5–8)

### Rich Text 2.0
- @mentions with inline preview
- Slash command palette
- Drag-and-drop file embeds
- Table block with formula support

### Markdown Experience
- Live preview with scroll sync
- Mermaid diagram rendering
- Frontmatter editor panel

---

## Phase 3 — Platform (Weeks 9–12)

### Integrations
- Figma embed (live preview)
- Linear issue sync
- GitHub PR preview cards
- Slack notification channels

### Search & Discovery
- Full-text search with typo tolerance
- Semantic search (embeddings)
- Quick open (Cmd+K)

---

## 🚢 Ship Criteria
Every feature ships with:
- Unit + integration test coverage ≥80%
- Accessibility audit (WCAG 2.1 AA)
- Performance budget (LCP < 2.5s)
- Product spec doc reviewed by Design
`,
}

export const prdContent: WordContent = {
  title: 'Product Requirements Document — Q3 Launch',
  paragraphs: [
    'This document outlines the product requirements for the Q3 2026 launch of Nodepad 2.0. The goal of this release is to establish Nodepad as the default collaborative writing tool for technical teams, competing directly with Notion and Google Docs in the developer workflow space.',
    'The core thesis is that existing tools force a choice between structured collaboration (Notion) and fluid writing (Google Docs). Nodepad 2.0 eliminates this trade-off by introducing a unified block system that adapts to the user\'s context — structured when you need it, invisible when you don\'t.',
    'The target audience for this release includes engineering leads writing technical specs, product managers drafting PRDs, and designers documenting design systems. Each of these personas has distinct needs that converge on a single requirement: the tool should get out of the way.',
    'Success metrics for this release include a 40% increase in weekly active teams, a 25% reduction in time-to-first-document for new users, and a Net Promoter Score of at least 60 among our target developer audience. These metrics will be tracked via our Amplitude dashboard and reviewed weekly by the product team.',
  ],
}

export const metricsContent: SpreadsheetData = {
  headers: ['Metric', 'Q1', 'Q2', 'Q3 (Forecast)', 'YoY Growth', 'Status'],
  rows: [
    ['Weekly Active Teams', '1,240', '1,890', '2,500', '+52%', 'On Track'],
    ['DAU/MAU Ratio', '24%', '28%', '32%', '+8pp', 'On Track'],
    ['Avg. Session Duration', '18m', '22m', '25m', '+39%', 'At Risk'],
    ['NPS Score', '42', '48', '55', '+13pts', 'On Track'],
    ['Time to First Doc', '4.2m', '3.1m', '2.0m', '-52%', 'Behind'],
    ['MRR', '$48K', '$72K', '$110K', '+53%', 'On Track'],
    ['Churn Rate', '4.2%', '3.1%', '2.5%', '-1.7pp', 'On Track'],
    ['Support Tickets/Wk', '340', '280', '220', '-35%', 'On Track'],
    ['API Calls/Day', '2.1M', '3.4M', '5.2M', '+148%', 'On Track'],
    ['Team Workspaces', '890', '1,450', '2,100', '+136%', 'On Track'],
  ],
}

export const collaborators = [
  { id: 'u1', name: 'Sarah Chen', avatar: 'SC', color: '#6366f1' },
  { id: 'u2', name: 'Marcus Rivera', avatar: 'MR', color: '#0ea5e9' },
  { id: 'u3', name: 'Yuki Tanaka', avatar: 'YT', color: '#f59e0b' },
  { id: 'u4', name: 'Priya Patel', avatar: 'PP', color: '#10b981' },
]

export const recentFiles: FileNode[] = [
  { id: 'roadmap', name: 'Roadmap', type: 'file', fileType: 'markdown' },
  { id: 'prd', name: 'PRD — Q3 Launch', type: 'file', fileType: 'word' },
  { id: 'metrics', name: 'Metrics', type: 'file', fileType: 'excel' },
]

export const textMockContent = `Nodepad Plain Text Editor v2.0
=================================

This is a beautiful plain text document that supports:
- Fast loading and responsive native text editing
- Dynamic word, line, and character counts
- Visual themes integration (Slate, Crimson, Amber, Emerald, Midnight)
- Monospace typography perfect for technical notes, formatting code snippets, and logs

Start writing whatever you want here!
`
