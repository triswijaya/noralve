"use client";

import { useState } from "react";
import { useSend, values } from "./admin-forms";

export function PasswordForm() {
  const { send, busy, status } = useSend();
  const [changed, setChanged] = useState(false);
  if (changed)
    return (
      <p role="status">Your password is changed. Every other device has been logged out.</p>
    );
  return (
    <form
      onSubmit={(e) => {
        const form = values(e);
        const body = {
          currentPassword: form.get("currentPassword"),
          newPassword: form.get("newPassword"),
        };
        send("POST", "/session/password", body, () => setChanged(true));
      }}
    >
      <label>
        Current password
        <input name="currentPassword" type="password" autoComplete="current-password" required />
      </label>
      <label>
        New password, at least 12 characters
        <input
          name="newPassword"
          type="password"
          autoComplete="new-password"
          minLength={12}
          maxLength={200}
          required
        />
      </label>
      {status}
      <button className="action" disabled={busy}>
        Change password
      </button>
    </form>
  );
}
