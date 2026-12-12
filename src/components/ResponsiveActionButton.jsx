import React, { useEffect, useRef, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { useViewportTier } from '../hooks/useMobileViewport';

/**
 * Wraps a group of action buttons so mobile viewports (<640px) wrap cleanly
 * within 100% width instead of overflowing horizontally off-screen.
 */
export function MobileActionBar({ children, className = '' }) {
  return (
    <div className={`flex flex-wrap items-center gap-2 min-w-0 max-w-full ${className}`}>
      {children}
    </div>
  );
}

/**
 * Responsive Astryx Button with:
 * - Automatic mobile icon-only collapse (`mobileIconOnly`) or short label (`mobileLabel`)
 * - Alive icon morphing via `activeIcon` on toggle (`isActive`) or click feedback (`feedbackDurationMs`)
 */
export default function ResponsiveActionButton({
  label,
  mobileLabel,
  mobileIconOnly = false,
  icon,
  activeIcon,
  isActive = false,
  feedbackDurationMs = 1600,
  onClick,
  size = 'md',
  mobileSize,
  tooltip,
  ...rest
}) {
  const { isMobile } = useViewportTier();
  const [pulseActive, setPulseActive] = useState(false);
  const timerRef = useRef(0);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleClick = (e) => {
    if (activeIcon && !isActive && feedbackDurationMs > 0) {
      setPulseActive(true);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        setPulseActive(false);
      }, feedbackDurationMs);
    }
    if (typeof onClick === 'function') {
      onClick(e);
    }
  };

  const showingActive = Boolean(activeIcon && (isActive || pulseActive));
  const currentIconNode = showingActive ? activeIcon : icon;
  const animatedIcon = currentIconNode ? (
    <span
      key={showingActive ? 'alive-active' : 'alive-rest'}
      className="inline-flex items-center justify-center alive-icon-enter"
    >
      {currentIconNode}
    </span>
  ) : undefined;

  const useIconOnly = Boolean(mobileIconOnly && isMobile && animatedIcon);
  const resolvedLabel = isMobile && mobileLabel ? mobileLabel : label;
  const resolvedSize = isMobile && mobileSize ? mobileSize : size;

  return (
    <Button
      label={resolvedLabel}
      isIconOnly={useIconOnly}
      icon={animatedIcon}
      size={resolvedSize}
      tooltip={tooltip || (useIconOnly ? label : undefined)}
      aria-label={label}
      onClick={handleClick}
      {...rest}
    />
  );
}
