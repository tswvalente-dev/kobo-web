import { useState, useEffect, useRef } from 'react';
import type { ThemeColors } from '../store/themes';
import { getAllBooks, addBook, removeBook } from '../store/db';
import type { Book } from '../store/db';

type BookMeta = Omit<Book, 'fileData'>;

interface Props {
  colors: ThemeColors;
  onOpen: (id: string, page: number) => void;
  onThemeClick: () => void;
  themeIcon: string;
}

export default function LibraryScreen({ colors, onOpen, onThemeClick, themeIcon }: Props) {
  const [books, setBooks] = useState<BookMeta[]>([]);
  const [loading, setLoading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const reload = () => getAllBooks().then(setBooks);

  useEffect(() => { reload(); }, []);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    try {
      const buffer = await file.arrayBuffer();
      const title = file.name.replace(/\.pdf$/i, '');
      await addBook(title, buffer);
      await reload();
    } finally {
      setLoading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleRemove = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!confirm('Remover este livro?')) return;
    await removeBook(id);
    await reload();
  };

  const progress = (b: BookMeta) =>
    b.totalPages > 0 ? Math.round((b.currentPage / b.totalPages) * 100) : 0;

  return (
    <div style={{ minHeight: '100dvh', backgroundColor: colors.bg, display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '16px 20px', borderBottom: `1px solid ${colors.border}`,
        backgroundColor: colors.bg, position: 'sticky', top: 0, zIndex: 10,
      }}>
        <div style={{ fontSize: 22, fontWeight: 700, color: colors.accent, letterSpacing: 0.5 }}>
          📚 Biblioteca
        </div>
        <button onClick={onThemeClick} style={{
          background: 'none', border: 'none', fontSize: 24, cursor: 'pointer', padding: 4,
        }}>
          {themeIcon}
        </button>
      </div>

      {/* Content */}
      <div style={{ flex: 1, padding: '16px', overflowY: 'auto' }}>
        {books.length === 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: 12 }}>
            <span style={{ fontSize: 64 }}>📖</span>
            <p style={{ color: colors.text, fontSize: 18, fontWeight: 600, margin: 0 }}>Biblioteca vazia</p>
            <p style={{ color: colors.textMuted, fontSize: 14, textAlign: 'center', margin: 0 }}>
              Toca em + para adicionar um PDF do teu telemóvel
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {books.map((book) => (
              <div
                key={book.id}
                onClick={() => onOpen(book.id, book.currentPage)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 0,
                  backgroundColor: colors.surface, borderRadius: 12,
                  overflow: 'hidden', cursor: 'pointer',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
                }}
              >
                {/* Spine */}
                <div style={{ width: 6, alignSelf: 'stretch', backgroundColor: colors.accent, flexShrink: 0 }} />
                {/* Content */}
                <div style={{ flex: 1, padding: '14px 16px' }}>
                  <div style={{ fontWeight: 600, fontSize: 16, color: colors.text, marginBottom: 10, lineHeight: 1.3 }}>
                    {book.title}
                  </div>
                  {/* Progress bar */}
                  <div style={{ height: 4, backgroundColor: colors.bg, borderRadius: 2, overflow: 'hidden', marginBottom: 6 }}>
                    <div style={{ height: '100%', backgroundColor: colors.accent, width: `${progress(book)}%`, borderRadius: 2, transition: 'width 0.3s' }} />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 12, color: colors.textMuted }}>
                      {book.totalPages > 0 ? `Pág. ${book.currentPage} / ${book.totalPages}` : 'Não iniciado'}
                    </span>
                    {book.bookmarks.length > 0 && (
                      <span style={{ fontSize: 12, color: colors.accent }}>
                        🔖 {book.bookmarks.length}
                      </span>
                    )}
                  </div>
                </div>
                {/* Remove */}
                <button
                  onClick={(e) => handleRemove(e, book.id)}
                  style={{
                    background: 'none', border: 'none', cursor: 'pointer',
                    padding: '14px 14px', color: colors.textMuted, fontSize: 18,
                  }}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* FAB */}
      <input ref={fileRef} type="file" accept="application/pdf" style={{ display: 'none' }} onChange={handleFile} />
      <button
        onClick={() => fileRef.current?.click()}
        disabled={loading}
        style={{
          position: 'fixed', bottom: 28, right: 24,
          width: 60, height: 60, borderRadius: 30,
          backgroundColor: colors.accent, color: '#fff',
          border: 'none', fontSize: 32, cursor: 'pointer',
          boxShadow: '0 4px 16px rgba(0,0,0,0.25)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}
      >
        {loading ? '…' : '+'}
      </button>
    </div>
  );
}
