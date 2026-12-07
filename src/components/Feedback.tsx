import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FEEDBACK_STORAGE_KEY } from "../config";

type Helpful = "yes" | "some" | "no";

type SavedFeedback = {
  helpful: Helpful;
  note: string;
  savedAt: string;
};

const choices: { value: Helpful; label: string }[] = [
  { value: "yes", label: "Yes" },
  { value: "some", label: "A little" },
  { value: "no", label: "Not really" },
];

function readSaved(): SavedFeedback | null {
  try {
    const raw = localStorage.getItem(FEEDBACK_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedFeedback;
    if (!choices.some((choice) => choice.value === parsed.helpful)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function Feedback() {
  const [helpful, setHelpful] = useState<Helpful | "">("");
  const [note, setNote] = useState("");
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const savedRef = useRef<HTMLParagraphElement>(null);
  const scrollOnSave = useRef(false);

  useEffect(() => {
    const saved = readSaved();
    if (!saved) return;
    setHelpful(saved.helpful);
    setNote(saved.note ?? "");
    setSavedAt(saved.savedAt);
  }, []);

  useEffect(() => {
    if (!savedAt || !scrollOnSave.current) return;
    scrollOnSave.current = false;
    const node = savedRef.current;
    if (!node) return;
    const top = node.getBoundingClientRect().top + window.scrollY - 96;
    window.scrollTo({ top: Math.max(0, top), behavior: "instant" });
  }, [savedAt]);

  function save() {
    if (!helpful) return;
    const payload: SavedFeedback = { helpful, note: note.slice(0, 500), savedAt: new Date().toISOString() };
    localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(payload));
    scrollOnSave.current = true;
    setSavedAt(payload.savedAt);
  }

  return (
    <section className="card" aria-labelledby="feedback-title">
      <p className="kicker">Optional</p>
      <h2 id="feedback-title">Finished exploring?</h2>
      <p>Two quick questions. This stays on this phone.</p>
      <fieldset>
        <legend>Did this help you think about a city?</legend>
        {choices.map((choice) => (
          <label key={choice.value} className="choice">
            <input
              type="radio"
              name="helpful"
              value={choice.value}
              checked={helpful === choice.value}
              onChange={() => setHelpful(choice.value)}
            />
            {choice.label}
          </label>
        ))}
      </fieldset>
      <div className="field">
        <label htmlFor="feedback-note">What should we explain more clearly? You can leave this blank.</label>
        <textarea
          id="feedback-note"
          value={note}
          maxLength={500}
          rows={3}
          onChange={(event) => setNote(event.target.value)}
        />
      </div>
      <div className="actions">
        <button type="button" className="button" onClick={save} disabled={!helpful}>
          Save on this phone
        </button>
      </div>
      {savedAt ? (
        <p className="saved" ref={savedRef}>
          Saved on this phone. Nothing was sent to a server.
        </p>
      ) : null}
      <p className="fine">
        We do not use cookies, accounts, ads, or tracking. Your answer stays in this browser’s local storage.{" "}
        <Link to="/methods#privacy">Privacy note</Link>
      </p>
    </section>
  );
}
