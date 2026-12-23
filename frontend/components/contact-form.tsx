"use client";

import { useState } from "react";
import { focus } from "@/lib/browser";
import Photo from "./photo";
import { Icon } from "./ui";

export default function ContactForm() {
  const [draft, edit] = useState({
      type: "Product guidance",
      name: "",
      email: "",
      message: "",
    }),
    [preview, show] = useState(false),
    [err, error] = useState("");
  return (
    <section className="split wrap block contact">
      <Photo name="scenes/garden" early alt="A garden beyond a walnut window sill" />
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          const key = !(e.currentTarget.elements.namedItem("email") as HTMLInputElement).validity
            .valid
            ? "email"
            : !draft.message.trim()
              ? "message"
              : "";
          error(key);
          if (key) focus(key, true);
          else {
            show(true);
            focus("preview", true);
          }
        }}
      >
        <p className="eyebrow">Local preview</p>
        <h1 id="preview" tabIndex={-1}>
          {preview ? "Your enquiry" : "Contact"}
        </h1>
        {preview ? (
          <>
            <h3>{draft.type}</h3>
            <p>
              {draft.name} {draft.email}
            </p>
            <p className="message">{draft.message}</p>
            <p>This preview stays in your browser. No message has been sent.</p>
            <button
              type="button"
              className="quiet"
              onClick={() => {
                show(false);
                focus("message", true);
              }}
            >
              Edit enquiry
            </button>
          </>
        ) : (
          <>
            <p>Compose a sample message. This form has no external recipient.</p>
            <label>
              Enquiry type
              <select value={draft.type} onChange={(e) => edit({ ...draft, type: e.target.value })}>
                {["Product guidance", "Room planning", "Finishes", "The project"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Display name (optional)
              <input
                value={draft.name}
                maxLength={120}
                onChange={(e) => edit({ ...draft, name: e.target.value })}
              />
            </label>
            <label>
              Email (optional)
              <input
                id="email"
                name="email"
                type="email"
                aria-invalid={err === "email"}
                aria-describedby="email-error"
                value={draft.email}
                onChange={(e) => edit({ ...draft, email: e.target.value })}
              />
              <small id="email-error">
                {err === "email" ? "Enter a valid email or leave this blank." : ""}
              </small>
            </label>
            <label>
              Message
              <textarea
                required
                id="message"
                rows={5}
                maxLength={2000}
                aria-invalid={err === "message"}
                aria-describedby="message-error"
                value={draft.message}
                onChange={(e) => edit({ ...draft, message: e.target.value })}
              />
              <small id="message-error">
                {err === "message"
                  ? "Write a message to preview."
                  : draft.message.length + " / 2,000"}
              </small>
            </label>
            <button className="primary">
              Preview enquiry
              <Icon />
            </button>
          </>
        )}
      </form>
    </section>
  );
}
