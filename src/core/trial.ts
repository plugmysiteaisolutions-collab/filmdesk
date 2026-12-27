/** How long the public studio is free before making videos and pictures needs a plan. */
export const TRIAL_DAYS = 7;
export const TRIAL_OVER = `Your ${TRIAL_DAYS}-day free trial has ended. Your work is safe. To keep making videos and pictures, open Saving and help.`;
/** Days still free, counting the day the trial started. */
export const daysLeft = (started: number, now = Date.now()) => Math.max(0, Math.ceil((started + TRIAL_DAYS * 864e5 - now) / 864e5));

/** The time still left, fine enough that it visibly moves: "6 days 19 hours", then "19 hours 5 min". */
export function timeLeft(ends: number, now = Date.now()) {
  const min = Math.max(0, Math.floor((ends - now) / 60_000)), d = Math.floor(min / 1440), h = Math.floor((min % 1440) / 60), n = (x: number, word: string) => `${x} ${word}${x === 1 ? '' : 's'}`;
  return d ? `${n(d, 'day')} ${n(h, 'hour')}` : h ? `${n(h, 'hour')} ${min % 60} min` : `${min} min`;
}
