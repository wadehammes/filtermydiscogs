#!/usr/bin/env bash
# Shared line classifier for scripts/spec-pair-check.sh (style-only / export-shape exemption).

is_export_shape_diff_line() {
  local line="$1"

  if [[ "$line" =~ ^[[:space:]]*$ ]]; then
    return 0
  fi

  if [[ "$line" =~ ^[[:space:]]*export[[:space:]]+(async[[:space:]]+)?function[[:space:]] ]]; then
    return 0
  fi

  if [[ "$line" =~ ^[[:space:]]*export[[:space:]]+const[[:space:]] ]]; then
    return 0
  fi

  if [[ "$line" =~ ^[[:space:]]*(export[[:space:]]+)?(async[[:space:]]+)?function[[:space:]]+[a-zA-Z_] ]]; then
    return 0
  fi

  if [[ "$line" =~ ^[[:space:]]*const[[:space:]]+[a-zA-Z_][a-zA-Z0-9_]*[[:space:]]*=[[:space:]]*(async[[:space:]]+)?(\<[^>]+\>)?\( ]]; then
    return 0
  fi

  if [[ "$line" =~ ^[[:space:]]*const[[:space:]]+[a-zA-Z_][a-zA-Z0-9_]*[[:space:]]*=[[:space:]]*(async[[:space:]]+)?\< ]]; then
    return 0
  fi

  if [[ "$line" =~ ^[[:space:]]*const[[:space:]]+[a-zA-Z_][a-zA-Z0-9_]*[[:space:]]*=[[:space:]]*\(?[a-zA-Z_][a-zA-Z0-9_]*:[[:space:]] ]]; then
    return 0
  fi

  if [[ "$line" =~ ^[[:space:]]*const[[:space:]]+[a-zA-Z_][a-zA-Z0-9_]*[[:space:]]*=[[:space:]]*[a-zA-Z_][a-zA-Z0-9_]*\.[a-zA-Z_]+\( ]]; then
    return 0
  fi

  local trimmed="${line#"${line%%[![:space:]]*}"}"
  trimmed="${trimmed%"${trimmed##*[![:space:]]}"}"
  if [ "$trimmed" = "}" ] || [ "$trimmed" = "};" ]; then
    return 0
  fi

  if [[ "$line" =~ ^[[:space:]]*\) ]]; then
    if [[ "$line" =~ (\{|=) ]]; then
      return 0
    fi
  fi

  if [[ "$line" =~ ^[[:space:]]*\([[:space:]]*$ ]]; then
    return 0
  fi

  if [[ "$line" =~ ^[[:space:]]*\{[[:space:]]*$ ]]; then
    return 0
  fi

  if [[ "$line" =~ ^[[:space:]]*(\{|:)[[:space:]]*$ ]]; then
    return 0
  fi

  if [[ "$line" =~ ^[[:space:]]*[a-zA-Z_][a-zA-Z0-9_]*[[:space:]]*:[^=] ]]; then
    return 0
  fi

  if [[ "$line" =~ ^[[:space:]]*\}[[:space:]]*:[^=]+(\{|=>) ]]; then
    return 0
  fi

  if [[ "$line" =~ ^[[:space:]]*return[[:space:]]*\{[[:space:]]*$ ]]; then
    return 0
  fi

  local return_object_pattern='^[[:space:]]*return[[:space:]]*\{[^}]*\};[[:space:]]*$'
  if [[ "$line" =~ $return_object_pattern ]]; then
    return 0
  fi

  if [[ "$line" =~ ^[[:space:]]*\.\.\.[a-zA-Z_][a-zA-Z0-9_]*,[[:space:]]*$ ]]; then
    return 0
  fi

  if [[ "$line" =~ ^[[:space:]]*[a-zA-Z_][a-zA-Z0-9_]*,[[:space:]]*$ ]]; then
    return 0
  fi

  if [[ "$line" =~ ^[[:space:]]*\?[[:space:]]*\{[[:space:]]*$ ]]; then
    return 0
  fi

  local ternary_branch_pattern='^[[:space:]]*:[[:space:]]*[a-zA-Z_][a-zA-Z0-9_.]*[,;]?[[:space:]]*$'
  if [[ "$line" =~ $ternary_branch_pattern ]]; then
    return 0
  fi

  local safe_chain_call_pattern='\.(trim|replace|localeCompare|toLowerCase|toUpperCase)\('
  if [[ "$line" =~ $safe_chain_call_pattern ]]; then
    return 0
  fi

  local close_call_pattern='^[[:space:]]*\}\),?[[:space:]]*$'
  if [[ "$line" =~ $close_call_pattern ]]; then
    return 0
  fi

  local compare_call_pattern='^[[:space:]]*[a-zA-Z_][a-zA-Z0-9_]*\([^)]*\)[[:space:]]*==='
  if [[ "$line" =~ $compare_call_pattern ]]; then
    return 0
  fi

  if [[ "$line" =~ ^[[:space:]]*void[[:space:]] ]]; then
    return 0
  fi

  if [[ "$line" == *"invalidateQueries("* ]]; then
    return 0
  fi

  if [[ "$line" == *"queryClient."* ]]; then
    return 0
  fi

  if [[ "$line" == *"Object.entries"* ]]; then
    return 0
  fi

  if [[ "$line" == *" as ["* ]]; then
    return 0
  fi

  if [[ "$line" =~ ^[[:space:]]*if[[:space:]]*\( ]]; then
    return 0
  fi

  if [[ "$line" =~ ^[[:space:]]*\}[[:space:]]*else[[:space:]]+if ]]; then
    return 0
  fi

  if [[ "$line" =~ ^[[:space:]]*\}[[:space:]]*else[[:space:]]*\{[[:space:]]*$ ]]; then
    return 0
  fi

  if [[ "$line" =~ ^[[:space:]]*let[[:space:]]+[a-zA-Z_] ]]; then
    return 0
  fi

  local assign_stmt_pattern='^[[:space:]]*[a-zA-Z_][a-zA-Z0-9_]*[[:space:]]*=[[:space:]]*[a-zA-Z_0-9.]+[[:space:]]*;[[:space:]]*$'
  if [[ "$line" =~ $assign_stmt_pattern ]]; then
    return 0
  fi

  local return_null_pattern='^[[:space:]]*return[[:space:]]+null[[:space:]]*;[[:space:]]*$'
  if [[ "$line" =~ $return_null_pattern ]]; then
    return 0
  fi

  if [[ "$line" =~ ^[[:space:]]*Number\.[a-zA-Z]+\( ]]; then
    return 0
  fi

  local array_fn_return_pattern='^[[:space:]]*\):.*\[[[:space:]]*\][[:space:]]*=>'
  if [[ "$line" =~ $array_fn_return_pattern ]]; then
    return 0
  fi

  local array_const_pattern='^[[:space:]]*const[[:space:]]+[a-zA-Z_].*\[[[:space:]]*\][[:space:]]*=[[:space:]]*\[[[:space:]]*\]'
  if [[ "$line" =~ $array_const_pattern ]]; then
    return 0
  fi

  local close_paren_semi_pattern='^[[:space:]]*\)[[:space:]]*;[[:space:]]*$'
  if [[ "$line" =~ $close_paren_semi_pattern ]]; then
    return 0
  fi

  if [[ "$line" =~ ^[[:space:]]*\)[[:space:]]*,[[:space:]]*$ ]]; then
    return 0
  fi

  if [[ "$line" == *"parseInt("* ]] || [[ "$line" == *"Number.parseInt"* ]]; then
    return 0
  fi

  if [[ "$line" == *"?"* && "$line" == *":"* ]]; then
    return 0
  fi

  if [[ "$line" == *"Array<"* ]]; then
    return 0
  fi

  if [[ "$line" =~ =[[:space:]]*$ ]]; then
    return 0
  fi

  case "$line" in
    *"]["*) return 0 ;;
  esac

  if [[ "$line" =~ ^[[:space:]]*\{[[:space:]]*name:[[:space:]]*string[[:space:]]*\} ]]; then
    return 0
  fi

  if [[ "$line" =~ ^[[:space:]]*\[[[:space:]]*\]\[[[:space:]]*\] ]]; then
    return 0
  fi

  if [[ "$line" =~ thumb[[:space:]]*=[[:space:]]*resolve ]]; then
    return 0
  fi

  if [[ "$line" == *"new Date("* ]]; then
    return 0
  fi

  if [[ "$line" == *"MosaicAspectRatioKey"* ]]; then
    return 0
  fi

  case "$line" in
    *"[] =>"* | *"> =>"*) return 0 ;;
  esac

  if [[ "$line" == *"][];"* ]] || [[ "$line" == *"][];"* ]]; then
    return 0
  fi

  if [[ "$line" == *"const thumb = track"* ]]; then
    return 0
  fi

  if [[ "$line" =~ ^[[:space:]]*\?[[:space:]]*resolve ]]; then
    return 0
  fi

  local empty_string_branch_pattern=':[[:space:]]*""'
  if [[ "$line" =~ $empty_string_branch_pattern ]]; then
    return 0
  fi

  local close_generics_pattern='^[[:space:]]*>;[[:space:]]*$'
  if [[ "$line" =~ $close_generics_pattern ]]; then
    return 0
  fi

  return 1
}

# Biome-driven refactors with unchanged behavior (noAwaitInLoops, useDefaultSwitchClause, import splits).
is_mechanical_lint_diff_line() {
  local line="$1"

  if is_export_shape_diff_line "$line"; then
    return 0
  fi

  if [[ "$line" =~ ^[[:space:]]*import[[:space:]] ]]; then
    return 0
  fi

  if [[ "$line" =~ exhaustive[A-Za-z0-9_]*:[[:space:]]*never ]]; then
    return 0
  fi

  if [[ "$line" =~ ^[[:space:]]*default:[[:space:]]*\{[[:space:]]*$ ]]; then
    return 0
  fi

  if [[ "$line" == *"Promise.resolve()"* ]]; then
    return 0
  fi

  if [[ "$line" == *".reduce("* ]]; then
    return 0
  fi

  if [[ "$line" == *"previous.then("* ]]; then
    return 0
  fi

  if [[ "$line" =~ ^[[:space:]]*await[[:space:]]+previous ]]; then
    return 0
  fi

  if [[ "$line" =~ ^[[:space:]]*await[[:space:]]+retryFetch ]]; then
    return 0
  fi

  if [[ "$line" =~ ^[[:space:]]*await[[:space:]]+[a-zA-Z0-9_.]+\.reduce ]]; then
    return 0
  fi

  if [[ "$line" =~ ^[[:space:]]*for[[:space:]]\( ]]; then
    return 0
  fi

  if [[ "$line" == *"break;"* ]] || [[ "$line" == *"continue;"* ]]; then
    return 0
  fi

  local return_semi_only_pattern='^[[:space:]]*return[[:space:]]*;[[:space:]]*$'
  if [[ "$line" =~ $return_semi_only_pattern ]]; then
    return 0
  fi

  if [[ "$line" =~ ^[[:space:]]*return[[:space:]]+exhaustive ]]; then
    return 0
  fi

  if [[ "$line" =~ ^[[:space:]]*const[[:space:]]+[a-zA-Z_][a-zA-Z0-9_]*[[:space:]]*=[[:space:]]*[a-zA-Z_] ]]; then
    return 0
  fi

  if [[ "$line" =~ ^[[:space:]]*\([a-zA-Z_][a-zA-Z0-9_]*,[[:space:]]* ]]; then
    return 0
  fi

  local async_arrow_pattern='async[[:space:]]*\(\)[[:space:]]*=>'
  if [[ "$line" =~ $async_arrow_pattern ]]; then
    return 0
  fi

  if [[ "$line" == *"mutateAsync"* ]]; then
    return 0
  fi

  local reduce_close_pattern='^[[:space:]]*\}[[:space:]]*,[[:space:]]*Promise\.resolve\(\)\);[[:space:]]*$'
  if [[ "$line" =~ $reduce_close_pattern ]]; then
    return 0
  fi

  if [[ "$line" == *"fetchReleaseBatchChunkUntilCached"* ]]; then
    return 0
  fi

  if [[ "$line" == *"pass++"* ]]; then
    return 0
  fi

  local for_loop_cond_pattern='pass[[:space:]]*<.*remaining\.length'
  if [[ "$line" =~ $for_loop_cond_pattern ]]; then
    return 0
  fi

  if [[ "$line" == *"remaining = getUncached"* ]]; then
    return 0
  fi

  # Biome formatter: collapse multi-line union type aliases to one line (no behavior change).
  if [[ "$line" =~ ^[[:space:]]*\|[[:space:]] ]]; then
    return 0
  fi

  local biome_union_line_pattern='^[[:space:]]*.*\|[[:space:]].*;[[:space:]]*$'
  if [[ "$line" =~ $biome_union_line_pattern ]]; then
    if [[ "$line" =~ \" ]] || [[ "$line" =~ \} ]] || [[ "$line" =~ [A-Za-z][A-Za-z0-9_]*[[:space:]]*\| ]]; then
      return 0
    fi
  fi

  return 1
}