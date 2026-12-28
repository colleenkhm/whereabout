"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// Cloudflare Turnstile bot check for sending sign-in codes (#121).
// Supabase checks the token once CAPTCHA protection is on in its Auth settings.
// No site key = widget off, so local dev and builds without the secret still work.
const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

type Turnstile = {
  render: (el: HTMLElement, options: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

let scriptPromise: Promise<Turnstile> | null = null;

function loadTurnstile(): Promise<Turnstile> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  scriptPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("turnstile missing")));
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("turnstile failed to load"));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

export type TurnstileState = {
  // Attach to an empty div. Only shows itself when Cloudflare wants an interaction.
  ref: React.RefObject<HTMLDivElement | null>;
  enabled: boolean;
  token: string | null;
  failed: boolean;
  // Tokens are single use: call after each request that spent one.
  reset: () => void;
};

export function useTurnstile(): TurnstileState {
  const ref = useRef<HTMLDivElement | null>(null);
  const widget = useRef<{ api: Turnstile; id: string } | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!SITE_KEY || !ref.current) return;
    const el = ref.current;
    let cancelled = false;
    loadTurnstile()
      .then((api) => {
        if (cancelled) return;
        const id = api.render(el, {
          sitekey: SITE_KEY,
          appearance: "interaction-only",
          callback: (t: string) => {
            setFailed(false);
            setToken(t);
          },
          "expired-callback": () => setToken(null),
          "error-callback": () => {
            setToken(null);
            setFailed(true);
          },
        });
        widget.current = { api, id };
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
      if (widget.current) widget.current.api.remove(widget.current.id);
      widget.current = null;
    };
  }, []);

  const reset = useCallback(() => {
    setToken(null);
    if (widget.current) widget.current.api.reset(widget.current.id);
  }, []);

  return { ref, enabled: Boolean(SITE_KEY), token, failed, reset };
}
