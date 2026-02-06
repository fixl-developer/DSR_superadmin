import { cn } from '@/lib/utils';
import { Cloud, CloudOff, Loader2, Check } from 'lucide-react';

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

interface AutosaveIndicatorProps {
  status: SaveStatus;
  lastSaved?: Date | null;
  className?: string;
}

export function AutosaveIndicator({
  status,
  lastSaved,
  className,
}: AutosaveIndicatorProps) {
  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div
      className={cn(
        'autosave-indicator',
        status === 'saving' && 'saving',
        status === 'saved' && 'saved',
        className
      )}
    >
      {status === 'idle' && (
        <>
          <Cloud className="h-3.5 w-3.5" />
          <span>Draft</span>
        </>
      )}
      {status === 'saving' && (
        <>
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          <span>Saving...</span>
        </>
      )}
      {status === 'saved' && (
        <>
          <Check className="h-3.5 w-3.5" />
          <span>Saved {lastSaved && `at ${formatTime(lastSaved)}`}</span>
        </>
      )}
      {status === 'error' && (
        <>
          <CloudOff className="h-3.5 w-3.5 text-destructive" />
          <span className="text-destructive">Save failed</span>
        </>
      )}
    </div>
  );
}
