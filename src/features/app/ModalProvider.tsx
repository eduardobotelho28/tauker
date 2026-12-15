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
import type { InterestId } from "@/config/interests";
import type { SessionUser } from "@/features/auth/auth-client";
import { LoginForm } from "@/features/auth/components/LoginForm";
import { SignUpForm } from "@/features/auth/components/SignUpForm";
import { SignUpInvite } from "@/features/auth/components/SignUpInvite";
import { HistoryModal } from "@/features/history/components/HistoryModal";
import { InterestsModal } from "@/features/interests/components/InterestsModal";
import { StreakModal } from "@/features/session/components/StreakModal";

type AuthModalProps = { onAuthenticated: (user: SessionUser) => void };

// Props each modal receives.
type ModalPropsMap = {
  login: AuthModalProps;
  signup: AuthModalProps;
  history: Record<string, never>;
  streak: { days: number };
  interests: { onSaved: (interestIds: InterestId[]) => void };
  invite: AuthModalProps & { onContinue: () => void };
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

function useModalContent(args: OpenModalArgs): {
  title: string;
  body: ReactNode;
  wide?: boolean;
  centerTitle?: boolean;
} {
  const { openModal, closeModal } = useModal();
  const [name, props] = args;
  switch (name) {
    case "login": {
      const onAuthenticated = (user: SessionUser) => {
        closeModal();
        props.onAuthenticated(user);
      };
      return {
        title: "Entrar",
        body: (
          <LoginForm
            onAuthenticated={onAuthenticated}
            onSwitchToSignUp={() => openModal("signup", props)}
          />
        ),
      };
    }
    case "signup": {
      const onAuthenticated = (user: SessionUser) => {
        closeModal();
        props.onAuthenticated(user);
      };
      return {
        title: "Criar conta",
        body: (
          <SignUpForm
            onAuthenticated={onAuthenticated}
            onSwitchToSignIn={() => openModal("login", props)}
          />
        ),
      };
    }
    case "history":
      return { title: "Histórico", body: <HistoryModal />, wide: true };
    case "interests":
      return {
        title: "Seus temas favoritos",
        body: (
          <InterestsModal
            onSaved={(interestIds) => {
              closeModal();
              props.onSaved(interestIds);
            }}
          />
        ),
      };
    case "invite":
      return {
        title: "Que tal criar uma conta?",
        body: (
          <SignUpInvite
            onSignUp={() => openModal("signup", { onAuthenticated: props.onAuthenticated })}
            onSignIn={() => openModal("login", { onAuthenticated: props.onAuthenticated })}
            onContinue={() => {
              closeModal();
              props.onContinue();
            }}
          />
        ),
      };
    case "streak":
      return {
        title: "Sua sequência",
        body: <StreakModal days={props.days} onClose={closeModal} />,
        centerTitle: true,
      };
  }
}

function ActiveModal({ args, onClose }: { args: OpenModalArgs; onClose: () => void }) {
  const { title, body, wide, centerTitle } = useModalContent(args);
  return (
    <Modal open onClose={onClose} title={title} wide={wide} centerTitle={centerTitle}>
      {body}
    </Modal>
  );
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

  return (
    <ModalContext.Provider value={value}>
      {children}
      {/* Keyed by name: swapping modals remounts the dialog so `autoFocus` applies again. */}
      {current && <ActiveModal key={current[0]} args={current} onClose={closeModal} />}
    </ModalContext.Provider>
  );
}
