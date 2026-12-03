import { useState } from 'react';
import { Package } from 'lucide-react';
import { cn } from '../../utils/cn';

interface ItemIconProps {
  itemId: string;
  alt?: string;
  className?: string;
}

export function ItemIcon({ itemId, alt, className }: ItemIconProps) {
  const [failed, setFailed] = useState(false);

  const parts = itemId.split(':');
  const ns = parts.length > 1 ? parts[0] : 'minecraft';
  const name = parts.length > 1 ? parts[1] : parts[0];

  if (failed || !name) {
    return (
      <Package
        className={cn('w-4 h-4 text-cobble-400 shrink-0', className)}
        aria-label={alt || name}
      />
    );
  }

  return (
    <img
      src={`/items/${ns}/${name}.png`}
      alt={alt || name}
      loading="lazy"
      onError={() => setFailed(true)}
      style={{ imageRendering: 'pixelated' }}
      className={cn('w-5 h-5 object-contain shrink-0 select-none', className)}
    />
  );
}
