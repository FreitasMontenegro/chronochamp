import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ProjectState, ImageBankItem, YearCell, TitleConfig, AspectRatioPreset, ProjectFolder } from './types';
import { DEFAULT_PROJECT } from './data/initialData';
import {
  getSavedProjects,
  getActiveProjectId,
  setActiveProjectId,
  saveProject,
  createNewProject,
  duplicateProject,
  deleteProject,
  renameProject,
  getSavedFolders,
  createFolder,
  renameFolder,
  deleteFolder,
  moveProjectToFolder,
  initializeCloudStorage
} from './utils/projectStorage';
import { Navbar } from './components/Navbar';
import { HomeScreen } from './components/HomeScreen';
import { CanvasWorkspace } from './components/CanvasWorkspace';
import { SidebarControls } from './components/SidebarControls';
import { RankingsSection } from './components/RankingsSection';
import { ImageBankModal } from './components/ImageBankModal';
import { AlphabeticalImagePicker } from './components/AlphabeticalImagePicker';
import { ExportModal } from './components/ExportModal';
import { TitleEditorModal } from './components/TitleEditorModal';
import { ProjectWizardModal } from './components/ProjectWizardModal';
import { ProjectsManagerModal } from './components/ProjectsManagerModal';
import { CanvasDimensionsModal } from './components/CanvasDimensionsModal';
import { SpreadsheetSection } from './components/SpreadsheetSection';
import { SaveProjectModal } from './components/SaveProjectModal';
import confetti from 'canvas-confetti';

const MAX_HISTORY_STEPS = 40;

export default function App() {
  // Saved Projects List & Folders List
  const [projects, setProjects] = useState<ProjectState[]>(() => getSavedProjects());
  const [folders, setFolders] = useState<ProjectFolder[]>(() => getSavedFolders());
  const [wizardInitialFolderId, setWizardInitialFolderId] = useState<string | undefined>(undefined);

  // Active Project
  const [project, setProject] = useState<ProjectState>(() => {
    const list = getSavedProjects();
    const activeId = getActiveProjectId();
    if (activeId) {
      const found = list.find((p) => p.id === activeId);
      if (found) return found;
    }
    return list[0] || DEFAULT_PROJECT;
  });

  // Cloud Storage Hydration from IndexedDB on startup
  useEffect(() => {
    initializeCloudStorage().then((data) => {
      setProjects(data.projects);
      setFolders(data.folders);
      const activeId = getActiveProjectId();
      if (activeId) {
        const found = data.projects.find((p) => p.id === activeId);
        if (found) setProject(found);
      }
    });
  }, []);

  // Undo / Redo History Stacks
  const [historyPast, setHistoryPast] = useState<ProjectState[]>([]);
  const [historyFuture, setHistoryFuture] = useState<ProjectState[]>([]);

  const [selectedCellIds, setSelectedCellIds] = useState<string[]>([]);
  const [isTitleSelected, setIsTitleSelected] = useState<boolean>(false);
  // Default to 'home' as requested ("estar no início desde sempre")
  const [currentView, setCurrentView] = useState<'home' | 'editor' | 'spreadsheet' | 'rankings'>('home');
  // Zoom automatically at 100% (1.0)
  const [zoom, setZoom] = useState<number>(1.0);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Modals state
  const [isImageBankOpen, setIsImageBankOpen] = useState(false);
  const [isImagePickerOpen, setIsImagePickerOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [isSavedRecently, setIsSavedRecently] = useState(false);
  const [isTitleEditorOpen, setIsTitleEditorOpen] = useState(false);
  const [isProjectWizardOpen, setIsProjectWizardOpen] = useState(false);
  const [isProjectsManagerOpen, setIsProjectsManagerOpen] = useState(false);
  const [isCanvasDimensionsOpen, setIsCanvasDimensionsOpen] = useState(false);

  // Quick save project handler
  const handleQuickSaveProject = useCallback(() => {
    saveProject(project);
    setProjects(getSavedProjects());
    setIsSavedRecently(true);
    confetti({ particleCount: 35, spread: 50, origin: { y: 0.6 } });
    setTimeout(() => setIsSavedRecently(false), 2500);
  }, [project]);

  const isInitialMount = useRef(true);

  // Auto-save active project changes to storage & update list (skips first render to allow hydration)
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    saveProject(project);
    setProjects((prev) =>
      prev.map((p) => (p.id === project.id ? project : p))
    );
  }, [project]);

  // Push state to history before updates
  const updateProjectWithHistory = useCallback((updater: (prev: ProjectState) => ProjectState) => {
    setProject((current) => {
      const updated = updater(current);
      if (updated === current) return current;

      setHistoryPast((past) => [...past.slice(-MAX_HISTORY_STEPS), current]);
      setHistoryFuture([]); // clear redo stack on new action
      return updated;
    });
  }, []);

  // Undo Handler
  const handleUndo = useCallback(() => {
    setHistoryPast((past) => {
      if (past.length === 0) return past;
      const previous = past[past.length - 1];
      const newPast = past.slice(0, past.length - 1);

      setProject((current) => {
        setHistoryFuture((future) => [current, ...future]);
        return previous;
      });

      return newPast;
    });
  }, []);

  // Redo Handler
  const handleRedo = useCallback(() => {
    setHistoryFuture((future) => {
      if (future.length === 0) return future;
      const next = future[0];
      const newFuture = future.slice(1);

      setProject((current) => {
        setHistoryPast((past) => [...past, current]);
        return next;
      });

      return newFuture;
    });
  }, []);

  // Keyboard Shortcuts: Ctrl+Z, Ctrl+Y, Ctrl+Shift+Z, Escape, Ctrl+A, Delete
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement).tagName)) {
        return;
      }

      const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
      const modKey = isMac ? e.metaKey : e.ctrlKey;

      // Ctrl + Z: Undo
      if (modKey && !e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
        return;
      }

      // Ctrl + Y or Ctrl + Shift + Z: Redo
      if ((modKey && e.key.toLowerCase() === 'y') || (modKey && e.shiftKey && e.key.toLowerCase() === 'z')) {
        e.preventDefault();
        handleRedo();
        return;
      }

      // Ctrl + S / Cmd + S: Save project
      if (modKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleQuickSaveProject();
        return;
      }

      // Escape: Deselect
      if (e.key === 'Escape') {
        setSelectedCellIds([]);
        setIsTitleSelected(false);
      }

      // Ctrl+A / Cmd+A: Select all cells
      if (modKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setSelectedCellIds(project.cells.map((c) => c.id));
        setIsTitleSelected(false);
      }

      // Delete / Backspace: Clear champion from selected cells
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedCellIds.length > 0) {
        e.preventDefault();
        updateProjectWithHistory((prev) => ({
          ...prev,
          cells: prev.cells.map((c) =>
            selectedCellIds.includes(c.id)
              ? { ...c, imageId: null, championName: undefined, customImageUrl: undefined }
              : c
          ),
          updatedAt: Date.now(),
        }));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [project.cells, selectedCellIds, handleUndo, handleRedo, updateProjectWithHistory]);

  // Folder Operations
  const handleCreateFolder = useCallback((name: string, color?: string) => {
    const created = createFolder(name, color);
    setFolders(getSavedFolders());
    return created;
  }, []);

  const handleRenameFolder = useCallback((id: string, name: string) => {
    renameFolder(id, name);
    setFolders(getSavedFolders());
  }, []);

  const handleDeleteFolder = useCallback((id: string, deleteProjectsInside: boolean) => {
    const res = deleteFolder(id, deleteProjectsInside);
    setFolders(res.remainingFolders);
    setProjects(res.updatedProjects);
    if (!res.updatedProjects.some((p) => p.id === project.id)) {
      setProject(res.updatedProjects[0] || DEFAULT_PROJECT);
    }
  }, [project.id]);

  const handleMoveProjectToFolder = useCallback((projId: string, folderId: string) => {
    const moved = moveProjectToFolder(projId, folderId);
    if (moved) {
      setProjects(getSavedProjects());
      if (moved.id === project.id) {
        setProject(moved);
      }
    }
  }, [project.id]);

  const refreshProjectsAndFolders = useCallback(() => {
    setProjects(getSavedProjects());
    setFolders(getSavedFolders());
  }, []);

  // Project Switcher
  const handleSwitchProject = useCallback((targetProject: ProjectState) => {
    setActiveProjectId(targetProject.id);
    setProject(targetProject);
    setHistoryPast([]);
    setHistoryFuture([]);
    setSelectedCellIds([]);
    setIsTitleSelected(false);
    setCurrentView('editor');
  }, []);

  // Direct Mode Navigation (as requested: editor, planilha, ranking, banco)
  const handleSelectProjectInMode = useCallback((
    selectedProj: ProjectState,
    mode: 'editor' | 'spreadsheet' | 'rankings' | 'imageBank'
  ) => {
    setActiveProjectId(selectedProj.id);
    setProject(selectedProj);
    setHistoryPast([]);
    setHistoryFuture([]);
    setSelectedCellIds([]);
    setIsTitleSelected(false);

    if (mode === 'imageBank') {
      setCurrentView('editor');
      setIsImageBankOpen(true);
    } else {
      setCurrentView(mode);
    }
  }, []);

  // Create Project via Wizard
  const handleFinishWizard = useCallback((newProject: ProjectState) => {
    const created = createNewProject(newProject, newProject.folderId);
    setProjects(getSavedProjects());
    setProject(created);
    setHistoryPast([]);
    setHistoryFuture([]);
    setSelectedCellIds([]);
    setIsTitleSelected(false);
    setCurrentView('editor');
  }, []);

  // Save project from Save Modal
  const handleSaveProjectFromModal = useCallback((updatedProject: ProjectState) => {
    saveProject(updatedProject);
    setProjects(getSavedProjects());
    setProject(updatedProject);
    setIsSavedRecently(true);
    setTimeout(() => setIsSavedRecently(false), 2500);
  }, []);

  // Duplicate Project
  const handleDuplicateProject = useCallback((id: string) => {
    const cloned = duplicateProject(id);
    if (cloned) {
      setProjects(getSavedProjects());
      setProject(cloned);
      setHistoryPast([]);
      setHistoryFuture([]);
      setSelectedCellIds([]);
      setIsTitleSelected(false);
      setCurrentView('editor');
    }
  }, []);

  // Delete Project
  const handleDeleteProject = useCallback((id: string) => {
    const { remaining, nextActive } = deleteProject(id);
    setProjects(remaining);
    setProject(nextActive);
    setHistoryPast([]);
    setHistoryFuture([]);
    setSelectedCellIds([]);
    setIsTitleSelected(false);
  }, []);

  // Rename Project
  const handleRenameProject = useCallback((id: string, newName: string) => {
    const renamed = renameProject(id, newName);
    if (renamed) {
      setProjects(getSavedProjects());
      if (renamed.id === project.id) {
        setProject(renamed);
      }
    }
  }, [project.id]);

  // Import JSON Project
  const handleImportJsonProject = useCallback((imported: ProjectState) => {
    const created = createNewProject({
      ...imported,
      id: `proj_imported_${Date.now()}`,
      folderId: imported.folderId || 'folder_geral',
    });
    setProjects(getSavedProjects());
    setProject(created);
    setHistoryPast([]);
    setHistoryFuture([]);
    setSelectedCellIds([]);
    setIsTitleSelected(false);
    setCurrentView('editor');
  }, []);

  // Apply Canvas Dimensions from Modal
  const handleApplyDimensions = useCallback(
    ({ preset, width, height }: { preset: AspectRatioPreset; width: number; height: number }) => {
      updateProjectWithHistory((prev) => ({
        ...prev,
        canvas: {
          ...prev.canvas,
          preset,
          width,
          height,
        },
        updatedAt: Date.now(),
      }));
    },
    [updateProjectWithHistory]
  );

  // Selection handlers
  const handleSelectCells = useCallback((ids: string[], multiSelect: boolean) => {
    if (multiSelect) {
      setSelectedCellIds((prev) => {
        const next = new Set(prev);
        ids.forEach((id) => {
          if (next.has(id)) {
            next.delete(id);
          } else {
            next.add(id);
          }
        });
        return Array.from(next);
      });
    } else {
      setSelectedCellIds(ids);
    }
  }, []);

  const handleSelectTitle = useCallback((selected: boolean) => {
    setIsTitleSelected(selected);
  }, []);

  // Reset selected cells to default grid template (clears individual overrides)
  const handleResetSelectedToDefault = useCallback(() => {
    if (selectedCellIds.length === 0) return;

    updateProjectWithHistory((prev) => ({
      ...prev,
      cells: prev.cells.map((cell) =>
        selectedCellIds.includes(cell.id)
          ? {
              ...cell,
              override: undefined,
            }
          : cell
      ),
      updatedAt: Date.now(),
    }));
  }, [selectedCellIds, updateProjectWithHistory]);

  // Update title position offset
  const handleUpdateTitleOffset = useCallback(
    (xOffset: number, yOffset: number) => {
      setProject((prev) => ({
        ...prev,
        title: {
          ...prev.title,
          xOffset,
          yOffset,
        },
      }));
    },
    []
  );

  // Update title config
  const handleUpdateTitleConfig = useCallback(
    (updates: Partial<TitleConfig>) => {
      updateProjectWithHistory((prev) => ({
        ...prev,
        title: {
          ...prev.title,
          ...updates,
        },
        updatedAt: Date.now(),
      }));
    },
    [updateProjectWithHistory]
  );

  // Update cell override
  const handleUpdateCellOverride = useCallback(
    (cellId: string, updates: Partial<NonNullable<YearCell['override']>>) => {
      setProject((prev) => ({
        ...prev,
        cells: prev.cells.map((c) =>
          c.id === cellId
            ? {
                ...c,
                override: {
                  ...c.override,
                  ...updates,
                },
              }
            : c
        ),
      }));
    },
    []
  );

  // Apply chosen champion image to all selected cells
  const handleApplyImageToSelection = useCallback(
    (chosenImage: ImageBankItem | null) => {
      if (selectedCellIds.length === 0) return;

      updateProjectWithHistory((prev) => ({
        ...prev,
        cells: prev.cells.map((c) => {
          if (selectedCellIds.includes(c.id)) {
            return {
              ...c,
              imageId: chosenImage ? chosenImage.id : null,
              championName: chosenImage ? chosenImage.name : undefined,
              customImageUrl: chosenImage ? chosenImage.url : undefined,
            };
          }
          return c;
        }),
        updatedAt: Date.now(),
      }));
    },
    [selectedCellIds, updateProjectWithHistory]
  );

  // Image Bank Management Handlers
  const handleAddImagesToBank = useCallback(
    (newItems: ImageBankItem[]) => {
      updateProjectWithHistory((prev) => ({
        ...prev,
        imageBank: [...prev.imageBank, ...newItems],
        updatedAt: Date.now(),
      }));
    },
    [updateProjectWithHistory]
  );

  const handleUpdateImageInBank = useCallback(
    (id: string, updatedName: string) => {
      updateProjectWithHistory((prev) => ({
        ...prev,
        imageBank: prev.imageBank.map((img) => (img.id === id ? { ...img, name: updatedName } : img)),
        cells: prev.cells.map((c) => (c.imageId === id ? { ...c, championName: updatedName } : c)),
        updatedAt: Date.now(),
      }));
    },
    [updateProjectWithHistory]
  );

  const handleDeleteImageFromBank = useCallback(
    (id: string) => {
      updateProjectWithHistory((prev) => {
        const targetImg = prev.imageBank.find((img) => img.id === id);
        return {
          ...prev,
          imageBank: prev.imageBank.filter((img) => img.id !== id),
          cells: prev.cells.map((c) => {
            const isMatch =
              c.imageId === id ||
              (targetImg && (c.customImageUrl === targetImg.url || (c.championName && c.championName === targetImg.name)));
            if (isMatch) {
              return {
                ...c,
                imageId: null,
                championName: undefined,
                customImageUrl: undefined,
              };
            }
            return c;
          }),
          updatedAt: Date.now(),
        };
      });
    },
    [updateProjectWithHistory]
  );

  const handleDeleteMultipleImagesFromBank = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      const idSet = new Set(ids);

      updateProjectWithHistory((prev) => {
        const targetImages = prev.imageBank.filter((img) => idSet.has(img.id));
        const urlSet = new Set(targetImages.map((img) => img.url));
        const nameSet = new Set(targetImages.map((img) => img.name.toLowerCase()));

        return {
          ...prev,
          imageBank: prev.imageBank.filter((img) => !idSet.has(img.id)),
          cells: prev.cells.map((c) => {
            const isMatch =
              (c.imageId && idSet.has(c.imageId)) ||
              (c.customImageUrl && urlSet.has(c.customImageUrl)) ||
              (c.championName && nameSet.has(c.championName.toLowerCase()));

            if (isMatch) {
              return {
                ...c,
                imageId: null,
                championName: undefined,
                customImageUrl: undefined,
              };
            }
            return c;
          }),
          updatedAt: Date.now(),
        };
      });
    },
    [updateProjectWithHistory]
  );

  const selectionTitle =
    selectedCellIds.length === 1
      ? `Ano ${project.cells.find((c) => c.id === selectedCellIds[0])?.year}`
      : `${selectedCellIds.length} anos selecionados`;

  const primarySelectedCell = project.cells.find((c) => c.id === selectedCellIds[0]);

  return (
    <div className="flex flex-col h-screen w-screen bg-neutral-950 text-neutral-100 overflow-hidden font-sans">
      {/* 3-Zone Top Navigation Bar */}
      <Navbar
        currentView={currentView}
        onSwitchView={setCurrentView}
        projectName={project.name}
        folderName={folders.find((f) => f.id === (project.folderId || 'folder_geral'))?.name}
        dimensionsText={`${project.canvas.width}×${project.canvas.height} px`}
        onOpenProjectsManager={() => setIsProjectsManagerOpen(true)}
        onOpenCanvasDimensions={() => setIsCanvasDimensionsOpen(true)}
        onOpenNewProject={() => setIsProjectWizardOpen(true)}
        onOpenImageBank={() => setIsImageBankOpen(true)}
        onOpenTitleEditor={() => setIsTitleEditorOpen(true)}
        onOpenExport={() => {
          setSelectedCellIds([]);
          setIsTitleSelected(false);
          setIsExportOpen(true);
        }}
        onOpenSaveProject={() => setIsSaveModalOpen(true)}
        isSavedRecently={isSavedRecently}
        imageCount={project.imageBank.length}
        canUndo={historyPast.length > 0}
        canRedo={historyFuture.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        isMobileSidebarOpen={isMobileSidebarOpen}
        onToggleMobileSidebar={() => setIsMobileSidebarOpen((o) => !o)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden relative">
        {currentView === 'home' && (
          <HomeScreen
            onStartNewWithTemplate={(newProj) => {
              handleFinishWizard(newProj);
            }}
            onOpenExistingProject={(existingProj) => {
              handleSwitchProject(existingProj);
            }}
            onSelectProjectInMode={handleSelectProjectInMode}
            hasSavedProject={!!project}
            savedProjectName={project.name}
            onContinueCurrent={() => setCurrentView('editor')}
            savedProjects={projects}
            folders={folders}
            onOpenProjectWizard={(folderId?: string) => {
              setWizardInitialFolderId(folderId);
              setIsProjectWizardOpen(true);
            }}
            onOpenProjectsManager={() => setIsProjectsManagerOpen(true)}
            activeProjectId={project.id}
          />
        )}

        {currentView === 'editor' && (
          <>
            {/* Interactive Canvas Workspace */}
            <CanvasWorkspace
              project={project}
              selectedCellIds={selectedCellIds}
              isTitleSelected={isTitleSelected}
              onSelectCells={handleSelectCells}
              onSelectTitle={handleSelectTitle}
              onOpenImagePickerForSelection={() => setIsImagePickerOpen(true)}
              onOpenTitleEditor={() => setIsTitleEditorOpen(true)}
              onResetSelectedToDefault={handleResetSelectedToDefault}
              onUpdateCellOverride={handleUpdateCellOverride}
              onUpdateTitleOffset={handleUpdateTitleOffset}
              zoom={zoom}
              setZoom={setZoom}
              onOpenCanvasDimensions={() => setIsCanvasDimensionsOpen(true)}
            />

            {/* Sidebar Controls Inspector: Desktop visible, Mobile as drawer */}
            <div
              className={`fixed md:relative top-14 md:top-0 right-0 bottom-0 z-40 md:z-auto transition-transform duration-300 md:translate-x-0 ${
                isMobileSidebarOpen ? 'translate-x-0' : 'translate-x-full md:translate-x-0'
              }`}
            >
              <SidebarControls
                project={project}
                onUpdateProject={updateProjectWithHistory}
                selectedCellIds={selectedCellIds}
                isTitleSelected={isTitleSelected}
                onOpenImagePicker={() => setIsImagePickerOpen(true)}
                onOpenImageBankModal={() => setIsImageBankOpen(true)}
                onOpenTitleEditor={() => setIsTitleEditorOpen(true)}
                onResetSelectedToDefault={handleResetSelectedToDefault}
                canUndo={historyPast.length > 0}
                canRedo={historyFuture.length > 0}
                onUndo={handleUndo}
                onRedo={handleRedo}
              />
            </div>
          </>
        )}

        {/* Spreadsheet / CSV Mode */}
        {currentView === 'spreadsheet' && (
          <SpreadsheetSection
            project={project}
            onUpdateProject={updateProjectWithHistory}
            onBackToEditor={() => setCurrentView('editor')}
            onOpenImagePickerForCell={(cellId) => {
              setSelectedCellIds([cellId]);
              setIsTitleSelected(false);
              setIsImagePickerOpen(true);
            }}
            onOpenImageBank={() => setIsImageBankOpen(true)}
          />
        )}

        {currentView === 'rankings' && (
          <RankingsSection
            project={project}
            allProjects={projects}
            folders={folders}
            onSelectProject={handleSwitchProject}
            onBackToEditor={() => setCurrentView('editor')}
          />
        )}
      </div>

      {/* Modal: Save Project (Salvar Completo na Nuvem & Pastas) */}
      <SaveProjectModal
        isOpen={isSaveModalOpen}
        onClose={() => setIsSaveModalOpen(false)}
        project={project}
        folders={folders}
        onSaveToBrowser={handleSaveProjectFromModal}
        onCreateFolder={handleCreateFolder}
        onRenameProject={(newName) => handleRenameProject(project.id, newName)}
        onImportProjectJson={handleImportJsonProject}
      />

      {/* Modal: Project Creation 3-Step Wizard */}
      <ProjectWizardModal
        isOpen={isProjectWizardOpen}
        onClose={() => setIsProjectWizardOpen(false)}
        onFinishCreateProject={handleFinishWizard}
        folders={folders}
        initialFolderId={wizardInitialFolderId}
      />

      {/* Modal: Projects & Folders Manager ("Nuvem do App") */}
      <ProjectsManagerModal
        isOpen={isProjectsManagerOpen}
        onClose={() => setIsProjectsManagerOpen(false)}
        projects={projects}
        folders={folders}
        activeProjectId={project.id}
        onSelectProjectInMode={handleSelectProjectInMode}
        onCreateNewProject={(folderId?: string) => {
          setWizardInitialFolderId(folderId);
          setIsProjectsManagerOpen(false);
          setIsProjectWizardOpen(true);
        }}
        onDuplicateProject={handleDuplicateProject}
        onDeleteProject={handleDeleteProject}
        onRenameProject={handleRenameProject}
        onMoveProjectToFolder={handleMoveProjectToFolder}
        onCreateFolder={handleCreateFolder}
        onRenameFolder={handleRenameFolder}
        onDeleteFolder={handleDeleteFolder}
        onImportBackup={refreshProjectsAndFolders}
      />

      {/* Modal: Dimensões da Imagem Final (Canvas) */}
      <CanvasDimensionsModal
        isOpen={isCanvasDimensionsOpen}
        onClose={() => setIsCanvasDimensionsOpen(false)}
        canvasConfig={project.canvas}
        onApplyDimensions={handleApplyDimensions}
      />

      {/* Modal: Alphabetical Image Picker */}
      <AlphabeticalImagePicker
        isOpen={isImagePickerOpen}
        onClose={() => setIsImagePickerOpen(false)}
        onSelectImage={handleApplyImageToSelection}
        imageBank={project.imageBank}
        selectedCount={selectedCellIds.length}
        selectionTitle={selectionTitle}
        currentImageId={primarySelectedCell?.imageId}
        onUploadNew={() => {
          setIsImagePickerOpen(false);
          setIsImageBankOpen(true);
        }}
        onDeleteImageFromBank={handleDeleteImageFromBank}
      />

      {/* Modal: Full Image Bank Management (Add images at any time!) */}
      <ImageBankModal
        isOpen={isImageBankOpen}
        onClose={() => setIsImageBankOpen(false)}
        imageBank={project.imageBank}
        cells={project.cells}
        onAddImages={handleAddImagesToBank}
        onUpdateImage={handleUpdateImageInBank}
        onDeleteImage={handleDeleteImageFromBank}
        onDeleteMultipleImages={handleDeleteMultipleImagesFromBank}
      />

      {/* Modal: Title Editor */}
      <TitleEditorModal
        isOpen={isTitleEditorOpen}
        onClose={() => setIsTitleEditorOpen(false)}
        titleConfig={project.title}
        onUpdateTitle={handleUpdateTitleConfig}
      />

      {/* Modal: Export (PDF, SVG, PNG) */}
      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        project={project}
        onOpenCanvasDimensions={() => setIsCanvasDimensionsOpen(true)}
      />
    </div>
  );
}
