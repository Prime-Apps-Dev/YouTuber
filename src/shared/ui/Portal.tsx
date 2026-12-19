import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

export interface PortalProps {
  children: React.ReactNode;
  container?: Element | null;
}

/**
 * Shared Portal component that mounts children into document.body
 * ensuring dropdowns, tooltips, and modals float completely above
 * all clipping contexts and overflow-hidden containers.
 */
export const Portal: React.FC<PortalProps> = ({ children, container }) => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, []);

  if (!mounted || typeof document === 'undefined') {
    return null;
  }

  const target = container || document.body;
  return createPortal(children, target);
};
