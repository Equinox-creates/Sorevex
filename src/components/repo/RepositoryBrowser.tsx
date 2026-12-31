import { useMemo, useState } from 'react';
import {
  ChevronRight,
  Copy,
  Check,
  ExternalLink,
  FileCode2,
  FileText,
  Folder,
  FolderOpen,
  GitFork,
  RefreshCw,
  Search,
  Star,
} from 'lucide-react';
import snapshotRaw from '../../data/kritaRepoSnapshot.json';
import { RepoEntry, RepoSnapshot } from '../../types/studio';

const snapshot = snapshotRaw as unknown as RepoSnapshot;

const LANG_COLORS: Record<string, string> = {
  'C++': '#f34b7d',
  C: '#555555',
  Python: '#3572A5',
  CMake: '#DA3434',
  QML: '#44a51c',
  Shader: '#6e8c9e',
  'Objective-C++': '#6866fb',
  Shell: '#89e051',
  JavaScript: '#f1e05a',
  HTML: '#e34c26',
};

function formatBytes(bytes: number): string {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatNumber(n: number): string {
  return n.toLocaleString('en-US');
}

function getInitialEntries(path: string): RepoEntry[] | null {
  if (!path) return snapshot.root;
  if (path === 'libs') return snapshot.libs;
  if (path === 'plugins') return snapshot.plugins;
  if (path === 'krita') return snapshot.krita;
  return null;
}

export function RepositoryBrowser() {
  const [currentPath, setCurrentPath] = useState('');
  const [entriesCache, setEntriesCache] = useState<Record<string, RepoEntry[]>>({
    '': snapshot.root,
    libs: snapshot.libs,
    plugins: snapshot.plugins,
    krita: snapshot.krita,
  });
  const [selectedFile, setSelectedFile] = useState<string>('README.md');
  const [fileCache, setFileCache] = useState<Record<string, string>>({
    'README.md': snapshot.readme,
  });
  const [loadingDir, setLoadingDir] = useState(false);
  const [loadingFile, setLoadingFile] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [filterText, setFilterText] = useState('');
  const [copiedUrl, setCopiedUrl] = useState(false);

  const meta = snapshot.meta;

  const languageStats = useMemo(() => {
    const entries = Object.entries(snapshot.languages || {});
    const total = entries.reduce((sum, [, bytes]) => sum + bytes, 0);
    if (!total) return [];
    return entries
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, bytes]) => ({
        name,
        pct: (bytes / total) * 100,
        color: LANG_COLORS[name] || '#3daee9',
      }));
  }, []);

  const currentEntries = useMemo(() => {
    const list = entriesCache[currentPath] || getInitialEntries(currentPath) || [];
    const sorted = [...list].sort((a, b) => {
      if (a.type === 'dir' && b.type !== 'dir') return -1;
      if (a.type !== 'dir' && b.type === 'dir') return 1;
      return a.name.localeCompare(b.name);
    });
    const q = filterText.trim().toLowerCase();
    if (!q) return sorted;
    return sorted.filter((e) => e.name.toLowerCase().includes(q));
  }, [currentPath, entriesCache, filterText]);

  const openDirectory = async (path: string) => {
    setErrorMsg(null);
    setFilterText('');
    setCurrentPath(path);

    if (entriesCache[path]) return;

    setLoadingDir(true);
    try {
      const res = await fetch(
        `https://api.github.com/repos/${meta.full_name}/contents/${encodeURIComponent(path).replace(/%2F/g, '/')}`
      );
      if (!res.ok) {
        throw new Error(`GitHub returned ${res.status}`);
      }
      const raw = await res.json();
      if (Array.isArray(raw)) {
        const mapped: RepoEntry[] = raw.map((e: RepoEntry) => ({
          name: e.name,
          path: e.path,
          type: e.type,
          size: e.size || 0,
        }));
        setEntriesCache((prev) => ({ ...prev, [path]: mapped }));
      }
    } catch {
      setErrorMsg('Unable to fetch deeper directory contents from GitHub right now.');
    } finally {
      setLoadingDir(false);
    }
  };

  const openFile = async (entry: RepoEntry) => {
    setErrorMsg(null);
    setSelectedFile(entry.path);
    if (fileCache[entry.path] !== undefined) return;

    const lower = entry.name.toLowerCase();
    const isBinary = /\.(png|jpg|jpeg|gif|ico|webp|ttf|otf|woff2?|kra|zip|tar|gz|pdf|so|dll|exe|icns)$/.test(lower);
    if (isBinary) {
      setFileCache((prev) => ({
        ...prev,
        [entry.path]: `Binary asset (${formatBytes(entry.size)}). Open directly on GitHub to download or inspect.`,
      }));
      return;
    }

    setLoadingFile(true);
    try {
      const res = await fetch(
        `https://raw.githubusercontent.com/${meta.full_name}/${meta.default_branch}/${entry.path}`
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      setFileCache((prev) => ({
        ...prev,
        [entry.path]: text.slice(0, 60000),
      }));
    } catch {
      setErrorMsg(`Could not load "${entry.path}" from raw.githubusercontent.com.`);
    } finally {
      setLoadingFile(false);
    }
  };

  const breadcrumbs = currentPath ? currentPath.split('/') : [];
  const fileContent = fileCache[selectedFile] ?? '';
  const lines = fileContent.split('\n');
  const githubFileUrl = `https://github.com/${meta.full_name}/blob/${meta.default_branch}/${selectedFile}`;

  const handleCopyClone = () => {
    navigator.clipboard?.writeText(`https://github.com/${meta.full_name}.git`).catch(() => {});
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 1800);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#1e2023]">
      {/* Repo Summary Header */}
      <div className="shrink-0 border-b border-[#343940] bg-[#24272b] px-6 py-4">
        <div className="mx-auto flex max-w-7xl flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-lg font-semibold text-[#eff0f1]">
                <span>{meta.full_name}</span>
                <span className="text-xs font-normal text-[#8f969e]">·</span>
                <span className="font-mono text-xs font-normal text-[#9aa1a9]">
                  {meta.default_branch}
                </span>
              </div>
              <p className="mt-1 max-w-3xl text-xs leading-relaxed text-[#a8afb7]">
                {meta.description}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopyClone}
                className="flex h-8 items-center gap-1.5 rounded border border-[#3f444c] bg-[#2d3036] px-3 text-xs font-medium text-[#dce0e5] transition-colors hover:border-[#3daee9] hover:text-[#eff0f1]"
              >
                {copiedUrl ? <Check className="h-3.5 w-3.5 text-[#3daee9]" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedUrl ? 'Copied' : 'Copy git URL'}</span>
              </button>
              <a
                href={meta.html_url}
                target="_blank"
                rel="noreferrer"
                className="flex h-8 items-center gap-1.5 rounded bg-[#3daee9] px-3 text-xs font-semibold text-[#11151a] transition-colors hover:bg-[#52b8ee]"
              >
                <span>Open on GitHub</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          {/* Unboxed metadata row + language bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#9aa1a9]">
              <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-[#dce0e5]">
                <Star className="h-3.5 w-3.5 text-[#d9a45b]" />
                {formatNumber(meta.stargazers_count)} stars
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-[#dce0e5]">
                <GitFork className="h-3.5 w-3.5 text-[#9aa1a9]" />
                {formatNumber(meta.forks_count)} forks
              </span>
              <span aria-hidden="true">·</span>
              <span>License: {meta.license}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {Math.round(meta.size_kb / 1024)} MB repo
              </span>
            </div>

            {languageStats.length > 0 && (
              <div className="flex min-w-[260px] flex-col gap-1.5">
                <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-[#191b1d]">
                  {languageStats.map((l) => (
                    <div
                      key={l.name}
                      style={{ width: `${l.pct}%`, backgroundColor: l.color }}
                      title={`${l.name} ${l.pct.toFixed(1)}%`}
                    />
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10px] text-[#9aa1a9]">
                  {languageStats.slice(0, 4).map((l) => (
                    <span key={l.name} className="inline-flex items-center gap-1">
                      <span
                        className="inline-block h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: l.color }}
                      />
                      <span>{l.name}</span>
                      <span className="font-mono tabular-nums">{l.pct.toFixed(1)}%</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Split: Tree Explorer + Source Viewer */}
      <div className="mx-auto flex min-h-0 w-full max-w-7xl flex-1 overflow-hidden border-x border-[#31353c]">
        {/* Left Directory Tree */}
        <div className="flex w-72 shrink-0 flex-col border-r border-[#343940] bg-[#212327]">
          {/* Quick jumps & Breadcrumb */}
          <div className="flex flex-wrap items-center gap-1 border-b border-[#31353c] bg-[#26292d] px-3 py-2 text-[11px]">
            <button
              type="button"
              onClick={() => openDirectory('')}
              className={`font-medium hover:text-[#3daee9] ${
                currentPath === '' ? 'text-[#eff0f1]' : 'text-[#9aa1a9]'
              }`}
            >
              krita
            </button>
            {breadcrumbs.map((seg, i) => {
              const target = breadcrumbs.slice(0, i + 1).join('/');
              return (
                <span key={target} className="inline-flex items-center gap-1">
                  <ChevronRight className="h-3 w-3 text-[#686f78]" />
                  <button
                    type="button"
                    onClick={() => openDirectory(target)}
                    className={`hover:text-[#3daee9] ${
                      i === breadcrumbs.length - 1 ? 'font-medium text-[#eff0f1]' : 'text-[#9aa1a9]'
                    }`}
                  >
                    {seg}
                  </button>
                </span>
              );
            })}
          </div>

          <div className="flex items-center gap-1 border-b border-[#2e3238] px-2.5 py-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-2 h-3 w-3 -translate-y-1/2 text-[#6e757e]" />
              <input
                type="text"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Filter files..."
                className="h-7 w-full rounded border border-[#363b42] bg-[#191b1d] pr-2 pl-7 text-[11px] text-[#eff0f1] placeholder-[#686f78] focus:border-[#3daee9] focus:outline-none"
              />
            </div>
          </div>

          {/* Shortcut root folders */}
          {currentPath === '' && (
            <div className="flex items-center gap-1 border-b border-[#2e3238] px-2.5 py-1.5 text-[10px]">
              <span className="text-[#7d848d]">Jump:</span>
              {['libs', 'plugins', 'krita'].map((dir) => (
                <button
                  key={dir}
                  type="button"
                  onClick={() => openDirectory(dir)}
                  className="rounded px-1.5 py-0.5 font-mono text-[#3daee9] hover:bg-[#3daee9]/15"
                >
                  {dir}/
                </button>
              ))}
            </div>
          )}

          <div className="min-h-0 flex-1 overflow-y-auto divide-y divide-[#292d32]">
            {currentPath && (
              <button
                type="button"
                onClick={() => {
                  const parts = currentPath.split('/');
                  parts.pop();
                  openDirectory(parts.join('/'));
                }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs text-[#9aa1a9] hover:bg-[#2a2e34] hover:text-[#eff0f1]"
              >
                <FolderOpen className="h-3.5 w-3.5 text-[#3daee9]" />
                <span className="font-mono">..</span>
              </button>
            )}

            {loadingDir && (
              <div className="flex items-center gap-2 px-3 py-4 text-xs text-[#9aa1a9]">
                <RefreshCw className="h-3.5 w-3.5 animate-spin text-[#3daee9]" />
                <span>Loading directory...</span>
              </div>
            )}

            {!loadingDir &&
              currentEntries.map((entry) => {
                const isDir = entry.type === 'dir';
                const active = selectedFile === entry.path;
                return (
                  <button
                    key={entry.path}
                    type="button"
                    onClick={() => (isDir ? openDirectory(entry.path) : openFile(entry))}
                    className={`flex w-full items-center justify-between gap-2 px-3 py-1.5 text-left text-xs transition-colors ${
                      active
                        ? 'bg-[#2c3f4e] text-[#eff0f1]'
                        : 'text-[#c9cfd6] hover:bg-[#292d33] hover:text-[#eff0f1]'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      {isDir ? (
                        <Folder className="h-3.5 w-3.5 shrink-0 text-[#3daee9]" />
                      ) : entry.name.endsWith('.md') || entry.name.endsWith('.txt') ? (
                        <FileText className="h-3.5 w-3.5 shrink-0 text-[#9aa1a9]" />
                      ) : (
                        <FileCode2 className="h-3.5 w-3.5 shrink-0 text-[#9aa1a9]" />
                      )}
                      <span className="truncate font-mono text-[11px]">{entry.name}</span>
                    </span>
                    {!isDir && entry.size > 0 && (
                      <span className="shrink-0 font-mono text-[10px] tabular-nums text-[#777e87]">
                        {formatBytes(entry.size)}
                      </span>
                    )}
                  </button>
                );
              })}

            {!loadingDir && currentEntries.length === 0 && (
              <div className="px-3 py-6 text-center text-xs text-[#7d848d]">
                No entries match this filter.
              </div>
            )}
          </div>
        </div>

        {/* Right File Viewer */}
        <div className="flex min-w-0 flex-1 flex-col bg-[#181a1d]">
          <div className="flex h-10 shrink-0 items-center justify-between border-b border-[#31353c] bg-[#222529] px-4">
            <span className="truncate font-mono text-xs text-[#dce0e5]">{selectedFile}</span>
            <div className="flex items-center gap-3 shrink-0 text-[11px]">
              <span className="font-mono tabular-nums text-[#8b929b]">
                {lines.length} lines
              </span>
              <a
                href={githubFileUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[#3daee9] hover:underline"
              >
                <span>View on GitHub</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          {errorMsg && (
            <div className="border-b border-[#5b3438] bg-[#362023] px-4 py-2 text-xs text-[#f2a6ac]">
              {errorMsg}
            </div>
          )}

          <div className="min-h-0 flex-1 overflow-auto p-4">
            {loadingFile ? (
              <div className="flex items-center gap-2 text-xs text-[#9aa1a9]">
                <RefreshCw className="h-3.5 w-3.5 animate-spin text-[#3daee9]" />
                <span>Fetching {selectedFile}...</span>
              </div>
            ) : (
              <pre className="font-mono text-[12px] leading-relaxed text-[#d4d9df]">
                <table className="w-full border-collapse">
                  <tbody>
                    {lines.map((line, idx) => (
                      <tr key={idx} className="hover:bg-[#23272c]/70">
                        <td className="w-12 select-none pr-4 text-right align-top tabular-nums text-[#5d646d]">
                          {idx + 1}
                        </td>
                        <td className="whitespace-pre-wrap break-all">{line || ' '}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </pre>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
