import { useState, useEffect, useRef, useCallback } from 'react';

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

interface UseAutosaveOptions<T> {
  data: T;
  onSave: (data: T) => Promise<void>;
  interval?: number;
  key?: string;
}

export function useAutosave<T>({
  data,
  onSave,
  interval = 3000,
  key,
}: UseAutosaveOptions<T>) {
  const [status, setStatus] = useState<SaveStatus>('idle');
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const previousData = useRef<string>('');
  const timeoutRef = useRef<NodeJS.Timeout>();



  const saveData = useCallback(async () => {
    const serialized = JSON.stringify(data);

    // Skip if data hasn't changed
    if (serialized === previousData.current) {
      return;
    }

    setStatus('saving');

    try {
      // Save to localStorage first (instant)
      if (key) {
        localStorage.setItem(key, serialized);
      }

      // Then save to server
      await onSave(data);

      previousData.current = serialized;
      setStatus('saved');
      setLastSaved(new Date());

      // Reset to idle after 2 seconds
      setTimeout(() => setStatus('idle'), 2000);
    } catch (error) {
      console.error('Autosave failed:', error);
      setStatus('error');
    }
  }, [data, key, onSave]);

  // Debounced autosave
  useEffect(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = setTimeout(saveData, interval);

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [data, interval, saveData]);

  // Force save
  const forceSave = useCallback(async () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    await saveData();
  }, [saveData]);

  // Clear saved data
  const clearSaved = useCallback(() => {
    if (key) {
      localStorage.removeItem(key);
    }
    previousData.current = '';
    setLastSaved(null);
    setStatus('idle');
  }, [key]);

  return {
    status,
    lastSaved,
    forceSave,
    clearSaved,
  };
}
