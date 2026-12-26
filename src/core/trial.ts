/** How long the public studio is free before making videos and pictures needs a plan. */
export const TRIAL_DAYS = 14;
export const TRIAL_OVER = `Your ${TRIAL_DAYS}-day free trial has ended. Your work is safe. To keep making videos and pictures, open Saving and help.`;
/** Days still free, counting the day the trial started. */
export const daysLeft = (started: number, now = Date.now()) => Math.max(0, Math.ceil((started + TRIAL_DAYS * 864e5 - now) / 864e5));
