import { useState, useEffect } from 'react';
import LibraryScreen from './screens/LibraryScreen';
import ReaderScreen from './screens/ReaderScreen';
import { THEMES } from './store/themes';
import type { Theme } from './store/themes';
import { getSetting, setSetting } from './store/db';

const THEME_ICONS: Record<Theme, string> = { day: '☀️', sepia: '📜', night: '🌙' };

export default function App() {
  const [theme, setTheme] = useState<Theme>('day');
  const [openBook, setOpenBook] = useState<{ id: string; page: number } | null>(null);

  useEffect(() => {
    getSetting<Theme>('theme', 'day').then(setTheme);
  }, []);

  const changeTheme = (t: Theme) => {
    setTheme(t);
    setSetting('theme', t);
  };

  const colors = THEMES[theme];

  return (
    <div style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' }}>
      {openBook ? (
        <ReaderScreen
          bookId={openBook.id}
          initialPage={openBook.page}
          colors={colors}
          theme={theme}
          onBack={() => setOpenBook(null)}
          onChangeTheme={changeTheme}
        />
      ) : (
        <LibraryScreen
          colors={colors}
          onOpen={(id, page) => setOpenBook({ id, page })}
          onThemeClick={() => {
            const order: Theme[] = ['day', 'sepia', 'night'];
            const next = order[(order.indexOf(theme) + 1) % 3];
            changeTheme(next);
          }}
          themeIcon={THEME_ICONS[theme]}
        />
      )}
    </div>
  );
}
