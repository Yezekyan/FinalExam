import { useEffect, useRef, useState } from "react";
import type { BoardColumnDTO, LabelDTO, ProjectMemberDTO } from "../../../types";

export const TYPE_FILTER_OPTIONS = ["TASK", "BUG", "STORY", "EPIC"] as const;
export const PRIORITY_FILTER_OPTIONS = ["LOW", "MEDIUM", "HIGH", "URGENT"] as const;
export const SORT_FILTER_OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
  { value: "updated", label: "Recently updated" },
  { value: "priority", label: "Priority" },
] as const;

export interface IssueFilterValues {
  search: string;
  type: string;
  priority: string;
  assignee: string;
  label: string;
  column: string;
  sort: string;
}

interface IssueFilterBarProps {
  values: IssueFilterValues;
  onChange: (key: keyof IssueFilterValues, value: string) => void;
  members: ProjectMemberDTO[];
  labels: LabelDTO[];
  columns: BoardColumnDTO[];
}

const SEARCH_DEBOUNCE_MS = 300;

export function IssueFilterBar({ values, onChange, members, labels, columns }: IssueFilterBarProps) {
  const [searchDraft, setSearchDraft] = useState(values.search);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    setSearchDraft(values.search);
  }, [values.search]);

  useEffect(() => () => clearTimeout(debounceRef.current), []);

  const handleSearchInput = (value: string) => {
    setSearchDraft(value);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => onChange("search", value.trim()), SEARCH_DEBOUNCE_MS);
  };

  return (
    <div className="issue-filter-bar" role="search" aria-label="Filter issues">
      <div className="field issue-filter-bar__search">
        <label className="field__label" htmlFor="issues-filter-search">
          Search
        </label>
        <input
          id="issues-filter-search"
          className="input"
          type="search"
          placeholder="Search titles…"
          value={searchDraft}
          onChange={(event) => handleSearchInput(event.target.value)}
        />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="issues-filter-type">
          Type
        </label>
        <select
          id="issues-filter-type"
          className="input"
          value={values.type}
          onChange={(event) => onChange("type", event.target.value)}
        >
          <option value="">All</option>
          {TYPE_FILTER_OPTIONS.map((type) => (
            <option key={type} value={type}>
              {type.charAt(0) + type.slice(1).toLowerCase()}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="issues-filter-priority">
          Priority
        </label>
        <select
          id="issues-filter-priority"
          className="input"
          value={values.priority}
          onChange={(event) => onChange("priority", event.target.value)}
        >
          <option value="">All</option>
          {PRIORITY_FILTER_OPTIONS.map((priority) => (
            <option key={priority} value={priority}>
              {priority.charAt(0) + priority.slice(1).toLowerCase()}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="issues-filter-assignee">
          Assignee
        </label>
        <select
          id="issues-filter-assignee"
          className="input"
          value={values.assignee}
          onChange={(event) => onChange("assignee", event.target.value)}
        >
          <option value="">Anyone</option>
          <option value="me">Me</option>
          <option value="none">Unassigned</option>
          {members.map((member) => (
            <option key={member.userId} value={member.userId}>
              {member.user.displayName}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="issues-filter-label">
          Label
        </label>
        <select
          id="issues-filter-label"
          className="input"
          value={values.label}
          onChange={(event) => onChange("label", event.target.value)}
        >
          <option value="">All</option>
          {labels.map((label) => (
            <option key={label.id} value={label.id}>
              {label.name}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="issues-filter-column">
          Column
        </label>
        <select
          id="issues-filter-column"
          className="input"
          value={values.column}
          onChange={(event) => onChange("column", event.target.value)}
        >
          <option value="">All</option>
          {columns.map((column) => (
            <option key={column.id} value={column.id}>
              {column.name}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="issues-filter-sort">
          Sort
        </label>
        <select
          id="issues-filter-sort"
          className="input"
          value={values.sort}
          onChange={(event) => onChange("sort", event.target.value)}
        >
          {SORT_FILTER_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
