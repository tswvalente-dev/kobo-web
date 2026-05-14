import { useState, useEffect, useCallback, useRef } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';
import { THEMES } from '../store/themes';
import type { ThemeColors, Theme } from '../store/themes';
import { getBookFile, getAllBooks, updateBookProgress, toggleBookmark } from '../store/db';
import type { Book } from '../store/db';

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString();

type BookMeta = Omit<Book, 'fileData'>;

interface Props {
  bookId: string;
  initialPage: number;
  colors: ThemeColors;
  theme: Theme;
  onBack: () => void;
  onChangeTheme: (t: Theme) => void;
}

export default function ReaderScreen({ bookId, initialPage, colors, theme, onBack, onChangeTheme }: Props) {
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [book, setBook] = useState<BookMeta | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [page, setPage] = useState(initialPage);
  const [showControls, setShowControls] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showBookmarks, setShowBookmarks] = useState(false);
  const [zoom, setZoom] = useState(1.0);
  const [bookmarks, setBookmarks] = useState<number[]>([]);
  const pageWidth = Math.min(window.innerWidth, 600);
  const controlsTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    getBookFile(bookId).then((data) => {
      if (!data) return;
      const blob = new Blob([data], { type: 'application/pdf' });
      setFileUrl(URL.createObjectURL(blob));
    });
    getAllBooks().then((books) => {
      const b = books.find(b => b.id === bookId);
      if (b) { setBook(b); setBookmarks(b.bookmarks); }
    });
    return () => { if (fileUrl) URL.revokeObjectURL(fileUrl); };
  }, [bookId]);

  const handlePageChange = useCallback(async (newPage: number) => {
    if (newPage < 1 || newPage > numPages) return;
    setPage(newPage);
    await updateBookProgress(bookId, newPage, numPages);
  }, [bookId, numPages]);

  const handleToggleBookmark = useCallback(async () => {
    const updated = await toggleBookmark(bookId, page);
    if (updated) setBookmarks(updated);
  }, [bookId, page]);

  const handleTap = () => {
    setShowControls(v => !v);
    if (controlsTimer.current) clearTimeout(controlsTimer.current);
    if (!showControls) {
      controlsTimer.current = setTimeout(() => setShowControls(false), 4000);
    }
  };

  const isBookmarked = bookmarks.includes(page);
  const progress = numPages > 0 ? page / numPages : 0;

  if (!fileUrl) {
    return (
      <div style={{ minHeight: '100dvh', backgroundColor: colors.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ color: colors.textMuted, fontSize: 16 }}>A carregar…</div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100dvh', backgroundColor: colors.bg, position: 'relative', userSelect: 'none' }}>

      {/* Top bar */}
      <div style={{
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 20,
        backgroundColor: colors.surface,
        borderBottom: `1px solid ${colors.border}`,
        transform: showControls ? 'translateY(0)' : 'translateY(-100%)',
        transition: 'transform 0.2s ease',
        display: 'flex', alignItems: 'center', padding: '12px 16px', gap: 12,
      }}>
        <button onClick={onBack} style={{ background: 'none', border: 'none', color: colors.accent, fontSize: 16, fontWeight: 600, cursor: 'pointer', padding: '4px 8px' }}>
          ‹ Voltar
        </button>
        <span style={{ flex: 1, color: colors.text, fontSize: 14, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {book?.title}
        </span>
        <button onClick={handleToggleBookmark} style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer' }}>
          {isBookmarked ? '🔖' : '🏷️'}
        </button>
        <button onClick={() => { setShowSettings(true); setShowControls(false); }} style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer' }}>
          ⚙️
        </button>
      </div>

      {/* PDF - tap to toggle controls */}
      <div onClick={handleTap} style={{ paddingTop: 0, display: 'flex', justifyContent: 'center', minHeight: '100dvh' }}>
        <Document
          file={fileUrl}
          onLoadSuccess={({ numPages: n }) => {
            setNumPages(n);
            updateBookProgress(bookId, page, n);
          }}
          loading={<div style={{ color: colors.textMuted, padding: 40 }}>A carregar PDF…</div>}
        >
          <Page
            pageNumber={page}
            width={pageWidth * zoom}
            renderTextLayer={true}
            renderAnnotationLayer={false}
          />
        </Document>
      </div>

      {/* Bottom bar */}
      <div style={{
        position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 20,
        backgroundColor: colors.surface,
        borderTop: `1px solid ${colors.border}`,
        transform: showControls ? 'translateY(0)' : 'translateY(100%)',
        transition: 'transform 0.2s ease',
        padding: '12px 16px 28px',
      }}>
        {/* Progress */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <span style={{ fontSize: 12, color: colors.textMuted, minWidth: 20, textAlign: 'center' }}>{page}</span>
          <div style={{ flex: 1, height: 4, backgroundColor: colors.bg, borderRadius: 2 }}>
            <div style={{ height: '100%', backgroundColor: colors.accent, width: `${progress * 100}%`, borderRadius: 2 }} />
          </div>
          <span style={{ fontSize: 12, color: colors.textMuted, minWidth: 20, textAlign: 'center' }}>{numPages}</span>
        </div>
        {/* Page controls */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <button
            onClick={() => handlePageChange(page - 1)}
            disabled={page <= 1}
            style={{
              flex: 1, padding: '10px', borderRadius: 8, border: `1px solid ${colors.border}`,
              backgroundColor: colors.bg, color: colors.text, fontSize: 20, cursor: 'pointer',
              opacity: page <= 1 ? 0.3 : 1,
            }}
          >
            ‹
          </button>
          <span style={{ color: colors.textMuted, fontSize: 13, flexShrink: 0 }}>
            {Math.round(progress * 100)}%
          </span>
          <button
            onClick={() => { setShowBookmarks(true); setShowControls(false); }}
            style={{
              padding: '10px 14px', borderRadius: 8, border: `1px solid ${colors.border}`,
              backgroundColor: colors.bg, color: colors.accent, fontSize: 13, cursor: 'pointer',
            }}
          >
            🔖 {bookmarks.length}
          </button>
          <button
            onClick={() => handlePageChange(page + 1)}
            disabled={page >= numPages}
            style={{
              flex: 1, padding: '10px', borderRadius: 8, border: `1px solid ${colors.border}`,
              backgroundColor: colors.bg, color: colors.text, fontSize: 20, cursor: 'pointer',
              opacity: page >= numPages ? 0.3 : 1,
            }}
          >
            ›
          </button>
        </div>
      </div>

      {/* Settings panel */}
      {showSettings && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 30, backgroundColor: colors.overlay, display: 'flex', alignItems: 'flex-end' }}
          onClick={() => setShowSettings(false)}>
          <div style={{ width: '100%', backgroundColor: colors.surface, borderRadius: '20px 20px 0 0', padding: '24px 24px 40px' }}
            onClick={e => e.stopPropagation()}>
            <h3 style={{ color: colors.text, margin: '0 0 20px', fontSize: 18 }}>Definições</h3>

            <p style={{ color: colors.textMuted, fontSize: 13, margin: '0 0 10px' }}>Tema</p>
            <div style={{ display: 'flex', gap: 10, marginBottom: 24 }}>
              {(['day', 'sepia', 'night'] as Theme[]).map(t => (
                <button key={t} onClick={() => onChangeTheme(t)} style={{
                  flex: 1, padding: '12px 8px', borderRadius: 10,
                  backgroundColor: THEMES[t].bg, color: THEMES[t].text,
                  border: `2px solid ${theme === t ? colors.accent : THEMES[t].border}`,
                  cursor: 'pointer', fontSize: 13, fontWeight: 600,
                }}>
                  {t === 'day' ? '☀️ Dia' : t === 'sepia' ? '📜 Sépia' : '🌙 Noite'}
                </button>
              ))}
            </div>

            <p style={{ color: colors.textMuted, fontSize: 13, margin: '0 0 10px' }}>Zoom — {zoom.toFixed(1)}x</p>
            <div style={{ display: 'flex', gap: 8 }}>
              {[0.8, 1.0, 1.2, 1.5, 2.0].map(z => (
                <button key={z} onClick={() => setZoom(z)} style={{
                  flex: 1, padding: '10px 4px', borderRadius: 8,
                  backgroundColor: colors.bg, color: colors.text,
                  border: `2px solid ${zoom === z ? colors.accent : colors.border}`,
                  cursor: 'pointer', fontSize: 13,
                }}>
                  {z}x
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Bookmarks panel */}
      {showBookmarks && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 30, backgroundColor: colors.overlay, display: 'flex', alignItems: 'flex-end' }}
          onClick={() => setShowBookmarks(false)}>
          <div style={{ width: '100%', backgroundColor: colors.surface, borderRadius: '20px 20px 0 0', padding: '24px 24px 40px', maxHeight: '70dvh', overflowY: 'auto' }}
            onClick={e => e.stopPropagation()}>
            <h3 style={{ color: colors.text, margin: '0 0 16px', fontSize: 18 }}>Marcadores</h3>
            {bookmarks.length === 0 ? (
              <p style={{ color: colors.textMuted, fontSize: 14, textAlign: 'center', padding: '20px 0' }}>
                Sem marcadores. Toca em 🏷️ para guardar uma página.
              </p>
            ) : (
              bookmarks.sort((a, b) => a - b).map(p => (
                <div key={p} onClick={() => { handlePageChange(p); setShowBookmarks(false); }} style={{
                  display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0',
                  borderBottom: `1px solid ${colors.border}`, cursor: 'pointer',
                }}>
                  <span style={{ fontSize: 18, color: colors.accent }}>🔖</span>
                  <span style={{ flex: 1, color: colors.text, fontSize: 15, fontWeight: 500 }}>Página {p}</span>
                  <span style={{ color: colors.textMuted, fontSize: 13 }}>
                    {numPages > 0 ? Math.round((p / numPages) * 100) : 0}%
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
