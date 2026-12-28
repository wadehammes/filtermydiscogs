"use client";

import { Select as BaseSelect } from "@base-ui/react/select";
import classNames from "classnames";
import { memo, useCallback } from "react";
import { CheckThinIcon } from "src/styles/icons/CheckThinIcon.component";
import { ExpandChevronThinIcon } from "src/styles/icons/ExpandChevronThinIcon.component";
import { Badge } from "src/ui/Badge/Badge.component";
import { Button } from "src/ui/Button/Button.component";
import filterControlStyles from "src/ui/FilterControl/filter-control.module.css";
import {
  useOverlayStackPositionerStyle,
  usePortaledOverlayContainer,
} from "src/ui/OverlayStack/useOverlayStack.hook";
import { formatSelectStoredCharCount } from "src/ui/Select/formatSelectStoredCharCount";
import { definedProps } from "src/utils/definedProps";
import {
  applyFilterValueChange,
  getFilterControlledValue,
} from "src/utils/filterControlValue";
import styles from "./Select.module.css";

const hasStoredCharCount = (count: number | undefined): count is number =>
  count !== undefined && count > 0;

interface SelectOption {
  value: string;
  label: string;
  shortLabel?: string;
  menuField?: string;
  menuOrder?: string;
  isDefault?: boolean;
  storedCharCount?: number;
  separatorBefore?: boolean;
}

interface SelectProps {
  label: string;
  options: SelectOption[];
  value?: string | string[];
  onChange: (value: string | string[]) => void;
  disabled?: boolean;
  multiple?: boolean;
  placeholder?: string;
  className?: string;
  popupClassName?: string;
  listClassName?: string;
  showLabel?: boolean;
  clearable?: boolean;
}

type SelectItem = {
  value: string;
  label: string;
  isDefault?: boolean;
};

const getSelectItems = (options: SelectOption[]): SelectItem[] =>
  options.map(({ value, label, isDefault }) => ({
    value,
    label,
    ...definedProps({ isDefault }),
  }));

const SelectStoredCharCount = ({ count }: { count: number }) => {
  return (
    <span
      className={styles.storedCharCount}
      data-testid="fmdSelectStoredCharCount"
    >
      {formatSelectStoredCharCount(count)}
    </span>
  );
};

const SelectComponent = ({
  label,
  options,
  value,
  onChange,
  disabled = false,
  multiple = false,
  placeholder,
  className,
  popupClassName,
  listClassName,
  showLabel = false,
  clearable = false,
}: SelectProps) => {
  const overlayContainer = usePortaledOverlayContainer();
  const positionerStyle = useOverlayStackPositionerStyle();

  const hasSelectedValues =
    multiple && Array.isArray(value) && value.length > 0;
  const showClearButton = clearable && hasSelectedValues && !disabled;
  const selectItems = getSelectItems(options);
  const controlledValue = getFilterControlledValue(value, multiple);

  const selectedSingleOption =
    !multiple && typeof value === "string"
      ? options.find((option) => option.value === value)
      : undefined;

  const handleValueChange = useCallback(
    (newValue: string | string[] | null) => {
      applyFilterValueChange({ multiple, onChange, newValue });
    },
    [multiple, onChange],
  );

  const handleClear = useCallback(() => {
    onChange([]);
  }, [onChange]);

  const renderValue = useCallback(
    (selectedValue: string | string[] | null) => {
      if (multiple) {
        const selectedValues = Array.isArray(selectedValue)
          ? selectedValue
          : [];

        if (selectedValues.length === 0) {
          return placeholder ?? "";
        }

        return selectedValues.join(", ");
      }

      if (typeof selectedValue !== "string") {
        return placeholder ?? "";
      }

      const option = options.find((item) => item.value === selectedValue);
      return option?.shortLabel ?? option?.label ?? placeholder ?? "";
    },
    [multiple, options, placeholder],
  );

  const trigger = (
    <BaseSelect.Trigger
      className={classNames(
        filterControlStyles.trigger,
        classNames({ [styles.triggerWithClear]: showClearButton }),
      )}
      data-filter-control-trigger
      disabled={disabled}
      {...definedProps({
        "aria-label": showLabel ? undefined : label,
        title:
          selectedSingleOption?.shortLabel &&
          selectedSingleOption.shortLabel !== selectedSingleOption.label
            ? selectedSingleOption.label
            : undefined,
      })}
    >
      <span className={styles.value}>
        <BaseSelect.Value
          className={styles.valueText}
          placeholder={placeholder}
        >
          {renderValue}
        </BaseSelect.Value>
        {hasStoredCharCount(selectedSingleOption?.storedCharCount) ? (
          <SelectStoredCharCount count={selectedSingleOption.storedCharCount} />
        ) : null}
        {selectedSingleOption?.isDefault ? (
          <Badge className={styles.defaultBadge}>Default</Badge>
        ) : null}
      </span>
      <span className={styles.icon}>
        <ExpandChevronThinIcon />
      </span>
    </BaseSelect.Trigger>
  );

  return (
    <div
      className={classNames(styles.container, className)}
      data-testid="fmdSelect"
    >
      <BaseSelect.Root
        items={selectItems}
        value={controlledValue}
        onValueChange={handleValueChange}
        disabled={disabled}
        modal={false}
        {...definedProps({ multiple: multiple ? true : undefined })}
      >
        {showLabel ? (
          <BaseSelect.Label className={styles.label} data-filter-field-label>
            {label}
          </BaseSelect.Label>
        ) : null}
        {clearable ? (
          <div className={styles.controlRow}>
            {trigger}
            {showClearButton ? (
              <Button
                variant="secondary"
                size="md"
                className={styles.clearButton}
                onPress={handleClear}
                aria-label={`Clear ${label}`}
              >
                Clear
              </Button>
            ) : null}
          </div>
        ) : (
          trigger
        )}
        {options.length > 0 ? (
          <BaseSelect.Portal {...definedProps({ container: overlayContainer })}>
            <BaseSelect.Positioner
              alignItemWithTrigger={false}
              className={styles.positioner}
              sideOffset={4}
              style={positionerStyle}
            >
              <BaseSelect.Popup
                className={classNames(styles.popup, popupClassName)}
              >
                <BaseSelect.List
                  className={classNames(styles.listbox, listClassName)}
                  aria-label={label}
                >
                  {options.map((option) => (
                    <BaseSelect.Item
                      key={option.value}
                      value={option.value}
                      aria-label={option.label}
                      className={classNames(
                        styles.option,
                        classNames({
                          [styles.optionGroupStart]: option.separatorBefore,
                        }),
                      )}
                    >
                      <span className={styles.optionContent}>
                        <BaseSelect.ItemIndicator className={styles.checkmark}>
                          <CheckThinIcon />
                        </BaseSelect.ItemIndicator>
                        <span className={styles.optionLabel}>
                          <span className={styles.optionLabelPrimary}>
                            <BaseSelect.ItemText>
                              {option.menuField ? (
                                <>
                                  <span>{option.menuField}</span>
                                  {option.menuOrder ? (
                                    <span className={styles.optionMenuOrder}>
                                      {option.menuOrder}
                                    </span>
                                  ) : null}
                                </>
                              ) : (
                                option.label
                              )}
                            </BaseSelect.ItemText>
                            {hasStoredCharCount(option.storedCharCount) ? (
                              <SelectStoredCharCount
                                count={option.storedCharCount}
                              />
                            ) : null}
                          </span>
                          {option.isDefault ? (
                            <Badge className={styles.defaultBadge}>
                              Default
                            </Badge>
                          ) : null}
                        </span>
                      </span>
                    </BaseSelect.Item>
                  ))}
                </BaseSelect.List>
              </BaseSelect.Popup>
            </BaseSelect.Positioner>
          </BaseSelect.Portal>
        ) : null}
      </BaseSelect.Root>
    </div>
  );
};

const Select = memo(SelectComponent);
export default Select;
