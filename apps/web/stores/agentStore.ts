import { create } from "zustand";

interface AgentState {
  activeAgent: string | null;
  activeColor: string;
  logs: string[];
  isProcessing: boolean;
  setActiveAgent: (agent: string, color: string) => void;
  addLog: (message: string) => void;
  setProcessing: (status: boolean) => void;
}

export const useAgentStore = create<AgentState>((set) => ({
  activeAgent: null,
  activeColor: "#4DF0FF",
  logs: ["[NVIDIA] Neural Core online."],
  isProcessing: false,

  setActiveAgent: (agent, color) =>
    set((state) => ({
      activeAgent: agent,
      activeColor: color,
      logs: [...state.logs, `[${new Date().toLocaleTimeString()}] 🧠 ${agent} activated (NVIDIA).`],
    })),

  addLog: (message) =>
    set((state) => ({
      logs: [...state.logs, `[${new Date().toLocaleTimeString()}] ${message}`],
    })),

  setProcessing: (status) => set({ isProcessing: status }),
}));