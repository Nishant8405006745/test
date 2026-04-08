import { create } from "zustand";
import type { Session } from "@supabase/supabase-js";

type State = {
  session: Session | null;
  setSession: (s: Session | null) => void;
};

export const useSessionStore = create<State>((set) => ({
  session: null,
  setSession: (session) => set({ session }),
}));
