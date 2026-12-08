import { describe, expect, it } from "vitest";
import {
  REMINDER_ID,
  describeReminderTime,
  notificationPath,
  parseReminderSetting,
  parseReminderTime,
  reminderNotification,
} from "./reminder";

describe("parseReminderTime", () => {
  it("reads a 24-hour time from the time picker", () => {
    expect(parseReminderTime("07:30")).toEqual({ hour: 7, minute: 30 });
    expect(parseReminderTime("00:00")).toEqual({ hour: 0, minute: 0 });
    expect(parseReminderTime(" 23:59 ")).toEqual({ hour: 23, minute: 59 });
  });
  it("refuses anything else", () => {
    for (const value of ["", "7:30", "24:00", "12:60", "noon", "12:30:00"]) expect(parseReminderTime(value)).toBeNull();
  });
});

describe("parseReminderSetting", () => {
  it("defaults to off at 19:00", () => {
    expect(parseReminderSetting(null)).toEqual({ enabled: false, time: "19:00" });
    expect(parseReminderSetting("not json")).toEqual({ enabled: false, time: "19:00" });
  });
  it("reads a saved setting, fixing a bad time", () => {
    expect(parseReminderSetting('{"enabled":true,"time":"08:15"}')).toEqual({ enabled: true, time: "08:15" });
    expect(parseReminderSetting('{"enabled":true,"time":"8am"}')).toEqual({ enabled: true, time: "19:00" });
    expect(parseReminderSetting('{"enabled":"yes"}')).toEqual({ enabled: false, time: "19:00" });
  });
});

describe("reminderNotification", () => {
  it("repeats daily at the chosen time, inexactly, and opens Practise", () => {
    const n = reminderNotification({ hour: 8, minute: 5 });
    expect(n.id).toBe(REMINDER_ID);
    expect(n.schedule.on).toEqual({ hour: 8, minute: 5 });
    expect(n.isExactNotification).toBe(false);
    expect(notificationPath(n.extra)).toBe("/practice");
  });
});

describe("notificationPath", () => {
  it("only allows paths on this site", () => {
    expect(notificationPath({ path: "/practice" })).toBe("/practice");
    expect(notificationPath({ path: "//evil.example" })).toBeNull();
    expect(notificationPath({ path: "https://evil.example" })).toBeNull();
    expect(notificationPath({ path: "/\\evil.example" })).toBeNull();
    expect(notificationPath({})).toBeNull();
    expect(notificationPath(null)).toBeNull();
  });
});

describe("describeReminderTime", () => {
  it("writes a friendly 12-hour time", () => {
    expect(describeReminderTime({ hour: 19, minute: 0 })).toBe("7:00 pm");
    expect(describeReminderTime({ hour: 0, minute: 5 })).toBe("12:05 am");
    expect(describeReminderTime({ hour: 12, minute: 30 })).toBe("12:30 pm");
  });
});
