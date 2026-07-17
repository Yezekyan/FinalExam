import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useWorkspaces } from "../hooks/useWorkspaces";

export function WorkspaceSwitcher({ currentWorkspaceId }: { currentWorkspaceId: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { data: workspaces } = useWorkspaces();
  const navigate = useNavigate();
  const current = workspaces?.find((workspace) => workspace.id === currentWorkspaceId);

  useEffect(() => {
    if (!isOpen) return;
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  return (
    <div className="workspace-switcher" ref={containerRef}>
      <button
        type="button"
        className="workspace-switcher__trigger"
        onClick={() => setIsOpen((open) => !open)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        {current?.name ?? "Switch workspace"}
        <span aria-hidden="true">▾</span>
      </button>

      {isOpen && (
        <ul className="workspace-switcher__menu" role="listbox">
          {workspaces?.map((workspace) => (
            <li key={workspace.id}>
              <button
                type="button"
                className="workspace-switcher__item"
                aria-selected={workspace.id === currentWorkspaceId}
                onClick={() => {
                  setIsOpen(false);
                  navigate(`/workspaces/${workspace.id}`);
                }}
              >
                {workspace.name}
              </button>
            </li>
          ))}
          <li>
            <button
              type="button"
              className="workspace-switcher__item workspace-switcher__item--all"
              onClick={() => {
                setIsOpen(false);
                navigate("/workspaces");
              }}
            >
              All workspaces
            </button>
          </li>
        </ul>
      )}
    </div>
  );
}
