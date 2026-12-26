const leadForm = document.getElementById("lead-form");
const recordsList = document.getElementById("records-list");
const calendarPanel = document.getElementById("calendar-panel");
const calendarDays = document.getElementById("calendar-days");
const calendarMonthLabel = document.getElementById("calendar-month");
const calendarToggle = document.getElementById("calendar-toggle");
const selectedDateLabel = document.getElementById("selected-date-label");
const recordDateLabel = document.getElementById("record-date-label");
const statusButtons = Array.from(document.querySelectorAll(".lead-nav-button[data-status]"));
const vehicleButtons = Array.from(document.querySelectorAll(".vehicle-button"));
const pageSize = 5;
const leads = [];
const now = new Date();
let selectedDate = toDateValue(now);
let visibleMonth = new Date(now.getFullYear(), now.getMonth(), 1);
let selectedStatus = "New Leads";
let selectedVehicle = "Bike";
let currentPage = 0;

function toDateValue(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0")
  ].join("-");
}

function formatDate(dateValue, options) {
  if (!dateValue) return "Not set";
  const parts = dateValue.split("-").map(Number);
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return new Intl.DateTimeFormat(undefined, options || {
    month: "short",
    day: "numeric",
    year: "numeric"
  }).format(date);
}

function updateDateLabels() {
  selectedDateLabel.textContent = formatDate(selectedDate, { month: "short", day: "numeric" });
  recordDateLabel.textContent = formatDate(selectedDate, { weekday: "short", month: "long", day: "numeric", year: "numeric" });
}

function updateCounts() {
  const counts = {
    "New Leads": 0,
    "Loss": 0,
    "Reschedule": 0,
    "Successful": 0
  };
  leads.forEach(function (lead) {
    counts[lead.status] += 1;
  });
  document.getElementById("new-count").textContent = counts["New Leads"];
  document.getElementById("loss-count").textContent = counts.Loss;
  document.getElementById("reschedule-count").textContent = counts.Reschedule;
  document.getElementById("successful-count").textContent = counts.Successful;
}

function addDetail(parent, label, value) {
  const detail = document.createElement("div");
  detail.className = "record-detail";
  const labelElement = document.createElement("span");
  labelElement.textContent = label;
  const valueElement = document.createElement("strong");
  valueElement.textContent = value || "—";
  detail.append(labelElement, valueElement);
  parent.appendChild(detail);
}

function renderRecords() {
  const filtered = leads.filter(function (lead) {
    return lead.date === selectedDate &&
      lead.status === selectedStatus &&
      lead.vehicle === selectedVehicle;
  });
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  currentPage = Math.min(currentPage, totalPages - 1);
  recordsList.replaceChildren();

  if (filtered.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-records";
    empty.textContent = "No " + selectedVehicle.toLowerCase() + " " +
      selectedStatus.toLowerCase() + " for this date yet. Add a lead above to get started.";
    recordsList.appendChild(empty);
  } else {
    filtered.slice(currentPage * pageSize, (currentPage + 1) * pageSize).forEach(function (lead) {
      const card = document.createElement("article");
      card.className = "lead-record";

      const customer = document.createElement("div");
      customer.className = "record-customer";
      const name = document.createElement("strong");
      name.textContent = lead.customerName;
      const subtitle = document.createElement("small");
      subtitle.textContent = lead.vehicle + " · " + lead.registrationNumber;
      customer.append(name, subtitle);

      card.appendChild(customer);
      addDetail(card, "Address", lead.address);
      addDetail(card, "Engine no.", lead.engineNumber);
      addDetail(card, "Chassis no.", lead.chassisNumber);
      addDetail(card, "Follow-up", formatDate(lead.date, { month: "short", day: "numeric" }) + " · " + lead.time);
      addDetail(card, "Cover document", lead.documentName || "No document");
      addDetail(card, "Document date", formatDate(lead.documentDate));

      const status = document.createElement("span");
      status.className = "record-status";
      status.dataset.status = lead.status;
      status.textContent = lead.status;
      card.appendChild(status);
      recordsList.appendChild(card);
    });
  }

  document.getElementById("page-label").textContent = "Page " + (currentPage + 1) + " of " + totalPages;
  document.getElementById("previous-page").disabled = currentPage === 0;
  document.getElementById("next-page").disabled = currentPage >= totalPages - 1;
  document.getElementById("active-filter-label").textContent =
    "· " + selectedVehicle + " · " + selectedStatus;
  updateCounts();
}

function renderCalendar() {
  const year = visibleMonth.getFullYear();
  const month = visibleMonth.getMonth();
  calendarMonthLabel.textContent = new Intl.DateTimeFormat(undefined, {
    month: "long",
    year: "numeric"
  }).format(visibleMonth);
  calendarDays.replaceChildren();

  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  for (let blank = 0; blank < firstWeekday; blank += 1) {
    const emptyCell = document.createElement("span");
    emptyCell.setAttribute("aria-hidden", "true");
    calendarDays.appendChild(emptyCell);
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = new Date(year, month, day);
    const dateValue = toDateValue(date);
    const dayButton = document.createElement("button");
    dayButton.type = "button";
    dayButton.textContent = String(day);
    dayButton.setAttribute("aria-label", formatDate(dateValue, {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric"
    }));
    if (dateValue === selectedDate) {
      dayButton.classList.add("selected");
      dayButton.setAttribute("aria-pressed", "true");
    }
    if (dateValue === toDateValue(now)) dayButton.classList.add("today");
    dayButton.addEventListener("click", function () {
      selectedDate = dateValue;
      currentPage = 0;
      updateDateLabels();
      renderCalendar();
      renderRecords();
    });
    calendarDays.appendChild(dayButton);
  }
}

document.getElementById("year").textContent = now.getFullYear();
document.getElementById("workspace-date").textContent = new Intl.DateTimeFormat(undefined, {
  weekday: "long",
  month: "long",
  day: "numeric",
  year: "numeric"
}).format(now);
document.getElementById("lead-date").value = selectedDate;
document.getElementById("document-date").value = selectedDate;
updateDateLabels();
renderCalendar();
renderRecords();

statusButtons.forEach(function (button) {
  button.addEventListener("click", function () {
    selectedStatus = button.dataset.status;
    currentPage = 0;
    statusButtons.forEach(function (item) {
      item.classList.toggle("active", item === button);
    });
    document.getElementById("lead-status").value = selectedStatus;
    renderRecords();
  });
});

vehicleButtons.forEach(function (button) {
  button.addEventListener("click", function () {
    selectedVehicle = button.dataset.vehicle;
    vehicleButtons.forEach(function (item) {
      const isSelected = item === button;
      item.classList.toggle("active", isSelected);
      item.setAttribute("aria-pressed", String(isSelected));
    });
    currentPage = 0;
    renderRecords();
  });
});

calendarToggle.addEventListener("click", function () {
  const willOpen = calendarPanel.hidden;
  calendarPanel.hidden = !willOpen;
  calendarToggle.setAttribute("aria-expanded", String(willOpen));
  if (willOpen) renderCalendar();
});

document.getElementById("previous-month").addEventListener("click", function () {
  visibleMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() - 1, 1);
  renderCalendar();
});

document.getElementById("next-month").addEventListener("click", function () {
  visibleMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 1);
  renderCalendar();
});

document.getElementById("lead-date").addEventListener("change", function (event) {
  if (!event.target.value) return;
  selectedDate = event.target.value;
  const parts = selectedDate.split("-").map(Number);
  visibleMonth = new Date(parts[0], parts[1] - 1, 1);
  updateDateLabels();
  renderCalendar();
  renderRecords();
});

document.getElementById("cover-document").addEventListener("change", function (event) {
  const file = event.target.files[0];
  document.getElementById("file-name").textContent = file ? file.name : "Choose a document";
  if (file) document.getElementById("document-date").value = toDateValue(new Date());
});

document.getElementById("previous-page").addEventListener("click", function () {
  if (currentPage > 0) {
    currentPage -= 1;
    renderRecords();
  }
});

document.getElementById("next-page").addEventListener("click", function () {
  const filteredCount = leads.filter(function (lead) {
    return lead.date === selectedDate &&
      lead.status === selectedStatus &&
      lead.vehicle === selectedVehicle;
  }).length;
  if ((currentPage + 1) * pageSize < filteredCount) {
    currentPage += 1;
    renderRecords();
  }
});

leadForm.addEventListener("submit", function (event) {
  event.preventDefault();
  const formData = new FormData(leadForm);
  const leadDate = String(formData.get("date"));
  const chosenStatus = String(formData.get("status"));
  const file = document.getElementById("cover-document").files[0];

  leads.unshift({
    customerName: String(formData.get("customerName")).trim(),
    registrationNumber: String(formData.get("registrationNumber")).trim(),
    address: String(formData.get("address")).trim(),
    engineNumber: String(formData.get("engineNumber")).trim(),
    chassisNumber: String(formData.get("chassisNumber")).trim(),
    date: leadDate,
    time: String(formData.get("time")),
    status: chosenStatus,
    vehicle: selectedVehicle,
    documentName: file ? file.name : "",
    documentDate: String(formData.get("documentDate"))
  });

  selectedDate = leadDate;
  selectedStatus = chosenStatus;
  const dateParts = selectedDate.split("-").map(Number);
  visibleMonth = new Date(dateParts[0], dateParts[1] - 1, 1);
  currentPage = 0;
  statusButtons.forEach(function (button) {
    button.classList.toggle("active", button.dataset.status === selectedStatus);
  });
  updateDateLabels();
  renderCalendar();
  renderRecords();
  leadForm.reset();
  document.getElementById("lead-date").value = selectedDate;
  document.getElementById("document-date").value = selectedDate;
  document.getElementById("file-name").textContent = "Choose a document";
  const message = document.getElementById("form-message");
  message.classList.remove("error");
  message.textContent = "Lead added for " + formatDate(leadDate) + ".";
});
