import type { TranslationKey } from './zh'

export const en: Record<TranslationKey, string> = {
  // Sidebar
  'sidebar.workspace': 'Workspace',
  'sidebar.newFolder': 'New Folder',
  'sidebar.newFile': 'New Note',
  'sidebar.rename': 'Rename',
  'sidebar.delete': 'Delete',
  'sidebar.share': 'Share',

  // TopBar
  'topbar.search': 'Quick search...',
  'topbar.share': 'Share',
  'topbar.export': 'Export',

  // Editor
  'editor.selectFile': 'Select a file to start editing',
  'editor.words': 'Words',
  'editor.readingTime': 'Reading time',
  'editor.lastEdited': 'Last edited by',

  // Word Editor
  'word.footer': 'Nodepad Editor v2.0',

  // Excel Editor
  'excel.rows': 'rows',
  'excel.columns': 'columns',
  'excel.sheet': 'Sheet',
  'excel.formulaPlaceholder': 'Enter value or formula...',

  // Markdown Editor
  'md.edit': 'Edit',
  'md.preview': 'Preview',
  'md.source': 'Source',
  'md.scrollSync': 'Scroll sync',
  'md.placeholder': 'Write markdown...',

  // Sync
  'sync.synced': 'Synced',
  'sync.syncing': 'Syncing...',

  // Auth
  'auth.signIn': 'Sign In',
  'auth.signUp': 'Sign Up',
  'auth.email': 'Email',
  'auth.password': 'Password',
  'auth.name': 'Name',
  'auth.signInButton': 'Sign In',
  'auth.signUpButton': 'Create Account',
  'auth.noAccount': "Don't have an account?",
  'auth.hasAccount': 'Already have an account?',
  'auth.errorEmail': 'Please enter a valid email',
  'auth.errorPassword': 'Password must be at least 6 characters',
  'auth.errorName': 'Please enter your name',
  'auth.wrongPassword': 'Invalid email or password',
  'auth.welcome': 'Welcome',
  'auth.welcomeBack': 'Welcome back, {name}',

  // Context Menu
  'menu.newFolder': 'New Folder',
  'menu.newFile': 'New Note',
  'menu.rename': 'Rename',
  'menu.delete': 'Delete',
  'menu.share': 'Share',

  // Create Dialog
  'create.title': 'Create {type}',
  'create.folder': 'Folder',
  'create.file': 'File',
  'create.namePlaceholder': 'Enter name...',
  'create.typeLabel': 'Type',
  'create.markdown': 'Markdown',
  'create.word': 'Word',
  'create.excel': 'Excel',
  'create.text': 'Text',
  'create.cancel': 'Cancel',
  'create.create': 'Create',

  // Confirm Dialog
  'confirm.deleteTitle': 'Confirm Delete',
  'confirm.deleteMessage': 'Are you sure you want to delete "{name}"? This action cannot be undone.',
  'confirm.cancel': 'Cancel',
  'confirm.delete': 'Delete',

  // Share Dialog
  'share.title': 'Share Document',
  'share.generateLink': 'Generate Share Link',
  'share.generating': 'Generating...',
  'share.linkReady': 'Link Ready',
  'share.permission': 'Permission',
  'share.canView': 'Can View',
  'share.canComment': 'Can Comment',
  'share.canEdit': 'Can Edit',
  'share.copyLink': 'Copy Link',
  'share.copied': 'Copied!',
  'share.invitePeople': 'Invite People',
  'share.emailPlaceholder': 'Enter email address...',
  'share.invite': 'Invite',
  'share.invited': 'Invited',
  'share.close': 'Close',
  'share.previewGuest': 'Preview as guest',
  'share.sharedVia': '— Shared via Nodepad',
  'share.poweredBy': 'Powered by Nodepad',
  'share.viewOnly': 'View-only mode',

  // Toast
  'toast.copied': 'Link copied to clipboard',
  'toast.created': 'Created successfully',
  'toast.deleted': 'Deleted',
  'toast.renamed': 'Renamed',

  // Language
  'lang.switch': '中文',

  // Misc
  'misc.cancel': 'Cancel',
  'misc.save': 'Save',

  // User Menu
  'user.profile': 'Profile',
  'user.settings': 'Settings',
  'user.theme': 'Theme',
  'user.light': 'Light',
  'user.dark': 'Dark',
  'user.system': 'System',
  'user.logout': 'Log Out',
  'user.logoutConfirm': 'Are you sure you want to log out?',

  // Search
  'search.placeholder': 'Search files and folders...',
  'search.noResults': 'No results found',
  'search.files': 'Files',
  'search.folders': 'Folders',

  // Empty States
  'empty.workspaceTitle': 'No notes yet',
  'empty.workspaceDesc': 'Create your first note to start writing',
  'empty.workspaceAction': 'Create Note',
  'empty.folder': 'This folder is empty',

  // Save State
  'save.saving': 'Saving...',
  'save.saved': 'Saved',

  // Note Info
  'info.title': 'Note Info',
  'info.name': 'Name',
  'info.type': 'Type',
  'info.created': 'Created',
  'info.modified': 'Modified',
  'info.author': 'Author',
  'info.wordCount': 'Word count',

  // Duplicate
  'menu.duplicate': 'Duplicate',
  'toast.duplicated': 'Duplicated',

  // Export
  'menu.export': 'Export',
  'export.markdown': 'Export Markdown',
  'export.word': 'Export Document',
  'export.excel': 'Export CSV',
  'toast.exportStarted': 'Export started...',

  // Move
  'menu.moveTo': 'Move to...',
  'move.title': 'Move to',
  'move.placeholder': 'Select destination...',
  'move.root': 'Root',
  'toast.moved': 'Moved',

  // Zen Mode
  'zen.enter': 'Enter Zen Mode',
  'zen.exit': 'Exit Zen Mode',

  // Presence
  'presence.editing': '{name} is editing',
  'presence.viewing': '{name} is viewing',
  'presence.online': 'Online',
  'presence.offline': 'Offline',

  'breadcrumb.navigate': 'Navigate to {name}',

  // Word Editor Header / Tooltip
  'word.header.type': 'Standard Word Document',
  'word.header.lastEdited': 'Last edited by {name} · {time}',
  'word.formatBlocks': 'Format Blocks',
  'word.h1': 'Heading 1',
  'word.h2': 'Heading 2',
  'word.h3': 'Heading 3',
  'word.bulletList': 'Bullet List',
  'word.numberedList': 'Numbered List',
  'word.blockquote': 'Blockquote',
  'word.inlineCode': 'Inline Code',
  'word.h1Desc': 'Big section heading',
  'word.h2Desc': 'Medium section heading',
  'word.h3Desc': 'Small section heading',
  'word.bulletListDesc': 'Simple bulleted list',
  'word.numberedListDesc': 'Sequential list',
  'word.blockquoteDesc': 'Quote snippet',
  'word.inlineCodeDesc': 'Code formatting',
  'word.width.standard': 'Standard',
  'word.width.wide': 'Wide',
  'word.width.full': 'Full',
  'word.minutes': 'minutes',
  'word.readingTimeValue': '~2 min',

  // Excel Editor Status/Toasts
  'excel.status.readonly': 'Read-only Mode (Locked)',
  'excel.status.edit': 'Double-click or press Enter to edit',
  'excel.toast.rowInserted': 'Row inserted successfully',
  'excel.toast.cantDeleteLast': 'Cannot delete the last row',
  'excel.toast.rowDeleted': 'Row deleted',
  'excel.toast.colInserted': 'Column inserted successfully',
  'excel.toast.cantDeleteLastCol': 'Cannot delete the last column',
  'excel.toast.colDeleted': 'Column deleted',

  // Text Editor
  'text.header.type': 'Plain Text Document',
  'text.lines': 'lines',
  'text.words': 'words',
  'text.chars': 'chars',
  'text.export': 'Export TXT',
  'text.toast.exported': 'Exported to TXT successfully',
  'text.placeholder.readonly': 'Read-only mode',
  'text.placeholder.edit': 'Start typing your plain text document here...',
  'text.status.readonly': 'Read-only Mode (Locked) · Instant collaboration',
  'text.status.edit': 'Local draft automatically saved to localStorage · Zero tracking or network overhead',

  // Excel Editor Additions
  'excel.row': 'Row',
  'excel.row.insert': 'Insert Row Below',
  'excel.row.delete': 'Delete Selected Row',
  'excel.col': 'Col',
  'excel.col.insert': 'Insert Column Right',
  'excel.col.delete': 'Delete Selected Column',
  'excel.export': 'Export CSV',
  'excel.formula.placeholder': 'Enter cell text or value...',
  'excel.formula.readonly': 'Read-only mode',
  'excel.formula.noSelection': 'Select a cell to start editing',
  'excel.toast.exported': 'Exported successfully',
  'excel.defaultColumnName': 'Column {index}',

  // Word Editor Additions
  'word.placeholder': 'Start writing, type / for commands...',

  // Presence/Collaborators
  'presence.guest': 'Guest',

  // Editor loading
  'editor.loadingEditor': 'Loading editor...',
  'editor.loadingDocument': 'Loading document...',
  'editor.toast.saveFailed': 'Failed to save changes',
}

