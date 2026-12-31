import { useState } from 'react';
import {
  Clock,
  Copy,
  Film,
  FolderOpen,
  Grid3x3,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { SorevexLogo } from '../icons/SorevexLogo';

export interface SavedProjectMeta {
  id: string;
  title: string;
  width: number;
  height: number;
  fps: number;
  frameCount: number;
  layerCount: number;
  updatedAt: number;
  thumbnail: string;
}

interface ProjectsViewProps {
  projects: SavedProjectMeta[];
  activeProjectId: string;
  onOpenProject: (id: string) => void;
  onCreateProject: (opts: { width: number; height: number; background: string | 'transparent'; title?: string }) => void;
  onOpenNewDialog: () => void;
  onDuplicateProject: (id: string) => void;
  onDeleteProject: (id: string) => void;
  onRenameProject: (id: string, title: string) => void;
  onOpenRepo: () => void;
}

const QUICK_TEMPLATES = [
  { label: 'Icon', size: '16 × 16', width: 16, height: 16, bg: '#ffffff' },
  { label: 'Sprite', size: '32 × 32', width: 32, height: 32, bg: '#ffffff' },
  { label: 'Character', size: '64 × 64', width: 64, height: 64, bg: '#ffffff' },
  { label: 'Scene', size: '128 × 128', width: 128, height: 128, bg: '#1a1c2c' },
];

function formatTimeAgo(ts: number): string {
  const diff = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return new Date(ts).toLocaleDateString();
}

export function ProjectsView({
  projects,
  activeProjectId,
  onOpenProject,
  onCreateProject,
  onOpenNewDialog,
  onDuplicateProject,
  onDeleteProject,
  onRenameProject,
  onOpenRepo,
}: ProjectsViewProps) {
  const [query, setQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');

  const filtered = projects.filter((p) =>
    p.title.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-[#1e2124]">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-8">
        {/* Hero Header */}
        <header className="flex flex-col gap-5 rounded-2xl border border-[#343a40] bg-[#262a2e] p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#3daee9]/35 bg-[#1b1f23]">
              <SorevexLogo className="h-7 w-7" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-[#eff0f1]">
                Sorevex Projects
              </h1>
              <p className="mt-1 max-w-xl text-xs leading-relaxed text-[#9ea6af]">
                Create, manage, and animate pixel art sprite projects with zero-AA brushes, ordered Krita dither patterns, and a live frame-thumbnail timeline.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenRepo}
              className="flex h-9 items-center gap-1.5 rounded-lg border border-[#3f464e] bg-[#2f343a] px-3.5 text-xs font-medium text-[#dce2e8] transition-colors hover:border-[#3daee9]"
            >
              <FolderOpen className="h-3.5 w-3.5" />
              <span>Browse Repo</span>
            </button>
            <button
              type="button"
              onClick={onOpenNewDialog}
              className="flex h-9 items-center gap-1.5 rounded-lg bg-[#3daee9] px-4 text-xs font-semibold text-[#11151a] transition-colors hover:bg-[#52b8ee]"
            >
              <Plus className="h-4 w-4" />
              <span>New Project</span>
            </button>
          </div>
        </header>

        {/* Quick Blank Pixel Templates */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#dce2e8]">Start Blank Sprite</h2>
            <span className="text-[11px] text-[#838b94]">No sample images · Ready to animate</span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {QUICK_TEMPLATES.map((tpl) => (
              <button
                key={tpl.label}
                type="button"
                onClick={() =>
                  onCreateProject({
                    width: tpl.width,
                    height: tpl.height,
                    background: tpl.bg,
                    title: `${tpl.label.toLowerCase()}-${tpl.width}.svx`,
                  })
                }
                className="group flex items-center gap-3 rounded-xl border border-[#343a40] bg-[#262a2e] p-3.5 text-left transition-all hover:border-[#3daee9] hover:bg-[#2b3137]"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#3d444c] bg-[#1b1e21] text-[#3daee9] transition-colors group-hover:bg-[#3daee9]/15">
                  <Grid3x3 className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#eff0f1]">{tpl.label}</div>
                  <div className="font-mono text-[10.5px] tabular-nums text-[#8f979f]">
                    {tpl.size} px
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Saved Projects Grid */}
        <section className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-[#dce2e8]">Recent Projects</h2>
              <span className="rounded-md border border-[#363c43] bg-[#262a2e] px-2 py-0.5 font-mono text-[10px] tabular-nums text-[#9aa2aa]">
                {filtered.length}
              </span>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#767e87]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search projects..."
                aria-label="Search projects"
                className="h-8 w-full rounded-lg border border-[#343a40] bg-[#181b1e] pr-3 pl-9 text-xs text-[#eff0f1] placeholder-[#6e767f] focus:border-[#3daee9] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((project) => {
              const isActive = project.id === activeProjectId;
              const isEditing = editingId === project.id;

              return (
                <article
                  key={project.id}
                  onClick={() => onOpenProject(project.id)}
                  className={`group flex cursor-pointer flex-col overflow-hidden rounded-xl border bg-[#262a2e] transition-all ${
                    isActive
                      ? 'border-[#3daee9] ring-1 ring-[#3daee9]/35'
                      : 'border-[#343a40] hover:border-[#4c5661] hover:bg-[#2a2f34]'
                  }`}
                >
                  {/* Pixel Preview Thumbnail */}
                  <div className="canvas-checkerboard relative flex h-40 items-center justify-center overflow-hidden border-b border-[#1c1f22] p-3">
                    {project.thumbnail ? (
                      <img
                        src={project.thumbnail}
                        alt={project.title}
                        className="pixelated h-full w-full rounded-md object-contain shadow"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-1 text-[#68717a]">
                        <Film className="h-6 w-6" />
                        <span className="text-[10px]">Blank canvas</span>
                      </div>
                    )}
                    {isActive && (
                      <span className="absolute top-2.5 left-2.5 rounded-md bg-[#3daee9] px-2 py-0.5 text-[10px] font-semibold text-[#11151a]">
                        Open
                      </span>
                    )}
                    <span className="absolute right-2.5 bottom-2.5 rounded-md border border-[#1d2023] bg-[#202326]/90 px-2 py-0.5 font-mono text-[10px] tabular-nums text-[#dce2e8]">
                      {project.width}×{project.height}
                    </span>
                  </div>

                  {/* Card Info & Actions */}
                  <div className="flex flex-col gap-2.5 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      {isEditing ? (
                        <input
                          autoFocus
                          value={draftName}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => setDraftName(e.target.value)}
                          onBlur={() => {
                            if (draftName.trim()) onRenameProject(project.id, draftName.trim());
                            setEditingId(null);
                          }}
                          onKeyDown={(e) => {
                            e.stopPropagation();
                            if (e.key === 'Enter') {
                              if (draftName.trim()) onRenameProject(project.id, draftName.trim());
                              setEditingId(null);
                            } else if (e.key === 'Escape') {
                              setEditingId(null);
                            }
                          }}
                          className="h-6 w-full rounded-md border border-[#3daee9] bg-[#181b1e] px-2 text-xs text-[#eff0f1] focus:outline-none"
                        />
                      ) : (
                        <button
                          type="button"
                          onDoubleClick={(e) => {
                            e.stopPropagation();
                            setDraftName(project.title);
                            setEditingId(project.id);
                          }}
                          title="Click card to open · Double-click name to rename"
                          className="truncate text-left text-xs font-semibold text-[#eff0f1] hover:text-[#3daee9]"
                        >
                          {project.title}
                        </button>
                      )}

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDuplicateProject(project.id);
                          }}
                          title="Duplicate project"
                          aria-label="Duplicate project"
                          className="flex h-6 w-6 items-center justify-center rounded-md text-[#9aa2aa] hover:bg-[#363d44] hover:text-[#eff0f1]"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={projects.length <= 1}
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteProject(project.id);
                          }}
                          title="Delete project"
                          aria-label="Delete project"
                          className="flex h-6 w-6 items-center justify-center rounded-md text-[#9aa2aa] hover:bg-[#49292e] hover:text-[#ff9aa2] disabled:opacity-30"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[10.5px] text-[#8f979f]">
                      <span className="font-mono tabular-nums">
                        {project.frameCount}f · {project.fps} fps · {project.layerCount} layers
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        <span>{formatTimeAgo(project.updatedAt)}</span>
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {filtered.length === 0 && (
            <div className="rounded-xl border border-dashed border-[#3a4047] bg-[#23272b] py-10 text-center text-xs text-[#8f979f]">
              No matching projects found.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
