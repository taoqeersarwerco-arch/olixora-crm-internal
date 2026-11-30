import React, { useMemo } from 'react';
import { Selector } from '@astryxdesign/core/Selector';

/**
 * Olixora-themed dropdown selector powered by Astryx Selector.
 * Eliminates native OS blue <select> popups and adapts to a bottom sheet on mobile.
 */
export default function OlixoraSelect({
  label = 'Select option',
  isLabelHidden = true,
  value,
  onChange,
  options = [],
  placeholder = 'Select...',
  size = 'md',
  variant = 'input',
  hasSearch = false,
  searchPlaceholder = 'Search...',
  presentation = 'adaptive',
  width = '100%',
  isDisabled = false,
  containerClassName = '',
  controlClassName = '',
}) {
  const normalizedOptions = useMemo(
    () =>
      (options || []).map((opt) =>
        typeof opt === 'string'
          ? { value: opt, label: opt }
          : { value: String(opt.value ?? ''), label: String(opt.label ?? opt.value ?? ''), disabled: opt.disabled }
      ),
    [options]
  );

  return (
    <div data-lenis-prevent className={width === '100%' ? 'w-full' : undefined}>
      <Selector
        label={label}
        isLabelHidden={isLabelHidden}
        value={value === undefined || value === null ? '' : String(value)}
        onChange={(nextVal) => {
          if (typeof onChange === 'function') {
            onChange(nextVal ?? '');
          }
        }}
        options={normalizedOptions}
        placeholder={placeholder}
        size={size}
        variant={variant}
        hasSearch={hasSearch}
        searchPlaceholder={searchPlaceholder}
        presentation={presentation}
        width={width}
        isDisabled={isDisabled}
        containerClassName={containerClassName}
        controlClassName={`!rounded-xl !border-[#D4CEC2] !text-xs !font-medium !text-[#1D3B2C] ${controlClassName}`}
      />
    </div>
  );
}
