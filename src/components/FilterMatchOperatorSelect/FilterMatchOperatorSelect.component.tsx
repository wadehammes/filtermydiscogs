import { FILTER_MATCH_OPERATOR_OPTIONS } from "src/constants/filterMatchOperators";
import type { StyleOperator, YearOperator } from "src/types/filters.types";
import Select from "src/ui/Select/Select.component";

interface FilterMatchOperatorSelectProps {
  selectedCount: number;
  value: StyleOperator | YearOperator;
  onChange: (value: string | string[]) => void;
  disabled?: boolean;
  showLabel?: boolean;
  options?: ReadonlyArray<{
    value: StyleOperator | YearOperator;
    label: string;
  }>;
}

export const FilterMatchOperatorSelect = ({
  selectedCount,
  value,
  onChange,
  disabled = false,
  showLabel = false,
  options = FILTER_MATCH_OPERATOR_OPTIONS,
}: FilterMatchOperatorSelectProps) => {
  if (selectedCount < 2) {
    return null;
  }

  return (
    <Select
      showLabel={showLabel}
      label="Match"
      options={[...options]}
      value={value}
      onChange={onChange}
      disabled={disabled}
      placeholder="Select operator..."
    />
  );
};
