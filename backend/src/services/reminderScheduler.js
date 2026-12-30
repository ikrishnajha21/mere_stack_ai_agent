const Reminder = require("../models/Reminder");
const ReminderNotification = require("../models/ReminderNotification");

const POLL_INTERVAL_MS = 15000;
const CLAIM_DURATION_MS = 60000;
const MAX_DELIVERY_ATTEMPTS = 5;
const MAX_REMINDERS_PER_PASS = 100;

const zonedParts = (date, timeZone) => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return {
    year: Number(values.year),
    month: Number(values.month),
    day: Number(values.day),
    hour: Number(values.hour),
    minute: Number(values.minute),
    second: Number(values.second),
  };
};

const localTimestamp = (parts) =>
  Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second
  );

const getOffset = (date, timeZone) => {
  const roundedDate = new Date(Math.floor(date.getTime() / 1000) * 1000);
  return localTimestamp(zonedParts(roundedDate, timeZone)) - roundedDate.getTime();
};

const localTimeToDate = (parts, timeZone) => {
  const targetLocalTimestamp = localTimestamp(parts);
  const approximateDate = new Date(targetLocalTimestamp);
  const offsets = new Set([
    getOffset(new Date(approximateDate.getTime() - 12 * 60 * 60 * 1000), timeZone),
    getOffset(new Date(approximateDate.getTime() + 12 * 60 * 60 * 1000), timeZone),
  ]);
  const candidates = [...offsets].map(
    (offset) => new Date(targetLocalTimestamp - offset)
  );
  const exactMatch = candidates
    .filter((candidate) => localTimestamp(zonedParts(candidate, timeZone)) === targetLocalTimestamp)
    .sort((left, right) => left - right)[0];
  if (exactMatch) return exactMatch;

  const afterGap = candidates
    .filter(
      (candidate) =>
        localTimestamp(zonedParts(candidate, timeZone)) > targetLocalTimestamp
    )
    .sort((left, right) => left - right)[0];
  if (afterGap) return afterGap;

  throw new Error("Unable to calculate the next reminder time.");
};

const addLocalDays = (parts, days) => {
  const date = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + days));
  return {
    ...parts,
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
  };
};

const nextOccurrence = (scheduledAt, recurrence, timeZone, now = new Date()) => {
  if (recurrence === "none") return null;
  const anchor = zonedParts(new Date(scheduledAt), timeZone);
  const localNow = zonedParts(now, timeZone);
  const nowDay = new Date(
    Date.UTC(localNow.year, localNow.month - 1, localNow.day)
  ).getUTCDay();
  const anchorDay = new Date(
    Date.UTC(anchor.year, anchor.month - 1, anchor.day)
  ).getUTCDay();

  let daysToAdd =
    recurrence === "weekly" ? (anchorDay - nowDay + 7) % 7 : 0;
  let candidateParts = addLocalDays(localNow, daysToAdd);
  candidateParts = {
    ...candidateParts,
    hour: anchor.hour,
    minute: anchor.minute,
    second: anchor.second,
  };

  let candidate = localTimeToDate(candidateParts, timeZone);
  if (candidate <= now) {
    candidateParts = addLocalDays(
      candidateParts,
      recurrence === "weekly" ? 7 : 1
    );
    candidate = localTimeToDate(candidateParts, timeZone);
  }
  return candidate;
};

const deliverReminder = async (reminder, deliveredAt) => {
  try {
    await ReminderNotification.updateOne(
      {
        reminderId: reminder._id,
        scheduledFor: reminder.scheduledAt,
      },
      {
        $setOnInsert: {
          reminderId: reminder._id,
          taskId: reminder.taskId,
          taskTitle: reminder.taskTitle,
          message: reminder.message,
          scheduledFor: reminder.scheduledAt,
          deliveredAt,
        },
      },
      { upsert: true }
    );
  } catch (error) {
    if (error.code !== 11000) throw error;
  }

  const nextAt =
    reminder.recurrence === "none"
      ? null
      : nextOccurrence(
          reminder.scheduledAt,
          reminder.recurrence,
          reminder.timeZone,
          deliveredAt
        );

  await Reminder.updateOne(
    { _id: reminder._id, status: "processing" },
    {
      $set: {
        status: nextAt ? "pending" : "delivered",
        scheduledAt: nextAt || reminder.scheduledAt,
        claimUntil: null,
        lastDeliveredAt: deliveredAt,
      },
    }
  );
};

const processDueReminders = async (now = new Date()) => {
  for (let processed = 0; processed < MAX_REMINDERS_PER_PASS; processed += 1) {
    const reminder = await Reminder.findOneAndUpdate(
      {
        scheduledAt: { $lte: now },
        $or: [
          { status: "pending" },
          {
            status: "processing",
            $or: [{ claimUntil: null }, { claimUntil: { $lte: now } }],
          },
        ],
      },
      {
        $set: {
          status: "processing",
          claimUntil: new Date(now.getTime() + CLAIM_DURATION_MS),
        },
        $inc: { deliveryAttempts: 1 },
      },
      { new: true, sort: { scheduledAt: 1 } }
    );
    if (!reminder) return;

    try {
      await deliverReminder(reminder, now);
    } catch (error) {
      console.error("Reminder Delivery Error:", error.message);
      const exhausted = reminder.deliveryAttempts >= MAX_DELIVERY_ATTEMPTS;
      await Reminder.updateOne(
        { _id: reminder._id, status: "processing" },
        {
          $set: {
            status: exhausted ? "failed" : "processing",
            claimUntil: exhausted
              ? null
              : new Date(Date.now() + CLAIM_DURATION_MS),
          },
        }
      );
    }
  }
};

const startReminderScheduler = () => {
  let running = false;
  const run = async () => {
    if (running) return;
    running = true;
    try {
      await processDueReminders();
    } catch (error) {
      console.error("Reminder Scheduler Error:", error.message);
    } finally {
      running = false;
    }
  };

  void run();
  const intervalId = setInterval(run, POLL_INTERVAL_MS);
  return () => clearInterval(intervalId);
};

module.exports = { nextOccurrence, processDueReminders, startReminderScheduler };
