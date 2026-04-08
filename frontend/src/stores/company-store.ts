import { create } from "zustand";
import { persist } from "zustand/middleware";

type State = {
  companyId: string | null;
  setCompanyId: (id: string | null) => void;
};

export const useCompanyStore = create<State>()(
  persist(
    (set) => ({
      companyId: null,
      setCompanyId: (id) => set({ companyId: id }),
    }),
    { name: "hyglow-company" }
  )
);
