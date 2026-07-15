import { useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import {
  BookOpen,
  Check,
  ChevronDown,
  Columns3,
  FileText,
  FolderOpen,
  Menu,
  Minus,
  Moon,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Printer,
  RotateCcw,
  Sun,
  Type,
  X,
} from "lucide-react";
import { SAMPLE_MARKDOWN } from "./sample";

const SETTINGS_KEY = "markdowntown:settings";
const RECENTS_KEY = "markdowntown:recent-documents";
const MAX_RECENTS = 5;

const DEFAULT_SETTINGS = {
  theme: "light",
  fontSize: 18,
  measure: "standard",
  sidebarOpen: true,
};

function slugify(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[`*_~[\]()]/g, "")
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function getHeadings(markdown) {
  const headings = [];
  const seen = new Map();
  let inCodeBlock = false;

  markdown.split("\n").forEach((line) => {
    if (/^\s*(```|~~~)/.test(line)) {
      inCodeBlock = !inCodeBlock;
      return;
    }
    if (inCodeBlock) return;

    const match = /^(#{1,3})\s+(.+?)\s*#*$/.exec(line);
    if (!match) return;

    const text = match[2].replace(/[*_~`[\]]/g, "").replace(/\((.*?)\)/g, "");
    const baseId = slugify(text) || "section";
    const count = seen.get(baseId) ?? 0;
    seen.set(baseId, count + 1);
    headings.push({
      depth: match[1].length,
      text,
      id: count ? `${baseId}-${count}` : baseId,
    });
  });

  return headings;
}

function getInitialSettings() {
  try {
    return {
      ...DEFAULT_SETTINGS,
      ...JSON.parse(localStorage.getItem(SETTINGS_KEY)),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function getInitialRecents() {
  try {
    return JSON.parse(localStorage.getItem(RECENTS_KEY)) ?? [];
  } catch {
    return [];
  }
}

function formatDate(timestamp) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
  }).format(timestamp);
}

function getNodeText(node) {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(getNodeText).join("");
  return getNodeText(node?.props?.children);
}

function App() {
  const [document, setDocument] = useState({
    name: "Welcome.md",
    content: SAMPLE_MARKDOWN,
    updatedAt: Date.now(),
    isSample: true,
  });
  const [settings, setSettings] = useState(getInitialSettings);
  const [recents, setRecents] = useState(getInitialRecents);
  const [isDragging, setIsDragging] = useState(false);
  const [readerMenuOpen, setReaderMenuOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const fileInputRef = useRef(null);
  const dragDepth = useRef(0);
  const headings = useMemo(
    () => getHeadings(document.content),
    [document.content],
  );

  useEffect(() => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    window.document.documentElement.dataset.theme = settings.theme;
  }, [settings]);

  useEffect(() => {
    localStorage.setItem(RECENTS_KEY, JSON.stringify(recents));
  }, [recents]);

  useEffect(() => {
    function handleKeyDown(event) {
      if (!(event.metaKey || event.ctrlKey)) return;

      if (event.key.toLowerCase() === "o") {
        event.preventDefault();
        fileInputRef.current?.click();
      }
      if (event.key.toLowerCase() === "b") {
        event.preventDefault();
        setSettings((current) => ({
          ...current,
          sidebarOpen: !current.sidebarOpen,
        }));
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  function updateSettings(patch) {
    setSettings((current) => ({ ...current, ...patch }));
  }

  function openDocument(nextDocument, remember = true) {
    setDocument(nextDocument);
    setMobileSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: "instant" });

    if (!remember) return;
    setRecents((current) => [
      { ...nextDocument, isSample: false },
      ...current.filter((item) => item.name !== nextDocument.name),
    ].slice(0, MAX_RECENTS));
  }

  async function readFile(file) {
    if (!file) return;
    const extension = file.name.split(".").pop()?.toLowerCase();
    if (!["md", "markdown", "mdown", "mkd", "txt"].includes(extension)) {
      return;
    }

    openDocument({
      name: file.name,
      content: await file.text(),
      updatedAt: Date.now(),
      isSample: false,
    });
  }

  function handleDrop(event) {
    event.preventDefault();
    dragDepth.current = 0;
    setIsDragging(false);
    readFile(event.dataTransfer.files[0]);
  }

  function handleDragEnter(event) {
    event.preventDefault();
    dragDepth.current += 1;
    setIsDragging(true);
  }

  function handleDragLeave(event) {
    event.preventDefault();
    dragDepth.current -= 1;
    if (dragDepth.current === 0) setIsDragging(false);
  }

  function headingRenderer({ level, children }) {
    const text = getNodeText(children);
    const baseId = slugify(text) || "section";
    const count = renderedHeadingIds.get(baseId) ?? 0;
    renderedHeadingIds.set(baseId, count + 1);
    const Tag = `h${level}`;
    return <Tag id={count ? `${baseId}-${count}` : baseId}>{children}</Tag>;
  }

  const renderedHeadingIds = new Map();
  const markdownComponents = {
    h1: (props) => headingRenderer({ level: 1, ...props }),
    h2: (props) => headingRenderer({ level: 2, ...props }),
    h3: (props) => headingRenderer({ level: 3, ...props }),
    a: ({ children, ...props }) => (
      <a {...props} target="_blank" rel="noreferrer">
        {children}
      </a>
    ),
    input: (props) => <input {...props} disabled />,
  };

  return (
    <div
      className={`app-shell ${settings.sidebarOpen ? "" : "sidebar-collapsed"}`}
      onDragEnter={handleDragEnter}
      onDragOver={(event) => event.preventDefault()}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <header className="topbar">
        <div className="brand">
          <button
            className="icon-button mobile-only"
            type="button"
            title="Open navigation"
            onClick={() => setMobileSidebarOpen(true)}
          >
            <Menu size={19} />
          </button>
          <div className="brand-mark" aria-hidden="true">
            <BookOpen size={18} strokeWidth={2.2} />
          </div>
          <span>Markdowntown</span>
        </div>

        <div className="document-title" title={document.name}>
          <FileText size={16} />
          <span>{document.name}</span>
          {!document.isSample && <span className="saved-dot" title="Saved locally" />}
        </div>

        <div className="toolbar">
          <button
            className="button open-button"
            type="button"
            onClick={() => fileInputRef.current?.click()}
          >
            <FolderOpen size={17} />
            <span>Open</span>
          </button>
          <button
            className="icon-button"
            type="button"
            title="Print document"
            onClick={() => window.print()}
          >
            <Printer size={18} />
          </button>
          <div className="menu-wrap">
            <button
              className={`icon-button ${readerMenuOpen ? "active" : ""}`}
              type="button"
              title="Reading settings"
              aria-expanded={readerMenuOpen}
              onClick={() => setReaderMenuOpen((open) => !open)}
            >
              <Type size={18} />
              <ChevronDown size={13} />
            </button>
            {readerMenuOpen && (
              <ReaderMenu
                settings={settings}
                updateSettings={updateSettings}
                close={() => setReaderMenuOpen(false)}
              />
            )}
          </div>
          <button
            className="icon-button desktop-only"
            type="button"
            title={settings.sidebarOpen ? "Hide sidebar" : "Show sidebar"}
            onClick={() =>
              updateSettings({ sidebarOpen: !settings.sidebarOpen })
            }
          >
            {settings.sidebarOpen ? (
              <PanelLeftClose size={18} />
            ) : (
              <PanelLeftOpen size={18} />
            )}
          </button>
        </div>
        <input
          ref={fileInputRef}
          className="visually-hidden"
          type="file"
          accept=".md,.markdown,.mdown,.mkd,.txt,text/markdown,text/plain"
          onChange={(event) => {
            readFile(event.target.files[0]);
            event.target.value = "";
          }}
        />
      </header>

      <Sidebar
        headings={headings}
        recents={recents}
        documentName={document.name}
        onOpen={openDocument}
        openFilePicker={() => fileInputRef.current?.click()}
        className={mobileSidebarOpen ? "mobile-open" : ""}
        closeMobile={() => setMobileSidebarOpen(false)}
      />

      <main className="reader">
        <article
          className={`markdown-body measure-${settings.measure}`}
          style={{ "--reader-font-size": `${settings.fontSize}px` }}
        >
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            rehypePlugins={[rehypeHighlight]}
            components={markdownComponents}
          >
            {document.content}
          </ReactMarkdown>
        </article>
        <footer className="reader-footer">
          <span>{document.content.trim().split(/\s+/).filter(Boolean).length} words</span>
          <span>{Math.max(1, Math.ceil(document.content.trim().split(/\s+/).filter(Boolean).length / 220))} min read</span>
        </footer>
      </main>

      {mobileSidebarOpen && (
        <button
          className="scrim"
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {isDragging && (
        <div className="drop-overlay">
          <div className="drop-target">
            <FileText size={28} />
            <strong>Drop to open</strong>
            <span>Markdown or text</span>
          </div>
        </div>
      )}
    </div>
  );
}

function Sidebar({
  headings,
  recents,
  documentName,
  onOpen,
  openFilePicker,
  className,
  closeMobile,
}) {
  return (
    <aside className={`sidebar ${className}`}>
      <div className="sidebar-mobile-header">
        <span>Library</span>
        <button
          className="icon-button"
          type="button"
          title="Close navigation"
          onClick={closeMobile}
        >
          <X size={18} />
        </button>
      </div>

      <section className="sidebar-section">
        <div className="section-heading">
          <span>On this page</span>
          <span>{headings.length}</span>
        </div>
        <nav className="outline" aria-label="Document outline">
          {headings.length > 0 ? (
            headings.map((heading) => (
              <a
                key={heading.id}
                href={`#${heading.id}`}
                className={`depth-${heading.depth}`}
                onClick={closeMobile}
              >
                {heading.text}
              </a>
            ))
          ) : (
            <span className="empty-label">No headings</span>
          )}
        </nav>
      </section>

      <section className="sidebar-section recent-section">
        <div className="section-heading">
          <span>Recent</span>
        </div>
        <div className="recent-list">
          {recents.map((item) => (
            <button
              type="button"
              className={`recent-item ${item.name === documentName ? "selected" : ""}`}
              key={`${item.name}-${item.updatedAt}`}
              onClick={() => onOpen(item, false)}
            >
              <FileText size={16} />
              <span className="recent-name">{item.name}</span>
              <span className="recent-date">{formatDate(item.updatedAt)}</span>
            </button>
          ))}
          {recents.length === 0 && (
            <button className="recent-empty" type="button" onClick={openFilePicker}>
              <FolderOpen size={17} />
              <span>Open your first file</span>
            </button>
          )}
        </div>
      </section>

      <div className="privacy-note">
        <Check size={14} />
        <span>Files stay on this device</span>
      </div>
    </aside>
  );
}

function ReaderMenu({ settings, updateSettings, close }) {
  const menuRef = useRef(null);

  useEffect(() => {
    function handlePointerDown(event) {
      if (!menuRef.current?.contains(event.target)) close();
    }
    function handleKeyDown(event) {
      if (event.key === "Escape") close();
    }
    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [close]);

  return (
    <div className="reader-menu" ref={menuRef}>
      <div className="menu-label">Text size</div>
      <div className="stepper">
        <button
          type="button"
          title="Decrease text size"
          disabled={settings.fontSize <= 15}
          onClick={() => updateSettings({ fontSize: settings.fontSize - 1 })}
        >
          <Minus size={16} />
        </button>
        <span>{settings.fontSize}px</span>
        <button
          type="button"
          title="Increase text size"
          disabled={settings.fontSize >= 24}
          onClick={() => updateSettings({ fontSize: settings.fontSize + 1 })}
        >
          <Plus size={16} />
        </button>
      </div>

      <div className="menu-label">Page width</div>
      <div className="segmented-control">
        <button
          type="button"
          className={settings.measure === "narrow" ? "selected" : ""}
          title="Narrow page"
          onClick={() => updateSettings({ measure: "narrow" })}
        >
          <MoreHorizontal size={17} />
        </button>
        <button
          type="button"
          className={settings.measure === "standard" ? "selected" : ""}
          title="Standard page"
          onClick={() => updateSettings({ measure: "standard" })}
        >
          <Columns3 size={17} />
        </button>
        <button
          type="button"
          className={settings.measure === "wide" ? "selected" : ""}
          title="Wide page"
          onClick={() => updateSettings({ measure: "wide" })}
        >
          <PanelLeftOpen size={17} />
        </button>
      </div>

      <div className="menu-label">Appearance</div>
      <div className="segmented-control theme-control">
        <button
          type="button"
          className={settings.theme === "light" ? "selected" : ""}
          onClick={() => updateSettings({ theme: "light" })}
        >
          <Sun size={16} />
          Light
        </button>
        <button
          type="button"
          className={settings.theme === "dark" ? "selected" : ""}
          onClick={() => updateSettings({ theme: "dark" })}
        >
          <Moon size={16} />
          Dark
        </button>
      </div>

      <button
        type="button"
        className="reset-button"
        onClick={() => updateSettings(DEFAULT_SETTINGS)}
      >
        <RotateCcw size={15} />
        Reset
      </button>
    </div>
  );
}

export default App;
