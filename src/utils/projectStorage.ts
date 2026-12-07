import { ProjectState, ProjectFolder } from '../types';
import { DEFAULT_PROJECT } from '../data/initialData';

const STORAGE_KEY_PROJECTS = 'chrono_champ_projects_v2';
const STORAGE_KEY_FOLDERS = 'chrono_champ_folders_v2';
const STORAGE_KEY_ACTIVE_ID = 'chrono_champ_active_id_v2';
const LEGACY_STORAGE_KEY = 'campeoes_project_v1';

// Default starter folders
export const DEFAULT_FOLDERS: ProjectFolder[] = [
  {
    id: 'folder_geral',
    name: 'Geral',
    color: '#6366f1', // Indigo
    createdAt: 1700000000000,
    description: 'Projetos diversos e rascunhos gerais'
  },
  {
    id: 'folder_nacional',
    name: 'Futebol Nacional',
    color: '#10b981', // Emerald
    createdAt: 1700000000001,
    description: 'Brasileirão, Copa do Brasil, Estaduais'
  },
  {
    id: 'folder_internacional',
    name: 'Internacional',
    color: '#06b6d4', // Cyan
    createdAt: 1700000000002,
    description: 'Premier League, Champions League, La Liga'
  },
  {
    id: 'folder_copas',
    name: 'Copas & Torneios',
    color: '#f59e0b', // Amber
    createdAt: 1700000000003,
    description: 'Copa do Mundo, Eurocopa, Libertadores'
  }
];

// In-memory cache for ultra-fast synchronous UI updates
let cachedProjects: ProjectState[] | null = null;
let cachedFolders: ProjectFolder[] | null = null;

// ==========================================
// INDEXEDDB ENGINE ("Nuvem Persistente do App")
// ==========================================
const IDB_NAME = 'ChronoChampCloudDB';
const IDB_VERSION = 1;
const IDB_STORE_PROJECTS = 'projects';
const IDB_STORE_FOLDERS = 'folders';

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !window.indexedDB) {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(IDB_NAME, IDB_VERSION);

      request.onupgradeneeded = (e) => {
        const db = (e.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(IDB_STORE_PROJECTS)) {
          db.createObjectStore(IDB_STORE_PROJECTS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(IDB_STORE_FOLDERS)) {
          db.createObjectStore(IDB_STORE_FOLDERS, { keyPath: 'id' });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        console.warn('IndexedDB indisponível, usando localStorage.');
        resolve(null);
      };
    } catch {
      resolve(null);
    }
  });
}

// Background sync to IndexedDB
async function persistToIndexedDB(projects: ProjectState[], folders: ProjectFolder[]): Promise<void> {
  const db = await openDatabase();
  if (!db) return;

  try {
    const tx = db.transaction([IDB_STORE_PROJECTS, IDB_STORE_FOLDERS], 'readwrite');
    const projStore = tx.objectStore(IDB_STORE_PROJECTS);
    const folderStore = tx.objectStore(IDB_STORE_FOLDERS);

    // Clear and put all
    projStore.clear();
    for (const p of projects) {
      projStore.put(p);
    }

    folderStore.clear();
    for (const f of folders) {
      folderStore.put(f);
    }
  } catch (err) {
    console.warn('Erro ao sincronizar com IndexedDB:', err);
  }
}

// Hydrate from IndexedDB on startup if available
export async function initializeCloudStorage(): Promise<{ projects: ProjectState[]; folders: ProjectFolder[] }> {
  const db = await openDatabase();
  if (!db) {
    return {
      projects: getSavedProjects(),
      folders: getSavedFolders(),
    };
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction([IDB_STORE_PROJECTS, IDB_STORE_FOLDERS], 'readonly');
      const projRequest = tx.objectStore(IDB_STORE_PROJECTS).getAll();
      const folderRequest = tx.objectStore(IDB_STORE_FOLDERS).getAll();

      tx.oncomplete = () => {
        const idbProjects = (projRequest.result as ProjectState[]) || [];
        const idbFolders = (folderRequest.result as ProjectFolder[]) || [];

        if (idbProjects.length > 0) {
          cachedProjects = idbProjects;
          saveAllProjectsToLocalStorage(idbProjects);
        } else {
          // If empty in IndexedDB, seed from localStorage
          const localProj = getSavedProjects();
          const localFold = getSavedFolders();
          persistToIndexedDB(localProj, localFold);
        }

        if (idbFolders.length > 0) {
          cachedFolders = idbFolders;
          saveAllFoldersToLocalStorage(idbFolders);
        }

        resolve({
          projects: getSavedProjects(),
          folders: getSavedFolders(),
        });
      };

      tx.onerror = () => {
        resolve({
          projects: getSavedProjects(),
          folders: getSavedFolders(),
        });
      };
    } catch {
      resolve({
        projects: getSavedProjects(),
        folders: getSavedFolders(),
      });
    }
  });
}

// ==========================================
// FOLDERS MANAGEMENT
// ==========================================

function saveAllFoldersToLocalStorage(folders: ProjectFolder[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_FOLDERS, JSON.stringify(folders));
  } catch (e) {
    console.warn('Erro ao salvar pastas no localStorage:', e);
  }
}

export function getSavedFolders(): ProjectFolder[] {
  if (cachedFolders) {
    return cachedFolders;
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY_FOLDERS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        cachedFolders = parsed;
        return parsed;
      }
    }
  } catch (e) {
    console.warn('Erro ao ler pastas do localStorage:', e);
  }

  cachedFolders = DEFAULT_FOLDERS;
  saveAllFoldersToLocalStorage(DEFAULT_FOLDERS);
  return DEFAULT_FOLDERS;
}

export function saveAllFolders(folders: ProjectFolder[]): void {
  cachedFolders = folders;
  saveAllFoldersToLocalStorage(folders);
  if (cachedProjects) {
    persistToIndexedDB(cachedProjects, folders);
  }
}

export function createFolder(name: string, color?: string, description?: string): ProjectFolder {
  const current = getSavedFolders();
  const folderColors = ['#6366f1', '#10b981', '#06b6d4', '#f59e0b', '#ec4899', '#8b5cf6', '#14b8a6', '#f43f5e'];
  const randomColor = folderColors[Math.floor(Math.random() * folderColors.length)];

  const newFolder: ProjectFolder = {
    id: `folder_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: name.trim() || 'Nova Pasta',
    color: color || randomColor,
    createdAt: Date.now(),
    description: description?.trim() || ''
  };

  const updated = [...current, newFolder];
  saveAllFolders(updated);
  return newFolder;
}

export function renameFolder(folderId: string, newName: string): ProjectFolder | null {
  const current = getSavedFolders();
  let updatedFolder: ProjectFolder | null = null;
  const updated = current.map((f) => {
    if (f.id === folderId) {
      updatedFolder = { ...f, name: newName.trim() || f.name };
      return updatedFolder;
    }
    return f;
  });

  if (updatedFolder) {
    saveAllFolders(updated);
  }
  return updatedFolder;
}

export function deleteFolder(folderId: string, deleteProjectsInside: boolean = false): {
  remainingFolders: ProjectFolder[];
  updatedProjects: ProjectState[];
} {
  const folders = getSavedFolders();
  const remainingFolders = folders.filter((f) => f.id !== folderId);
  const projects = getSavedProjects();

  let updatedProjects: ProjectState[];
  if (deleteProjectsInside) {
    updatedProjects = projects.filter((p) => p.folderId !== folderId);
  } else {
    // Reassign projects to Default "folder_geral" or undefined
    updatedProjects = projects.map((p) => {
      if (p.folderId === folderId) {
        return { ...p, folderId: 'folder_geral' };
      }
      return p;
    });
  }

  // Ensure there's always at least "Geral" folder
  if (remainingFolders.length === 0) {
    remainingFolders.push(DEFAULT_FOLDERS[0]);
  }

  saveAllFolders(remainingFolders);
  saveAllProjects(updatedProjects);

  return { remainingFolders, updatedProjects };
}

// ==========================================
// PROJECTS MANAGEMENT
// ==========================================

function saveAllProjectsToLocalStorage(projects: ProjectState[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_PROJECTS, JSON.stringify(projects));
  } catch (e) {
    // If localstorage quota is exceeded due to base64 images, IndexedDB handles it
    console.warn('LocalStorage cheio (imagens pesadas). Dados preservados no IndexedDB:', e);
  }
}

export function getSavedProjects(): ProjectState[] {
  if (cachedProjects) {
    return cachedProjects;
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY_PROJECTS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Guarantee folderId exists (assign to folder_geral if missing)
        const normalized = parsed.map((p: ProjectState) => ({
          ...p,
          folderId: p.folderId || 'folder_geral'
        }));
        cachedProjects = normalized;
        return normalized;
      }
    }
  } catch (e) {
    console.warn('Erro ao ler lista de projetos do localStorage:', e);
  }

  // Check legacy single-project storage for migration
  try {
    const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw) {
      const legacyProject = JSON.parse(legacyRaw) as ProjectState;
      if (legacyProject && legacyProject.id && legacyProject.cells) {
        legacyProject.folderId = 'folder_internacional';
        const initialList = [legacyProject];
        cachedProjects = initialList;
        saveAllProjectsToLocalStorage(initialList);
        localStorage.setItem(STORAGE_KEY_ACTIVE_ID, legacyProject.id);
        persistToIndexedDB(initialList, getSavedFolders());
        return initialList;
      }
    }
  } catch (e) {
    console.warn('Erro ao migrar projeto legacy:', e);
  }

  // Fallback to default project
  const initial = [{ ...DEFAULT_PROJECT, folderId: 'folder_internacional' }];
  cachedProjects = initial;
  saveAllProjects(initial);
  setActiveProjectId(DEFAULT_PROJECT.id);
  return initial;
}

export function saveAllProjects(projects: ProjectState[]): void {
  cachedProjects = projects;
  saveAllProjectsToLocalStorage(projects);
  persistToIndexedDB(projects, getSavedFolders());
}

export function getActiveProjectId(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY_ACTIVE_ID);
  } catch {
    return null;
  }
}

export function setActiveProjectId(id: string): void {
  try {
    localStorage.setItem(STORAGE_KEY_ACTIVE_ID, id);
  } catch (e) {
    console.warn('Erro ao definir projeto ativo:', e);
  }
}

export function saveProject(project: ProjectState): void {
  const projects = getSavedProjects();
  const index = projects.findIndex((p) => p.id === project.id);
  const normalizedProject: ProjectState = {
    ...project,
    folderId: project.folderId || 'folder_geral',
    updatedAt: Date.now()
  };

  let updated: ProjectState[];
  if (index >= 0) {
    updated = projects.map((p) => (p.id === project.id ? normalizedProject : p));
  } else {
    updated = [normalizedProject, ...projects];
  }

  saveAllProjects(updated);
  setActiveProjectId(project.id);
}

export function createNewProject(project: ProjectState, folderId?: string): ProjectState {
  const projects = getSavedProjects();
  const newProj: ProjectState = {
    ...project,
    folderId: folderId || project.folderId || 'folder_geral',
    updatedAt: Date.now(),
    createdAt: project.createdAt || Date.now(),
  };
  const updated = [newProj, ...projects];
  saveAllProjects(updated);
  setActiveProjectId(newProj.id);
  return newProj;
}

export function moveProjectToFolder(projectId: string, folderId: string): ProjectState | null {
  const projects = getSavedProjects();
  let moved: ProjectState | null = null;
  const updated = projects.map((p) => {
    if (p.id === projectId) {
      moved = { ...p, folderId, updatedAt: Date.now() };
      return moved;
    }
    return p;
  });

  if (moved) {
    saveAllProjects(updated);
  }
  return moved;
}

export function duplicateProject(id: string): ProjectState | null {
  const projects = getSavedProjects();
  const original = projects.find((p) => p.id === id);
  if (!original) return null;

  const clone: ProjectState = {
    ...JSON.parse(JSON.stringify(original)),
    id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: `${original.name} (Cópia)`,
    folderId: original.folderId || 'folder_geral',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  const updated = [clone, ...projects];
  saveAllProjects(updated);
  setActiveProjectId(clone.id);
  return clone;
}

export function deleteProject(id: string): { remaining: ProjectState[]; nextActive: ProjectState } {
  const projects = getSavedProjects();
  const remaining = projects.filter((p) => p.id !== id);

  if (remaining.length === 0) {
    const fallback: ProjectState = {
      ...DEFAULT_PROJECT,
      id: `proj_default_${Date.now()}`,
      folderId: 'folder_geral'
    };
    saveAllProjects([fallback]);
    setActiveProjectId(fallback.id);
    return { remaining: [fallback], nextActive: fallback };
  }

  saveAllProjects(remaining);
  const activeId = getActiveProjectId();
  let nextActive = remaining[0];
  if (activeId && remaining.some((p) => p.id === activeId)) {
    nextActive = remaining.find((p) => p.id === activeId)!;
  } else {
    setActiveProjectId(nextActive.id);
  }

  return { remaining, nextActive };
}

export function renameProject(id: string, newName: string): ProjectState | null {
  const projects = getSavedProjects();
  let target: ProjectState | null = null;
  const updated = projects.map((p) => {
    if (p.id === id) {
      target = { ...p, name: newName.trim() || p.name, updatedAt: Date.now() };
      return target;
    }
    return p;
  });

  if (target) {
    saveAllProjects(updated);
  }
  return target;
}

// ==========================================
// BACKUP & RESTORE ("Nuvem / Exportação Total")
// ==========================================

export interface AppBackupData {
  version: '2.0';
  exportDate: string;
  folders: ProjectFolder[];
  projects: ProjectState[];
}

export function exportFullAppBackup(): void {
  const backup: AppBackupData = {
    version: '2.0',
    exportDate: new Date().toISOString(),
    folders: getSavedFolders(),
    projects: getSavedProjects(),
  };

  const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(backup, null, 2));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', dataStr);
  downloadAnchor.setAttribute('download', `chronochamp_nuvem_backup_${new Date().toISOString().slice(0, 10)}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}

export function importFullAppBackup(jsonString: string): {
  success: boolean;
  projectsCount: number;
  foldersCount: number;
  message: string;
} {
  try {
    const parsed = JSON.parse(jsonString);

    // Case 1: Full App Backup with folders & projects
    if (parsed.folders && parsed.projects && Array.isArray(parsed.projects)) {
      const incomingFolders = (parsed.folders as ProjectFolder[]) || [];
      const incomingProjects = (parsed.projects as ProjectState[]) || [];

      // Merge folders
      const existingFolders = getSavedFolders();
      const folderMap = new Map(existingFolders.map((f) => [f.id, f]));
      incomingFolders.forEach((f) => folderMap.set(f.id, f));
      const mergedFolders = Array.from(folderMap.values());

      // Merge projects
      const existingProjects = getSavedProjects();
      const projectMap = new Map(existingProjects.map((p) => [p.id, p]));
      incomingProjects.forEach((p) => projectMap.set(p.id, p));
      const mergedProjects = Array.from(projectMap.values());

      saveAllFolders(mergedFolders);
      saveAllProjects(mergedProjects);

      return {
        success: true,
        projectsCount: incomingProjects.length,
        foldersCount: incomingFolders.length,
        message: `${incomingProjects.length} projetos e ${incomingFolders.length} pastas importados com sucesso!`,
      };
    }

    // Case 2: Array of projects
    if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].cells) {
      const existingProjects = getSavedProjects();
      const projectMap = new Map(existingProjects.map((p) => [p.id, p]));
      parsed.forEach((p) => projectMap.set(p.id, { ...p, folderId: p.folderId || 'folder_geral' }));
      const mergedProjects = Array.from(projectMap.values());
      saveAllProjects(mergedProjects);

      return {
        success: true,
        projectsCount: parsed.length,
        foldersCount: 0,
        message: `${parsed.length} projetos importados com sucesso!`,
      };
    }

    // Case 3: Single project JSON
    if (parsed.cells && parsed.grid && parsed.canvas) {
      const newProj = {
        ...parsed,
        id: parsed.id || `proj_${Date.now()}`,
        folderId: parsed.folderId || 'folder_geral',
        updatedAt: Date.now()
      };
      saveProject(newProj);
      return {
        success: true,
        projectsCount: 1,
        foldersCount: 0,
        message: `Projeto "${newProj.name}" adicionado com sucesso!`,
      };
    }

    return {
      success: false,
      projectsCount: 0,
      foldersCount: 0,
      message: 'Formato de arquivo JSON não reconhecido.',
    };
  } catch (e) {
    return {
      success: false,
      projectsCount: 0,
      foldersCount: 0,
      message: 'Erro ao processar arquivo JSON. Verifique se o conteúdo é válido.',
    };
  }
}
