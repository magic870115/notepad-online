export type FileType = 'markdown' | 'word' | 'excel' | 'text'

export type EditorMode = 'edit' | 'preview'

export interface FileNode {
  id: string
  name: string
  type: 'folder' | 'file'
  fileType?: FileType
  children?: FileNode[]
  expanded?: boolean
  createdAt?: string
  updatedAt?: string
  ownerName?: string
  sortOrder?: number
}

export type TreeDropPosition = 'inside' | 'before' | 'after'

export interface Collaborator {
  id: string
  name: string
  avatar: string
  color: string
}

export interface SpreadsheetData {
  headers: string[]
  rows: string[][]
}

export interface WordContent {
  title: string
  paragraphs: string[]
}

export interface MarkdownContent {
  source: string
}

export type DocumentContent =
  | { type: 'markdown'; content: MarkdownContent }
  | { type: 'word'; content: WordContent }
  | { type: 'excel'; content: SpreadsheetData }
  | { type: 'text'; content: string }

export interface ActiveDocument {
  node: FileNode
  content: DocumentContent
}
