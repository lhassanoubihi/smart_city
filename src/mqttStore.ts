import { create } from "zustand";
import {
  connectMqtt,
  disconnectMqtt,
  type MqttMessage,
  type MqttStatus,
} from "./mqtt";

interface MqttUiState {
  enabled: boolean;
  status: MqttStatus;
  error: string | null;
  lastMessageAt: number;
  messageCount: number;
  messages: MqttMessage[];
  setEnabled: (enabled: boolean) => void;
  setStatus: (status: MqttStatus, error: string | null) => void;
  messageReceived: (message: MqttMessage) => void;
  clearMessages: () => void;
}

export const useMqttStore = create<MqttUiState>((set) => ({
  enabled: false,
  status: "disabled",
  error: null,
  lastMessageAt: 0,
  messageCount: 0,
  messages: [],

  setEnabled: (enabled) => {
    set({ enabled });
    if (enabled) connectMqtt();
    else disconnectMqtt();
  },

  setStatus: (status, error) => set({ status, error }),

  messageReceived: (message) =>
    set((state) => ({
      lastMessageAt: message.at,
      messageCount: state.messageCount + 1,
      messages: [message, ...state.messages].slice(0, 12),
    })),

  clearMessages: () => set({ messages: [], messageCount: 0, lastMessageAt: 0 }),
}));
