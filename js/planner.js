(function (root, factory) {
  var planner = factory();
  if (typeof module === "object" && module.exports) module.exports = planner;
  root.StudyPlanner = planner;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  function parseDate(value) {
    var parts = value.split("-").map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function startOfDay(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  function addDays(date, amount) {
    var result = new Date(date);
    result.setDate(result.getDate() + amount);
    return result;
  }

  function dateKey(date) {
    var year = date.getFullYear();
    var month = String(date.getMonth() + 1).padStart(2, "0");
    var day = String(date.getDate()).padStart(2, "0");
    return year + "-" + month + "-" + day;
  }

  function daysBetween(from, to) {
    return Math.max(0, Math.ceil((startOfDay(to) - startOfDay(from)) / 86400000));
  }

  function countStudyDays(from, examDate, studyDays) {
    var current = startOfDay(from);
    var end = startOfDay(examDate);
    var count = 0;
    while (current < end) {
      if (studyDays.indexOf(current.getDay()) >= 0) count += 1;
      current = addDays(current, 1);
    }
    return count;
  }

  function nextStudyDate(from, examDate, studyDays) {
    var current = startOfDay(from);
    var end = startOfDay(examDate);
    while (current < end) {
      if (studyDays.indexOf(current.getDay()) >= 0) return current;
      current = addDays(current, 1);
    }
    return null;
  }

  function validatePlan(plan, today) {
    var errors = [];
    var examDate = parseDate(plan.examDate);
    if (!plan.materialName || !plan.materialName.trim()) errors.push("教材名を入力してください。");
    if (!Number.isInteger(plan.totalPages) || plan.totalPages < 1) errors.push("教材の最終ページは1以上で入力してください。");
    if (!Number.isInteger(plan.currentPage) || plan.currentPage < 0) errors.push("現在ページは0以上で入力してください。");
    if (plan.currentPage > plan.totalPages) errors.push("現在ページは教材の最終ページ以下にしてください。");
    if (!plan.examDate || isNaN(examDate.getTime()) || examDate <= startOfDay(today)) errors.push("試験日は明日以降を選んでください。");
    if (!Array.isArray(plan.studyDays) || plan.studyDays.length === 0) errors.push("勉強する曜日を1つ以上選んでください。");
    if (errors.length === 0 && plan.currentPage < plan.totalPages && countStudyDays(today, examDate, plan.studyDays) === 0) {
      errors.push("試験日までに学習日がありません。曜日または試験日を変更してください。");
    }
    return errors;
  }

  function calculatePlan(plan, today) {
    var current = startOfDay(today);
    var examDate = parseDate(plan.examDate);
    var completedToday = plan.lastCompletedDate === dateKey(current);
    var planningStart = completedToday ? addDays(current, 1) : current;
    var remainingPages = Math.max(0, plan.totalPages - plan.currentPage);
    var remainingStudyDays = countStudyDays(planningStart, examDate, plan.studyDays);
    var dailyPages = remainingPages === 0 ? 0 : Math.ceil(remainingPages / remainingStudyDays);
    var isStudyDay = !completedToday && plan.studyDays.indexOf(current.getDay()) >= 0 && current < examDate;
    var targetPage = Math.min(plan.totalPages, plan.currentPage + dailyPages);
    var progressPercent = Math.min(100, Math.round((plan.currentPage / plan.totalPages) * 100));

    return {
      remainingPages: remainingPages,
      remainingStudyDays: remainingStudyDays,
      dailyPages: dailyPages,
      isStudyDay: isStudyDay,
      targetPage: targetPage,
      startPage: Math.min(plan.totalPages, plan.currentPage + 1),
      progressPercent: progressPercent,
      daysToExam: daysBetween(current, examDate),
      nextStudyDate: nextStudyDate((isStudyDay || completedToday) ? addDays(current, 1) : current, examDate, plan.studyDays),
      completedToday: completedToday,
      isComplete: remainingPages === 0
    };
  }

  return {
    parseDate: parseDate,
    dateKey: dateKey,
    countStudyDays: countStudyDays,
    nextStudyDate: nextStudyDate,
    validatePlan: validatePlan,
    calculatePlan: calculatePlan
  };
});
