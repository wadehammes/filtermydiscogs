"use client";

import { Combobox } from "@base-ui/react/combobox";
import classNames from "classnames";
import type { KeyboardEvent, MouseEvent } from "react";
import { memo, useCallback, useMemo, useRef } from "react";
import { CheckThinIcon } from "src/styles/icons/CheckThinIcon.component";
import { ExpandChevronThinIcon } from "src/styles/icons/ExpandChevronThinIcon.component";
import XIcon from "src/styles/icons/x-thin.svg";
import accessibilityStyles from "src/styles/modules/accessibility.module.css";
import { Button } from "src/ui/Button/Button.component";
import filterControlStyles from "src/ui/FilterControl/filter-control.module.css";
import { HorizontalScrollRow } from "src/ui/HorizontalScrollRow/HorizontalScrollRow.component";
import {
  useOverlayStackPositionerStyle,
  usePortaledOverlayContainer,
} from "src/ui/OverlayStack/useOverlayStack.hook";
import { definedProps } from "src/utils/definedProps";
import {
  applyFilterValueChange,
  getFilterControlledValue,
} from "src/utils/filterControlValue";
import styles from "./AutocompleteSelect.module.css";

export interface AutocompleteOption {
  value: string;
  label: string;
}

interface AutocompleteSelectProps {
  label: string;
  options: AutocompleteOption[];
  value?: string | string[];
  onChange: (value: string | string[]) => void;
  disabled?: boolean;
  multiple?: boolean;
  placeholder?: string;
  className?: string;
  showLabel?: boolean;
  clearable?: boolean;
  readOnlyPillValues?: readonly string[];
  onReadOnlyPillRemove?: (value: string) => void;
  onOptionExclude?: (value: string) => void;
}

const getComboboxItems = (options: AutocompleteOption[]) =>
  options.map(({ value, label }) => ({ value, label }));

const AutocompleteSelectComponent = ({
  label,
  options,
  value,
  onChange,
  disabled = false,
  multiple = false,
  placeholder,
  className,
  showLabel = false,
  clearable = false,
  readOnlyPillValues = [],
  onReadOnlyPillRemove,
  onOptionExclude,
}: AutocompleteSelectProps) => {
  const anchorRef = useRef<HTMLElement>(null);
  const overlayContainer = usePortaledOverlayContainer();

  const positionerStyle = useOverlayStackPositionerStyle();

  const comboboxItems = getComboboxItems(options);
  const controlledValue = getFilterControlledValue(value, multiple);

  const hasSelectedValues =
    multiple && Array.isArray(value) && value.length > 0;
  const hasReadOnlyPills = multiple && readOnlyPillValues.length > 0;
  const hasPillRow = hasSelectedValues || hasReadOnlyPills;

  const assignAnchorRef = useCallback((node: HTMLElement | null) => {
    anchorRef.current = node;
  }, []);

  const showClearButton = clearable && hasSelectedValues && !disabled;

  const selectedOptions = useMemo((): AutocompleteOption[] => {
    if (!value) {
      return [];
    }

    if (Array.isArray(value)) {
      const fromOptions = options.filter((option) =>
        value.includes(option.value),
      );
      const orphanValues = value.filter(
        (selected) => !options.some((option) => option.value === selected),
      );
      const orphanOptions = orphanValues.map((selected) => ({
        value: selected,
        label: selected,
      }));

      return [...fromOptions, ...orphanOptions];
    }

    const option = options.find((item) => item.value === value);
    return option ? [option] : [];
  }, [options, value]);

  const handleValueChange = useCallback(
    (newValue: string | string[] | null) => {
      applyFilterValueChange({ multiple, onChange, newValue });
    },
    [multiple, onChange],
  );

  const handleClearAll = useCallback(() => {
    onChange([]);
  }, [onChange]);

  const stopTriggerOpen = useCallback(
    (event: MouseEvent | KeyboardEvent<HTMLButtonElement>) => {
      event.stopPropagation();
      event.preventDefault();
    },
    [],
  );

  const handlePillRemove = useCallback(
    (
      optionValue: string,
      event: MouseEvent | KeyboardEvent<HTMLButtonElement>,
      onRemove: (value: string) => void,
    ) => {
      if ("key" in event && event.key !== "Enter" && event.key !== " ") {
        return;
      }

      stopTriggerOpen(event);
      onRemove(optionValue);
    },
    [stopTriggerOpen],
  );

  const handleClearOption = useCallback(
    (
      optionValue: string,
      event: MouseEvent | KeyboardEvent<HTMLButtonElement>,
    ) => {
      if (multiple && Array.isArray(value)) {
        handlePillRemove(optionValue, event, (tag) => {
          onChange(value.filter((item) => item !== tag));
        });
      }
    },
    [handlePillRemove, multiple, onChange, value],
  );

  const handleClearReadOnlyPill = useCallback(
    (tag: string, event: MouseEvent | KeyboardEvent<HTMLButtonElement>) => {
      if (!onReadOnlyPillRemove) {
        return;
      }

      handlePillRemove(tag, event, onReadOnlyPillRemove);
    },
    [handlePillRemove, onReadOnlyPillRemove],
  );

  const renderSingleValue = useCallback(
    (selected: string | null) => {
      if (typeof selected !== "string") {
        return placeholder ?? "";
      }

      const option = options.find((item) => item.value === selected);
      return option?.label ?? placeholder ?? "";
    },
    [options, placeholder],
  );

  const triggerIcon = (
    <span className={styles.icon} data-testid="fmdFilterComboboxChevron">
      <ExpandChevronThinIcon />
    </span>
  );

  const multipleTrigger = (
    <Combobox.Trigger
      ref={assignAnchorRef}
      nativeButton={false}
      render={<div />}
      className={classNames(
        filterControlStyles.trigger,
        styles.triggerShell,
        classNames({ [styles.triggerWithClear]: showClearButton }),
      )}
      data-filter-control-trigger
      disabled={disabled}
      {...definedProps({
        "aria-label": showLabel ? undefined : label,
      })}
    >
      <div className={styles.valueContainer}>
        {!hasPillRow ? (
          <span className={styles.placeholder}>{placeholder}</span>
        ) : (
          <HorizontalScrollRow
            className={styles.pillsContainer}
            data-testid="fmdFilterPillsScroll"
          >
            {selectedOptions.map((option) => (
              <span key={option.value} className={styles.pill}>
                <span className={styles.pillLabel}>{option.label}</span>
                <button
                  type="button"
                  className={styles.pillClear}
                  onPointerDown={stopTriggerOpen}
                  onMouseDown={stopTriggerOpen}
                  onClick={(event) => {
                    handleClearOption(option.value, event);
                  }}
                  onKeyDown={(event) => {
                    handleClearOption(option.value, event);
                  }}
                  aria-label={`Remove ${option.label}`}
                >
                  <XIcon className={styles.pillClearIcon} />
                </button>
              </span>
            ))}
            {readOnlyPillValues.map((tag) => (
              <fieldset
                className={styles.pillExcludeSegmented}
                data-testid="fmdExcludePill"
                key={`excluding-${tag}`}
              >
                <legend className={accessibilityStyles.visuallyHidden}>
                  Exclude {tag}
                </legend>
                <span className={styles.pillExcludeLabel} aria-hidden>
                  Not
                </span>
                <span className={styles.pillExcludeValue} title={tag}>
                  <span
                    className={classNames(
                      styles.pillLabel,
                      styles.pillExcludeValueText,
                    )}
                  >
                    {tag}
                  </span>
                  {onReadOnlyPillRemove ? (
                    <button
                      type="button"
                      className={classNames(
                        styles.pillClear,
                        styles.pillClearWarning,
                      )}
                      onPointerDown={stopTriggerOpen}
                      onMouseDown={stopTriggerOpen}
                      onClick={(event) => {
                        handleClearReadOnlyPill(tag, event);
                      }}
                      onKeyDown={(event) => {
                        handleClearReadOnlyPill(tag, event);
                      }}
                      aria-label={`Remove exclude ${tag}`}
                    >
                      <XIcon className={styles.pillClearIcon} />
                    </button>
                  ) : null}
                </span>
              </fieldset>
            ))}
          </HorizontalScrollRow>
        )}
      </div>
      {triggerIcon}
    </Combobox.Trigger>
  );

  const singleTrigger = (
    <Combobox.Trigger
      ref={assignAnchorRef}
      className={classNames(
        filterControlStyles.trigger,
        classNames({ [styles.triggerWithClear]: showClearButton }),
      )}
      data-filter-control-trigger
      disabled={disabled}
      {...definedProps({
        "aria-label": showLabel ? undefined : label,
      })}
    >
      <div className={styles.valueContainer}>
        <Combobox.Value placeholder={placeholder}>
          {(selected) => (
            <span className={styles.value}>{renderSingleValue(selected)}</span>
          )}
        </Combobox.Value>
      </div>
      {triggerIcon}
    </Combobox.Trigger>
  );

  const trigger = multiple ? multipleTrigger : singleTrigger;

  return (
    <div
      className={classNames(styles.container, className)}
      data-testid="fmdAutocompleteSelect"
    >
      <Combobox.Root
        items={comboboxItems}
        value={controlledValue}
        onValueChange={handleValueChange}
        disabled={disabled}
        modal={false}
        {...definedProps({ multiple: multiple ? true : undefined })}
      >
        {showLabel ? (
          <Combobox.Label className={styles.label} data-filter-field-label>
            {label}
          </Combobox.Label>
        ) : null}
        {clearable ? (
          <div className={styles.controlRow}>
            {trigger}
            {showClearButton ? (
              <Button
                variant="secondary"
                size="md"
                className={styles.clearButton}
                onPress={handleClearAll}
                aria-label={`Clear ${label}`}
              >
                Clear
              </Button>
            ) : null}
          </div>
        ) : (
          trigger
        )}
        <Combobox.Portal {...definedProps({ container: overlayContainer })}>
          <Combobox.Positioner
            anchor={anchorRef}
            className={styles.positioner}
            sideOffset={4}
            style={positionerStyle}
          >
            <Combobox.Popup className={styles.popup} aria-label={label}>
              <div className={styles.searchContainer}>
                <Combobox.Input
                  className={styles.searchInput}
                  data-1p-ignore
                  placeholder={`Search ${label.toLowerCase()}...`}
                />
              </div>
              <Combobox.Empty className={styles.noResults}>
                No {label.toLowerCase()} found
              </Combobox.Empty>
              <Combobox.List className={styles.listbox}>
                {(option: AutocompleteOption) => (
                  <Combobox.Item
                    key={option.value}
                    value={option.value}
                    className={classNames(
                      styles.option,
                      classNames({
                        [styles.optionWithExclude]:
                          onOptionExclude && !disabled,
                      }),
                    )}
                  >
                    <span className={styles.optionContent}>
                      <Combobox.ItemIndicator className={styles.checkmark}>
                        <CheckThinIcon />
                      </Combobox.ItemIndicator>
                      <span className={styles.optionLabel}>{option.label}</span>
                    </span>
                    {onOptionExclude && !disabled ? (
                      <span className={styles.optionExcludeSlot}>
                        {readOnlyPillValues.includes(option.value) ? null : (
                          <button
                            type="button"
                            className={styles.optionExcludeAction}
                            onPointerDown={stopTriggerOpen}
                            onMouseDown={stopTriggerOpen}
                            onClick={(event) => {
                              stopTriggerOpen(event);
                              onOptionExclude(option.value);
                            }}
                            aria-label={`Exclude ${option.label}`}
                          >
                            Exclude
                          </button>
                        )}
                      </span>
                    ) : null}
                  </Combobox.Item>
                )}
              </Combobox.List>
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      </Combobox.Root>
    </div>
  );
};

export const AutocompleteSelect = memo(AutocompleteSelectComponent);
