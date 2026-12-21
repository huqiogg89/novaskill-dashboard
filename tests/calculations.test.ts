import { describe, expect, it } from "vitest";
import { calculateHeadcountSummary, calculateShiftScenario } from "@/lib/calculations";

describe("NovaSkill staffing calculations", () => {
  it("computes exact daily shift need and 5/2 headcounts", () => {
    const summary = calculateHeadcountSummary();
    expect(summary.exactDailyShiftNeed).toBe(6.86);
    expect(summary.roundedDailyShiftNeed).toBe(7);
    expect(summary.weeklyHoursRequired).toBe(336);
    expect(summary.staffAt6Shifts).toBe(8);
    expect(summary.exactStaffAt52).toBe(9.6);
    expect(summary.baseStaffAt52).toBe(10);
    expect(summary.staffWithReserve).toBe(12);
  });

  it("marks <= 6 managers per shift as deficit", () => {
    const s6 = calculateShiftScenario(6);
    expect(s6.availableHoursPerDay).toBe(42);
    expect(s6.hoursDelta).toBe(-6);
    expect(s6.hoursPerManager).toBe(8);
    expect(s6.status).toBe("deficit");
  });

  it("marks 7–8 managers per shift as balance", () => {
    const s7 = calculateShiftScenario(7);
    expect(s7.availableHoursPerDay).toBe(49);
    expect(s7.hoursDelta).toBe(1);
    expect(s7.status).toBe("balance");

    const s8 = calculateShiftScenario(8);
    expect(s8.status).toBe("balance");
  });

  it("marks >= 9 managers per shift as reserve", () => {
    const s9 = calculateShiftScenario(9);
    expect(s9.availableHoursPerDay).toBe(63);
    expect(s9.hoursDelta).toBe(15);
    expect(s9.status).toBe("reserve");
  });
});
