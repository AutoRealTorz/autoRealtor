import { Field, inputClass } from "@/components/ui";
import { showingTimeOptions } from "@/lib/time";

export function WhenFields({ date, time, minDate }: { date: string; time: string; minDate: string }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Date" hint="Times are Halifax local, Atlantic time.">
        <input className={inputClass} type="date" name="date" required defaultValue={date} min={minDate} />
      </Field>
      <Field label="Start" hint="A showing is 60 minutes, so the hour has to fit a realtor’s day.">
        <select className={inputClass} name="time" required defaultValue={time}>
          {showingTimeOptions().map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </Field>
    </div>
  );
}
