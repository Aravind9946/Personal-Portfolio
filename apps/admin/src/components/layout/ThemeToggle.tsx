import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../lib/theme';
import { Button } from '../ui';

/** Sun/moon icon button (DESIGN.md §5 "Theme toggle"). */
export function ThemeToggle() {
  const { theme, toggle } = useTheme();
  const Icon = theme === 'dark' ? Moon : Sun;
  return (
    <Button
      size="icon"
      variant="secondary"
      onClick={toggle}
      aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
    >
      <Icon aria-hidden="true" className="size-4" strokeWidth={1.5} />
    </Button>
  );
}
