// The sky that holds the tree and the page text, side by side or stacked.
import { options, daySky } from '../config/site';
import { useTheme } from '../theme';
export default function World({ sky, className = '', children }) {
  const colors = useTheme() === 'light' ? daySky[sky] : options.sky[sky];
  return <div className={`world ${className}`} style={{ '--sky': `linear-gradient(${colors.join(',')})`, background: 'var(--sky)' }}>{children}</div>;
}
