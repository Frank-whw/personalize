import { create } from 'zustand'
import { User, Document, Persona, Content } from '../lib/supabase'

interface AppState {
  // 用户状态
  user: User | null
  isAuthenticated: boolean
  
  // 文档状态
  documents: Document[]
  currentDocument: Document | null
  
  // 虚拟人状态
  personas: Persona[]
  currentPersona: Persona | null
  
  // 内容状态
  contents: Content[]
  
  // UI状态
  isLoading: boolean
  error: string | null
  
  // Actions
  setUser: (user: User | null) => void
  setDocuments: (documents: Document[]) => void
  setCurrentDocument: (document: Document | null) => void
  addDocument: (document: Document) => void
  updateDocument: (id: string, updates: Partial<Document>) => void
  
  setPersonas: (personas: Persona[]) => void
  setCurrentPersona: (persona: Persona | null) => void
  addPersona: (persona: Persona) => void
  updatePersona: (id: string, updates: Partial<Persona>) => void
  
  setContents: (contents: Content[]) => void
  addContent: (content: Content) => void
  
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void
  clearError: () => void
}

export const useAppStore = create<AppState>((set, get) => ({
  // 初始状态
  user: null,
  isAuthenticated: false,
  documents: [],
  currentDocument: null,
  personas: [],
  currentPersona: null,
  contents: [],
  isLoading: false,
  error: null,
  
  // Actions
  setUser: (user) => set({ user, isAuthenticated: !!user }),
  
  setDocuments: (documents) => set({ documents }),
  setCurrentDocument: (currentDocument) => set({ currentDocument }),
  addDocument: (document) => set((state) => ({ 
    documents: [document, ...state.documents] 
  })),
  updateDocument: (id, updates) => set((state) => ({
    documents: state.documents.map(doc => 
      doc.id === id ? { ...doc, ...updates } : doc
    ),
    currentDocument: state.currentDocument?.id === id 
      ? { ...state.currentDocument, ...updates } 
      : state.currentDocument
  })),
  
  setPersonas: (personas) => set({ personas }),
  setCurrentPersona: (currentPersona) => set({ currentPersona }),
  addPersona: (persona) => set((state) => ({ 
    personas: [persona, ...state.personas] 
  })),
  updatePersona: (id, updates) => set((state) => ({
    personas: state.personas.map(persona => 
      persona.id === id ? { ...persona, ...updates } : persona
    ),
    currentPersona: state.currentPersona?.id === id 
      ? { ...state.currentPersona, ...updates } 
      : state.currentPersona
  })),
  
  setContents: (contents) => set({ contents }),
  addContent: (content) => set((state) => ({ 
    contents: [content, ...state.contents] 
  })),
  
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  clearError: () => set({ error: null })
}))