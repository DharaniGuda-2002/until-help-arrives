import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AccessibilityInfo } from 'react-native';

import type { Brief } from './briefing';
import { evaluateDescription } from './safety.rules';

export const escalatedTitle = 'Call 911 yourself now.';

interface Emergency {
  escalated: boolean;
  /** Shows the 911 instruction on every emergency screen. Nothing can lower it. */
  escalate: () => void;
  /** Runs the danger-sign rules on anything the user types. */
  checkWords: (text: string) => void;
  /** The last words from the voice screen. */
  transcript: string;
  setTranscript: (text: string) => void;
  brief: Brief;
  isBriefReviewed: boolean;
  editBrief: (changes: Brief) => void;
  reviewBrief: (brief: Brief) => void;
  /** Puts a new description on the card. The same words again do not undo a correction. */
  setDescription: (text: string) => void;
}

const EmergencyContext = createContext<Emergency | null>(null);

/** Holds what the user entered, in memory only. Do not save, log or put it in a URL. */
export function EmergencyProvider({ children }: { children: ReactNode }) {
  const [escalated, setEscalated] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [brief, setBrief] = useState<Brief>({});
  const [isBriefReviewed, setIsBriefReviewed] = useState(false);
  const description = useRef('');
  const hasEscalated = useRef(false);
  const isOpen = useRef(true);

  useEffect(() => {
    isOpen.current = true;
    return () => {
      isOpen.current = false;
    };
  }, []);

  const escalate = useCallback(() => {
    // A late reply can arrive after the user has left.
    if (hasEscalated.current || !isOpen.current) return;
    hasEscalated.current = true;
    setEscalated(true);
    AccessibilityInfo.announceForAccessibility(escalatedTitle);
  }, []);

  const checkWords = useCallback(
    (text: string) => {
      if (evaluateDescription(text).escalated) escalate();
    },
    [escalate],
  );

  const editBrief = useCallback(
    (changes: Brief) => {
      setBrief((current) => ({ ...current, ...changes }));
      setIsBriefReviewed(false);
      Object.values(changes).forEach(checkWords);
    },
    [checkWords],
  );

  const reviewBrief = useCallback((reviewed: Brief) => {
    setBrief(reviewed);
    setIsBriefReviewed(true);
  }, []);

  const setDescription = useCallback(
    (text: string) => {
      if (text === description.current) return;
      description.current = text;
      editBrief({ whatHappened: text });
    },
    [editBrief],
  );

  const value = useMemo(
    () => ({
      escalated,
      escalate,
      checkWords,
      transcript,
      setTranscript,
      brief,
      isBriefReviewed,
      editBrief,
      reviewBrief,
      setDescription,
    }),
    [
      escalated,
      escalate,
      checkWords,
      transcript,
      brief,
      isBriefReviewed,
      editBrief,
      reviewBrief,
      setDescription,
    ],
  );
  return <EmergencyContext value={value}>{children}</EmergencyContext>;
}

export function useEmergency(): Emergency {
  const emergency = use(EmergencyContext);
  if (!emergency) throw new Error('useEmergency must be used inside an EmergencyProvider');
  return emergency;
}
