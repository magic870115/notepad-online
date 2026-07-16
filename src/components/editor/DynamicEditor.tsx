import type { DocumentContent, FileType } from '../../types'
import WordEditor from './WordEditor'
import ExcelEditor from './ExcelEditor'
import MarkdownEditor from './MarkdownEditor'
import TextEditor from './TextEditor'
import { useT } from '../../i18n/LocaleContext'

interface DynamicEditorProps {
  fileType: FileType
  content: DocumentContent
  onSave: (content: any) => void
  documentId?: string
  isCollaborative?: boolean
  readOnly?: boolean
  onCollaboratorsChange?: (list: any[]) => void
  documentName?: string
  ownerName?: string
  updatedAt?: string
}

export default function DynamicEditor({ 
  fileType, content, onSave, documentId, isCollaborative, readOnly, 
  onCollaboratorsChange, documentName, ownerName, updatedAt 
}: DynamicEditorProps) {
  const { locale } = useT()
  switch (fileType) {
    case 'word':
      if (content.type !== 'word') return null
      return (
        <WordEditor 
          key={`${documentId}-${isCollaborative}-${readOnly}-${locale}`}
          content={content.content} 
          onSave={onSave} 
          documentId={documentId} 
          isCollaborative={isCollaborative && !readOnly} 
          readOnly={readOnly} 
          onCollaboratorsChange={onCollaboratorsChange}
          documentName={documentName}
          ownerName={ownerName}
          updatedAt={updatedAt}
        />
      )
    case 'excel':
      if (content.type !== 'excel') return null
      return <ExcelEditor key={documentId} content={content.content} onSave={onSave} readOnly={readOnly} />
    case 'markdown':
      if (content.type !== 'markdown') return null
      return <MarkdownEditor key={documentId} content={content.content} onSave={onSave} readOnly={readOnly} />
    case 'text':
      if (content.type !== 'text') return null
      return <TextEditor key={documentId} content={content.content} onSave={onSave} readOnly={readOnly} />
    default:
      return null
  }
}
