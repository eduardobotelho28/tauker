"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Modal } from "@/components/ui/Modal";

// Props each modal receives; placeholders take none until their feature blocks land.
type ModalPropsMap = {
  login: Record<string, never>;
  history: Record<string, never>;
};

export type ModalName = keyof ModalPropsMap;

// Union of [name, props] tuples so a modal name always travels with its own props.
type OpenModalArgs = { [N in ModalName]: [name: N, props: ModalPropsMap[N]] }[ModalName];

type ModalContextValue = {
  openModal: (...args: OpenModalArgs) => void;
  closeModal: () => void;
};

const ModalContext = createContext<ModalContextValue | null>(null);

export function useModal(): ModalContextValue {
  const context = useContext(ModalContext);
  if (!context) throw new Error("useModal must be used inside <ModalProvider>");
  return context;
}

function renderModal([name]: OpenModalArgs): { title: string; body: ReactNode } {
  switch (name) {
    case "login":
      return { title: "Entrar", body: <p>Em breve.</p> };
    case "history":
      return { title: "Histórico", body: <p>Em breve.</p> };
  }
}

export function ModalProvider({ children }: { children: ReactNode }) {
  const [current, setCurrent] = useState<OpenModalArgs | null>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  const openModal = useCallback((...args: OpenModalArgs) => {
    // Only the first modal's opener gets focus back; swapping modals keeps the original origin.
    if (!returnFocusRef.current && document.activeElement instanceof HTMLElement) {
      returnFocusRef.current = document.activeElement;
    }
    setCurrent(args);
  }, []);

  const closeModal = useCallback(() => setCurrent(null), []);

  useEffect(() => {
    if (current) return;
    returnFocusRef.current?.focus();
    returnFocusRef.current = null;
  }, [current]);

  const value = useMemo(() => ({ openModal, closeModal }), [openModal, closeModal]);
  const content = current ? renderModal(current) : null;

  return (
    <ModalContext.Provider value={value}>
      {children}
      <Modal open={current !== null} onClose={closeModal} title={content?.title ?? ""}>
        {content?.body}
      </Modal>
    </ModalContext.Provider>
  );
}
