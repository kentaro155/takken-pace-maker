(function () {
  "use strict";

  var STORAGE_KEY = "takken-pace-maker-plan";
  var plan = loadPlan();
  var setupView = document.getElementById("setup-view");
  var dashboardView = document.getElementById("dashboard-view");
  var planForm = document.getElementById("plan-form");
  var formError = document.getElementById("form-error");
  var progressForm = document.getElementById("progress-form");
  var progressError = document.getElementById("progress-error");
  var editButton = document.getElementById("edit-plan-button");
  var dialog = document.getElementById("edit-dialog");

  function loadPlan() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY));
    } catch (error) {
      return null;
    }
  }

  function savePlan(nextPlan) {
    plan = nextPlan;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(plan));
  }

  function setText(id, value) {
    document.getElementById(id).textContent = value;
  }

  function formatDate(date) {
    if (!date) return "試験日までにありません";
    return new Intl.DateTimeFormat("ja-JP", { month: "long", day: "numeric", weekday: "short" }).format(date);
  }

  function showError(element, messages) {
    element.textContent = messages.join(" ");
    element.classList.toggle("hidden", messages.length === 0);
  }

  function getFormPlan() {
    var checkedDays = Array.prototype.slice.call(document.querySelectorAll('input[name="studyDay"]:checked'));
    return {
      materialName: document.getElementById("material-name").value.trim(),
      totalPages: Number(document.getElementById("total-pages").value),
      currentPage: Number(document.getElementById("current-page").value),
      examDate: document.getElementById("exam-date").value,
      studyDays: checkedDays.map(function (input) { return Number(input.value); }),
      createdAt: plan && plan.createdAt ? plan.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  }

  function populateForm() {
    if (!plan) return;
    document.getElementById("form-title").textContent = "学習計画を変更する";
    document.getElementById("material-name").value = plan.materialName;
    document.getElementById("total-pages").value = plan.totalPages;
    document.getElementById("current-page").value = plan.currentPage;
    document.getElementById("exam-date").value = plan.examDate;
    Array.prototype.forEach.call(document.querySelectorAll('input[name="studyDay"]'), function (input) {
      input.checked = plan.studyDays.indexOf(Number(input.value)) >= 0;
    });
  }

  function renderDashboard() {
    var today = new Date();
    var result = StudyPlanner.calculatePlan(plan, today);
    setupView.classList.add("hidden");
    dashboardView.classList.remove("hidden");
    editButton.classList.remove("hidden");

    setText("today-label", formatDate(today));
    setText("days-to-exam", result.daysToExam);
    setText("material-display", plan.materialName);
    setText("progress-percent", result.progressPercent + "%");
    setText("current-page-display", plan.currentPage);
    setText("remaining-pages", result.remainingPages);
    setText("remaining-days", result.remainingStudyDays);
    document.getElementById("progress-bar").style.width = result.progressPercent + "%";

    document.getElementById("study-day-content").classList.toggle("hidden", !result.isStudyDay || result.isComplete);
    document.getElementById("rest-day-content").classList.toggle("hidden", result.isStudyDay || result.isComplete);
    document.getElementById("complete-content").classList.toggle("hidden", !result.isComplete);

    if (result.isStudyDay && !result.isComplete) {
      setText("daily-pages", result.dailyPages);
      setText("start-page", result.startPage);
      setText("target-page", result.targetPage);
      document.getElementById("progress-page").value = result.targetPage;
      document.getElementById("progress-page").max = plan.totalPages;
    } else if (!result.isComplete) {
      setText("rest-day-heading", result.completedToday ? "今日の目標を達成しました" : "今日は休む日です");
      setText("next-study-date", formatDate(result.nextStudyDate));
    }
  }

  function renderSetup() {
    populateForm();
    setupView.classList.remove("hidden");
    dashboardView.classList.add("hidden");
    editButton.classList.add("hidden");
  }

  planForm.addEventListener("submit", function (event) {
    event.preventDefault();
    var nextPlan = getFormPlan();
    var errors = StudyPlanner.validatePlan(nextPlan, new Date());
    showError(formError, errors);
    if (errors.length > 0) return;
    savePlan(nextPlan);
    renderDashboard();
  });

  progressForm.addEventListener("submit", function (event) {
    event.preventDefault();
    var page = Number(document.getElementById("progress-page").value);
    var currentTarget = StudyPlanner.calculatePlan(plan, new Date()).targetPage;
    var errors = [];
    if (!Number.isInteger(page) || page < plan.currentPage) errors.push("現在ページ以上の到達ページを入力してください。");
    if (page > plan.totalPages) errors.push("教材の最終ページ以下で入力してください。");
    showError(progressError, errors);
    if (errors.length > 0) return;

    plan.currentPage = page;
    if (page >= currentTarget) plan.lastCompletedDate = StudyPlanner.dateKey(new Date());
    plan.updatedAt = new Date().toISOString();
    savePlan(plan);
    renderDashboard();
    var message = document.getElementById("save-message");
    message.textContent = "進捗を記録しました。次の目標を再計算しました。";
    message.classList.remove("hidden");
    window.setTimeout(function () { message.classList.add("hidden"); }, 3500);
  });

  editButton.addEventListener("click", function () { dialog.showModal(); });
  document.getElementById("close-dialog").addEventListener("click", function () { dialog.close(); });
  document.getElementById("cancel-edit").addEventListener("click", function () { dialog.close(); });
  document.getElementById("confirm-edit").addEventListener("click", function () {
    dialog.close();
    renderSetup();
  });
  document.getElementById("delete-plan").addEventListener("click", function () {
    if (!window.confirm("学習計画を削除します。この操作は取り消せません。")) return;
    localStorage.removeItem(STORAGE_KEY);
    plan = null;
    dialog.close();
    window.location.reload();
  });

  if (plan && StudyPlanner.validatePlan(plan, new Date()).length === 0) renderDashboard();
  else renderSetup();
})();
