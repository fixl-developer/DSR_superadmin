import { useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '@/contexts/ThemeContext';

interface ShortcutHandler {
  key: string;
  ctrl?: boolean;
  shift?: boolean;
  alt?: boolean;
  handler: () => void;
  description: string;
}

export function useKeyboardShortcuts() {
  const navigate = useNavigate();
  const { setTheme, resolvedTheme } = useTheme();

  const shortcuts: ShortcutHandler[] = [
    {
      key: 'd',
      ctrl: true,
      handler: () => navigate('/dashboard'),
      description: 'Go to Dashboard',
    },
    {
      key: 'n',
      ctrl: true,
      handler: () => navigate('/dsr/new'),
      description: 'New DSR',
    },
    {
      key: 'w',
      ctrl: true,
      shift: true,
      handler: () => navigate('/wsr/new'),
      description: 'New WSR',
    },
    {
      key: 't',
      ctrl: true,
      shift: true,
      handler: () => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark'),
      description: 'Toggle Theme',
    },
    {
      key: '/',
      ctrl: true,
      handler: () => {
        // Focus search input if exists
        const searchInput = document.querySelector('[data-search-input]') as HTMLInputElement;
        if (searchInput) {
          searchInput.focus();
        }
      },
      description: 'Focus Search',
    },
  ];

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      // Ignore if typing in input/textarea
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement
      ) {
        // Allow Escape to blur
        if (event.key === 'Escape') {
          (event.target as HTMLElement).blur();
        }
        return;
      }

      for (const shortcut of shortcuts) {
        const ctrlMatch = shortcut.ctrl ? event.ctrlKey || event.metaKey : !event.ctrlKey && !event.metaKey;
        const shiftMatch = shortcut.shift ? event.shiftKey : !event.shiftKey;
        const altMatch = shortcut.alt ? event.altKey : !event.altKey;

        if (
          event.key.toLowerCase() === shortcut.key.toLowerCase() &&
          ctrlMatch &&
          shiftMatch &&
          altMatch
        ) {
          event.preventDefault();
          shortcut.handler();
          return;
        }
      }
    },
    [shortcuts]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  return { shortcuts };
}
