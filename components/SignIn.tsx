"use client";

// Email sign-in. There is no server account yet: the email names the closet
// on this device, so the app can greet you and keep your looks together.

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";

const KEY = "fitcheck-account";
const EVENT = "fitcheck-account-change";
export const OPEN_SIGN_IN = "fitcheck-open-sign-in";

export interface Account {
  email: string;
  since: string;
}

export function isEmail(v: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
}

export function nameFromEmail(email: string): string {
  const first = email.split("@")[0].split(/[._+-]/)[0] ?? "";
  return first ? first[0].toUpperCase() + first.slice(1).toLowerCase() : "";
}

let cachedRaw: string | null | undefined;
let cached: Account | null = null;
function read(): Account | null {
  const raw = localStorage.getItem(KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    try {
      const v = raw ? (JSON.parse(raw) as Account) : null;
      cached = v && isEmail(v.email) ? v : null;
    } catch {
      cached = null;
    }
  }
  return cached;
}
function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function useAccount(): [Account | null, (email: string | null) => void] {
  const account = useSyncExternalStore(subscribe, read, () => null);
  const set = (email: string | null) => {
    if (email) localStorage.setItem(KEY, JSON.stringify({ email: email.trim().toLowerCase(), since: new Date().toISOString() }));
    else localStorage.removeItem(KEY);
    window.dispatchEvent(new Event(EVENT));
  };
  return [account, set];
}

export function SignInForm({ onDone }: { onDone?: () => void }) {
  const id = useId();
  const [, setAccount] = useAccount();
  const [email, setEmail] = useState("");
  const [error, setError] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);
  return (
    <form
      className="signin-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!isEmail(email)) return setError(true);
        setAccount(email);
        onDone?.();
      }}
    >
      <label htmlFor={id}>Email</label>
      <div className="signin-row">
        <input
          ref={input}
          id={id}
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          aria-invalid={error || undefined}
          aria-describedby={error ? `${id}-err` : undefined}
          onChange={(e) => {
            setEmail(e.target.value);
            setError(false);
          }}
        />
        <button type="submit" className="btn btn-primary">
          Continue
        </button>
      </div>
      {error && (
        <p id={`${id}-err`} className="signin-error" role="alert">
          Enter a valid email.
        </p>
      )}
      <p className="signin-note">Your closet stays on this device.</p>
    </form>
  );
}

/** Header button: "Sign in", or your name with a sign-out option. */
export function SignInButton() {
  const [account, setAccount] = useAccount();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(OPEN_SIGN_IN, show);
    return () => window.removeEventListener(OPEN_SIGN_IN, show);
  }, []);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);
  return (
    <div className="signin" ref={box}>
      <button type="button" className="btn btn-ghost signin-btn" aria-expanded={open} onClick={() => setOpen(!open)}>
        {account ? (
          <>
            <span className="signin-avatar" aria-hidden="true">
              {account.email[0].toUpperCase()}
            </span>
            <span className="visually-hidden">Signed in as </span>
            {nameFromEmail(account.email)}
          </>
        ) : (
          "Sign in"
        )}
      </button>
      {open && (
        <div className="signin-pop" role="dialog" aria-label={account ? "Your account" : "Sign in"}>
          {account ? (
            <>
              <p className="signin-who">{account.email}</p>
              <button
                type="button"
                className="btn btn-small"
                onClick={() => {
                  setAccount(null);
                  setOpen(false);
                }}
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <p className="signin-title">Sign in</p>
              <SignInForm onDone={() => setOpen(false)} />
            </>
          )}
        </div>
      )}
    </div>
  );
}
