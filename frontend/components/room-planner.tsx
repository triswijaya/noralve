"use client";

import { useEffect, useState } from "react";
import { money, product } from "@/lib/catalog";
import { focus, updateQuery } from "@/lib/browser";
import { frame } from "@/lib/photos";
import {
  budgetStep,
  errors,
  example,
  fields,
  intents,
  recommend,
  type Field,
  type Space,
} from "@/lib/room";
import { read, write } from "@/lib/storage";
import Photo from "./photo";
import { GuidePlan, Plan } from "./room-plan";
import { useStore } from "./store";
import { Link } from "./ui";

const valid = (space: unknown) =>
  Object.keys(errors(space as Space)).length ? null : (space as Space);

export default function RoomPlanner({ intent }: { intent: Space["intent"] }) {
  const { offers } = useStore();
  const [s, change] = useState<Space>({
    ...example,
    intent,
    budget: intent === "focused" ? 75_000_000 : example.budget,
  });
  const [submitted, submit] = useState(false),
    [dirty, mark] = useState(false),
    [invalid, check] = useState<ReturnType<typeof errors>>({});
  const [saved, save] = useState<Space | null>(null),
    [feedback, say] = useState("");
  useEffect(() => save(valid(read("room"))), []);
  const result = submitted ? recommend(s, offers) : null;
  function edit(d: Partial<Space>) {
    change({ ...s, ...d });
    if (submitted) {
      mark(true);
    }
    submit(false);
    check({});
    say("");
  }
  function find(space: Space) {
    const err = errors(space);
    check(err);
    if (Object.keys(err).length) {
      focus(Object.keys(err)[0], true);
      return;
    }
    change(space);
    submit(true);
    mark(false);
    say("");
    updateQuery({ intent: space.intent });
    focus("result", true);
  }
  return (
    <div className="wrap">
      <section className="room-title block split">
        <div>
          <p className="eyebrow">Listening Room</p>
          <h1>Start with your room.</h1>
          <p className="lead">
            Describe your space and we’ll suggest an object and a place to begin.
          </p>
        </div>
        <div>
          <GuidePlan m="span" />
          <small>Example arrangement</small>
        </div>
      </section>
      <div className="split block ruled planner" id="room-form">
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            find(s);
          }}
        >
          <fieldset>
            <legend>How do you listen?</legend>
            <div className="intent">
              {(Object.keys(intents) as Space["intent"][]).map((i) => (
                <label key={i}>
                  <input
                    name="intent"
                    type="radio"
                    checked={s.intent === i}
                    onChange={() => edit({ intent: i })}
                  />
                  {intents[i]}
                </label>
              ))}
            </div>
          </fieldset>
          {s.intent === "cinema" && (
            <label className="check">
              <input
                type="checkbox"
                checked={s.earc}
                onChange={(e) => edit({ earc: e.target.checked })}
              />
              My TV has HDMI eARC
            </label>
          )}
          <div className="numbers">
            {(Object.keys(fields) as Field[]).map((k) => (
              <label key={k}>
                {fields[k][0]}
                <input
                  id={k}
                  type="number"
                  min={fields[k][1]}
                  max={fields[k][2]}
                  step={k === "budget" ? budgetStep : 0.1}
                  required
                  value={Number.isFinite(s[k]) ? s[k] : ""}
                  onChange={(e) => edit({ [k]: e.target.valueAsNumber })}
                  aria-invalid={!!invalid[k]}
                  aria-describedby={invalid[k] ? k + "-err" : undefined}
                />
                {invalid[k] && <small id={k + "-err"}>{invalid[k]}</small>}
              </label>
            ))}
          </div>
          <small>
            Your budget is {money(s.budget || 0)}, an editable starting amount. Dimensions use 0.1 m
            increments.
          </small>
          <label>
            Finish preference
            <select
              value={s.finish}
              onChange={(e) => edit({ finish: e.target.value as Space["finish"] })}
            >
              <option value="any">No preference</option>
              <option value="pale">Pale</option>
              <option value="warm">Warm</option>
            </select>
          </label>
          <button className="primary">Find a setup</button>
          {saved && (
            <button type="button" className="quiet" onClick={() => find(saved)}>
              Load saved room
            </button>
          )}
        </form>
        <section className="result">
          <p className="eyebrow">Your room &nbsp; / &nbsp; Plan</p>
          {!Object.keys(errors({ ...s, budget: 0 })).length ? (
            <Plan s={s} points={result?.points} />
          ) : (
            <p>Check your room measurements to see the plan.</p>
          )}
          {dirty && <p role="status">Room changed. Update your setup.</p>}
          {result && (
            <>
              <h2 id="result" tabIndex={-1}>
                {result.p?.name ||
                  (s.intent === "cinema" ? "No compatible TV setup." : "Outside this budget.")}
              </h2>
              {result.f && (
                <>
                  <div className="recommended">
                    <Photo name={frame(result.f)} size="130px" alt={result.f.name} />
                    <p>
                      {result.f.name}
                      <br />
                      {money(result.price)}
                      {result.m === "span" ? " per pair" : ""}
                    </p>
                  </div>
                  <p>{result.reasons.join(" ")}</p>
                </>
              )}
              {!!result.minimum && (
                <p>The lowest suitable demo price is {money(result.minimum)}.</p>
              )}
              {result.warnings.map((x) => (
                <p key={x}>{x}</p>
              ))}
              {result.f && <Link href={product(result.m, result.f.id)}>View product</Link>}
              <br />
              <Link href="/collection#compare">Compare alternatives</Link>
              <br />
              <button
                className="quiet"
                onClick={() => {
                  const durable = write("room", s);
                  save(s);
                  say(durable ? "Saved in this browser." : "Saved for this session only.");
                }}
              >
                {saved ? "Replace saved room" : "Save this room"}
              </button>
              <p role="status">{feedback}</p>
            </>
          )}
          <small>
            Placement suggestions use simple geometry and demo stock. They do not measure room
            acoustics.
          </small>
        </section>
      </div>
    </div>
  );
}
