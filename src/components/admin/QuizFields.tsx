import { toDateTimeLocalValue } from "@/lib/utils";

type QuizFieldsDefaults = {
  title?: string;
  description?: string | null;
  startAt?: Date | string;
  endAt?: Date | string;
};

export function QuizFields({ defaults }: { defaults?: QuizFieldsDefaults }) {
  return (
    <div className="space-y-4">
      <div>
        <label className="label" htmlFor="title">
          Title
        </label>
        <input
          id="title"
          name="title"
          className="input"
          defaultValue={defaults?.title ?? ""}
          placeholder="Saturday FOSS Quiz"
          required
        />
      </div>

      <div>
        <label className="label" htmlFor="description">
          Description <span className="text-slate-400">(optional)</span>
        </label>
        <textarea
          id="description"
          name="description"
          className="input min-h-24"
          defaultValue={defaults?.description ?? ""}
          placeholder="What this quiz covers, rules, anything participants should know."
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="startAt">
            Opens at (IST)
          </label>
          <input
            id="startAt"
            name="startAt"
            type="datetime-local"
            className="input"
            defaultValue={
              defaults?.startAt ? toDateTimeLocalValue(defaults.startAt) : ""
            }
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="endAt">
            Closes at (IST)
          </label>
          <input
            id="endAt"
            name="endAt"
            type="datetime-local"
            className="input"
            defaultValue={
              defaults?.endAt ? toDateTimeLocalValue(defaults.endAt) : ""
            }
            required
          />
        </div>
      </div>
      <p className="text-xs text-slate-500">
        Times are entered in IST (UTC+5:30). Participants see them in their
        local timezone. A typical window is 3 hours, e.g. 18:00–21:00 IST.
      </p>
    </div>
  );
}
