var assert = require("assert");
var planner = require("../js/planner.js");

function date(value) {
  return planner.parseDate(value);
}

var weekdayPlan = {
  materialName: "宅建テキスト",
  totalPages: 100,
  currentPage: 0,
  examDate: "2026-06-15",
  studyDays: [1, 2, 3, 4, 5]
};

assert.strictEqual(planner.countStudyDays(date("2026-06-08"), date("2026-06-15"), weekdayPlan.studyDays), 5);

var result = planner.calculatePlan(weekdayPlan, date("2026-06-08"));
assert.strictEqual(result.dailyPages, 20);
assert.strictEqual(result.targetPage, 20);
assert.strictEqual(result.remainingStudyDays, 5);
assert.strictEqual(result.isStudyDay, true);

var adjustedPlan = Object.assign({}, weekdayPlan, { currentPage: 30 });
var adjusted = planner.calculatePlan(adjustedPlan, date("2026-06-09"));
assert.strictEqual(adjusted.remainingPages, 70);
assert.strictEqual(adjusted.remainingStudyDays, 4);
assert.strictEqual(adjusted.dailyPages, 18);

var restDay = planner.calculatePlan(weekdayPlan, date("2026-06-07"));
assert.strictEqual(restDay.isStudyDay, false);
assert.strictEqual(restDay.nextStudyDate.getDay(), 1);

var complete = planner.calculatePlan(Object.assign({}, weekdayPlan, { currentPage: 100 }), date("2026-06-08"));
assert.strictEqual(complete.isComplete, true);
assert.strictEqual(complete.dailyPages, 0);
assert.strictEqual(complete.progressPercent, 100);

var completedToday = planner.calculatePlan(Object.assign({}, weekdayPlan, {
  currentPage: 20,
  lastCompletedDate: "2026-06-08"
}), date("2026-06-08"));
assert.strictEqual(completedToday.completedToday, true);
assert.strictEqual(completedToday.isStudyDay, false);
assert.strictEqual(completedToday.remainingStudyDays, 4);
assert.strictEqual(completedToday.nextStudyDate.getDay(), 2);

var invalid = planner.validatePlan({
  materialName: "",
  totalPages: 100,
  currentPage: 110,
  examDate: "2026-06-01",
  studyDays: []
}, date("2026-06-08"));
assert.ok(invalid.length >= 4);

console.log("planner tests: all passed");
