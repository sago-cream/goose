export const preferenceKey = "goose.preferences.v1";
export const choices = {
  activity: ["Lazy", "Normal", "Energetic"],
  honks: ["Off", "Rare", "Normal", "Frequent"],
  wandering: ["Stay put", "Walk", "Walk and fly"],
  size: ["Small", "Medium", "Large"],
} as const;
export const defaults = {
  water: 40,
  posture: 30,
  snooze: 5,
  waterOn: true,
  postureOn: true,
  quiet: true,
  from: "22:00",
  until: "08:00",
  reminderSound: true,
  presenting: true,
  activity: "Normal",
  honks: "Normal",
  wandering: "Walk and fly",
  size: "Medium",
  volume: 100,
  updates: false,
};
export type Preferences = typeof defaults;
export function readPreferences(): Preferences {
  const p = { ...defaults };
  try {
    const raw = JSON.parse(localStorage.getItem(preferenceKey) ?? "null");
    if (!raw) {
      const legacy = JSON.parse(
        localStorage.getItem("goose.reminders.v1") ?? "null",
      );
      p.waterOn = legacy?.enabled?.water !== false;
      p.postureOn = legacy?.enabled?.posture !== false;
      p.quiet = legacy?.quiet !== false;
      return p;
    }
    for (const key of Object.keys(p) as (keyof Preferences)[]) {
      const v = raw[key];
      if (typeof v !== typeof p[key]) continue;
      if (
        typeof v === "number" &&
        (!Number.isInteger(v) ||
          v < (key === "volume" ? 0 : 1) ||
          v > (key === "volume" ? 100 : 240))
      )
        continue;
      if (
        (key === "from" || key === "until") &&
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(v)
      )
        continue;
      if (
        key in choices &&
        !(choices[key as keyof typeof choices] as readonly string[]).includes(v)
      )
        continue;
      Object.assign(p, { [key]: v });
    }
  } catch {
    /* Keep defaults if storage is unavailable. */
  }
  return p;
}
