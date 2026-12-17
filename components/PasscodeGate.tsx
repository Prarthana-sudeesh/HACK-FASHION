"use client";

import { useEffect, useId, useState } from "react";
import { api, setPasscode } from "@/lib/api";
import { useStore } from "./Store";

/** Asks for DEMO_PASSCODE when the server requires one. Paid routes check it server-side. */
export function PasscodeGate() {
  const { status } = useStore();
  const id = useId();
  const [ok, setOk] = useState<boolean | null>(null);
  const [value, setValue] = useState("");
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!status?.passcodeRequired) return;
    api.checkPasscode().then(() => setOk(true), () => setOk(false));
  }, [status?.passcodeRequired]);

  if (!status?.passcodeRequired || ok !== false) return null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setPasscode(value.trim());
    try {
      await api.checkPasscode();
      setOk(true);
      setError(false);
    } catch {
      setError(true);
    }
  }

  return (
    <form className="gate" onSubmit={(e) => void submit(e)}>
      <label htmlFor={id}>This demo is protected. Enter the passcode to use try-on and AI features:</label>
      <div className="row">
        <input id={id} type="password" autoComplete="off" value={value} onChange={(e) => setValue(e.target.value)} />
        <button className="btn btn-primary" type="submit">
          Unlock
        </button>
      </div>
      {error && <p role="alert" className="error-text">That passcode didn't work.</p>}
    </form>
  );
}
