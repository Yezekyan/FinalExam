import { create } from "zustand";

interface UiState {
  selectedIssueId: string | null;
  openIssueDrawer: (issueId: string) => void;
  closeIssueDrawer: () => void;
}

export const useUiStore = create<UiState>((set) => ({
  selectedIssueId: null,
  openIssueDrawer: (issueId) => set({ selectedIssueId: issueId }),
  closeIssueDrawer: () => set({ selectedIssueId: null }),
}));
