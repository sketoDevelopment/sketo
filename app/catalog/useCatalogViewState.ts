"use client";

import {
  type Dispatch,
  type SetStateAction,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { ScrollSmoother } from "gsap/ScrollSmoother";
import { ScrollTrigger } from "gsap/ScrollTrigger";

type StoredCatalogView<T> = {
  state: T;
  scrollY: number;
};

type CatalogViewStateOptions<T> = {
  storageKey: string;
  initialState: T;
  parse: (value: unknown) => T | null;
};

export default function useCatalogViewState<T>({
  storageKey,
  initialState,
  parse,
}: CatalogViewStateOptions<T>): {
  state: T;
  setState: Dispatch<SetStateAction<T>>;
  saveScrollPosition: () => void;
  isRestored: boolean;
} {
  const [state, setState] = useState(initialState);
  const stateRef = useRef(state);
  const scrollYRef = useRef(0);
  const restoredRef = useRef(false);
  const [isRestored, setIsRestored] = useState(false);

  useLayoutEffect(() => {
    stateRef.current = state;
  }, [state]);

  useLayoutEffect(() => {
    // Restore before the first navigation paint so the default filters never flash.
    try {
      const rawValue = window.sessionStorage.getItem(storageKey);

      if (rawValue) {
        const storedValue = JSON.parse(rawValue) as Partial<StoredCatalogView<unknown>>;
        const parsedState = parse(storedValue.state);

        if (parsedState) {
          stateRef.current = parsedState;
          scrollYRef.current =
            typeof storedValue.scrollY === "number" && storedValue.scrollY >= 0
              ? storedValue.scrollY
              : 0;
          // eslint-disable-next-line react-hooks/set-state-in-effect -- Restore browser-only state before paint on catalog return.
          setState(parsedState);
        }
      }
    } catch {
      // Ignore malformed or unavailable session storage and use defaults.
    }

    restoredRef.current = true;
    setIsRestored(true);
  }, [parse, storageKey]);

  useLayoutEffect(() => {
    if (!isRestored) return;

    // The restored filters and expanded grid are now committed. Synchronize
    // scroll before paint, without showing the grid at the top for two frames.
    const smoother = ScrollSmoother.get();
    if (smoother) {
      ScrollTrigger.refresh();
      smoother.scrollTop(scrollYRef.current);
    } else {
      window.scrollTo({ top: scrollYRef.current, behavior: "instant" });
    }
  }, [isRestored]);

  useEffect(() => {
    if (!isRestored) return;

    try {
      window.sessionStorage.setItem(
        storageKey,
        JSON.stringify({ state, scrollY: scrollYRef.current }),
      );
    } catch {
      // Catalog navigation should still work if browser storage is unavailable.
    }
  }, [isRestored, state, storageKey]);

  const saveScrollPosition = useCallback(() => {
    if (!restoredRef.current) return;

    const scrollY = Math.max(0, ScrollSmoother.get()?.scrollTop() ?? window.scrollY);
    scrollYRef.current = scrollY;

    try {
      window.sessionStorage.setItem(
        storageKey,
        JSON.stringify({ state: stateRef.current, scrollY }),
      );
    } catch {
      // Catalog navigation should still work if browser storage is unavailable.
    }
  }, [storageKey]);

  useEffect(() => {
    window.addEventListener("pagehide", saveScrollPosition);

    return () => {
      window.removeEventListener("pagehide", saveScrollPosition);
      // Navigation links save before leaving; cleanup runs after the next route may reset scroll.
    };
  }, [saveScrollPosition]);

  return { state, setState, saveScrollPosition, isRestored };
}
