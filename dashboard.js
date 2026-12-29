const recordsList = document.getElementById("records-list");
const calendarPanel = document.getElementById("calendar-panel");
const calendarDays = document.getElementById("calendar-days");
const calendarMonthLabel = document.getElementById("calendar-month");
const calendarToggle = document.getElementById("calendar-toggle");
const selectedDateLabel = document.getElementById("selected-date-label");
const recordDateLabel = document.getElementById("record-date-label");
const conversionCelebration = document.getElementById("conversion-celebration");
const celebrationMessage = document.getElementById("celebration-message");
const celebrationClose = document.getElementById("celebration-close");
const celebrationSoundToggle = document.getElementById("celebration-sound-toggle");
const celebrationSoundStatus = document.getElementById("celebration-sound-status");
const statusButtons = Array.from(document.querySelectorAll(".lead-nav-button[data-status]"));
const vehicleButtons = Array.from(document.querySelectorAll(".vehicle-button"));
const leads = [];
const now = new Date();
let selectedDate = toDateValue(now);
let visibleMonth = new Date(now.getFullYear(), now.getMonth(), 1);
let selectedStatus = "New Leads";
let selectedVehicle = "Bike";
let nextLeadId = 1;
let lastMonthlySuccessCount = 0;
let celebrationSoundEnabled = true;
let celebrationAudioContext = null;

function showConversionCelebration(lead) {
  celebrationMessage.textContent = lead.customerName + " has been converted successfully.";
  celebrationSoundStatus.textContent = "";
  conversionCelebration.hidden = false;
  playCrackerSound();
  celebrationClose.focus();
}

function playCrackerSound() {
  if (!celebrationSoundEnabled) return;
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) {
    celebrationSoundStatus.textContent = "Sound is unavailable in this browser.";
    return;
  }

  if (!celebrationAudioContext) {
    try {
      celebrationAudioContext = new AudioContextConstructor();
    } catch (error) {
      celebrationSoundStatus.textContent = "The celebration sound could not be started.";
      return;
    }
  }

  const playSound = function () {
    const context = celebrationAudioContext;
    const startTime = context.currentTime;
    const noiseLength = Math.floor(context.sampleRate * 0.72);
    const noiseBuffer = context.createBuffer(1, noiseLength, context.sampleRate);
    const noiseSamples = noiseBuffer.getChannelData(0);
    for (let index = 0; index < noiseSamples.length; index += 1) {
      const fade = 1 - index / noiseSamples.length;
      noiseSamples[index] = (Math.random() * 2 - 1) * Math.pow(fade, 1.4);
    }

    const noise = context.createBufferSource();
    noise.buffer = noiseBuffer;
    const filter = context.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 750;
    const noiseVolume = context.createGain();
    noiseVolume.gain.setValueAtTime(0.0001, startTime);
    noiseVolume.gain.exponentialRampToValueAtTime(0.12, startTime + 0.02);
    noiseVolume.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.72);
    noise.connect(filter);
    filter.connect(noiseVolume);
    noiseVolume.connect(context.destination);
    noise.start(startTime);
    noise.stop(startTime + 0.73);

    for (let burst = 0; burst < 3; burst += 1) {
      const popTime = startTime + burst * 0.12;
      const pop = context.createOscillator();
      const popVolume = context.createGain();
      pop.type = "triangle";
      pop.frequency.setValueAtTime(560 - burst * 90, popTime);
      pop.frequency.exponentialRampToValueAtTime(110, popTime + 0.17);
      popVolume.gain.setValueAtTime(0.0001, popTime);
      popVolume.gain.exponentialRampToValueAtTime(0.075, popTime + 0.008);
      popVolume.gain.exponentialRampToValueAtTime(0.0001, popTime + 0.18);
      pop.connect(popVolume);
      popVolume.connect(context.destination);
      pop.start(popTime);
      pop.stop(popTime + 0.19);
    }
  };

  if (celebrationAudioContext.state === "suspended") {
    celebrationAudioContext.resume().then(playSound).catch(function () {
      celebrationSoundStatus.textContent = "The browser blocked the celebration sound.";
    });
  } else {
    playSound();
  }
}

function closeConversionCelebration() {
  conversionCelebration.hidden = true;
  document.querySelector('.lead-nav-button[data-status="Successful"]').focus();
}

celebrationClose.addEventListener("click", closeConversionCelebration);
celebrationSoundToggle.addEventListener("click", function () {
  celebrationSoundEnabled = !celebrationSoundEnabled;
  celebrationSoundToggle.setAttribute("aria-pressed", String(celebrationSoundEnabled));
  celebrationSoundToggle.textContent = celebrationSoundEnabled ? "Sound on" : "Sound off";
  celebrationSoundStatus.textContent = celebrationSoundEnabled ? "Sound enabled." : "Sound muted.";
  if (celebrationSoundEnabled) playCrackerSound();
});
document.addEventListener("keydown", function (event) {
  if (conversionCelebration.hidden) return;
  if (event.key === "Escape") {
    closeConversionCelebration();
  } else if (event.key === "Tab") {
    event.preventDefault();
    const focusableControls = [celebrationSoundToggle, celebrationClose];
    const activeIndex = focusableControls.indexOf(document.activeElement);
    const nextIndex = event.shiftKey ?
      (activeIndex <= 0 ? 1 : activeIndex - 1) :
      (activeIndex < 0 || activeIndex === focusableControls.length - 1 ? 0 : activeIndex + 1);
    focusableControls[nextIndex].focus();
  }
});

function playAnimation(element, animationClass) {
  if (!element) return;
  element.classList.remove(animationClass);
  requestAnimationFrame(function () {
    element.classList.add(animationClass);
    window.setTimeout(function () {
      element.classList.remove(animationClass);
    }, 850);
  });
}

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
  recordDateLabel.textContent = formatDate(selectedDate, {
    weekday: "short",
    month: "long",
    day: "numeric",
    year: "numeric"
  });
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

  const currentMonth = toDateValue(new Date(now.getFullYear(), now.getMonth(), 1)).slice(0, 7);
  const monthlySuccesses = leads.filter(function (lead) {
    return lead.status === "Successful" &&
      lead.convertedAt &&
      lead.convertedAt.slice(0, 7) === currentMonth;
  }).length;
  const targetProgress = document.getElementById("monthly-target-progress");
  document.getElementById("monthly-target-count").textContent = monthlySuccesses + " / 80";
  targetProgress.setAttribute("aria-valuenow", String(Math.min(monthlySuccesses, 80)));
  targetProgress.querySelector(".target-progress-fill").style.width =
    Math.min(monthlySuccesses / 80 * 100, 100) + "%";
  if (monthlySuccesses > lastMonthlySuccessCount) {
    playAnimation(targetProgress, "target-progress-bump");
    playAnimation(document.querySelector('.lead-nav-button[data-status="Successful"]'), "success-count-bump");
  }
  lastMonthlySuccessCount = monthlySuccesses;
}

function addDetail(parent, label, value, lead, key, type) {
  const field = document.createElement(key === "referenceLink" ? "div" : "label");
  field.className = "record-field";
  const fieldLabel = document.createElement("span");
  fieldLabel.textContent = label;
  const input = document.createElement(type === "textarea" ? "textarea" : "input");
  input.className = "record-input";
  input.dataset.leadId = lead.id;
  input.dataset.field = key;
  input.value = value || "";
  if (type === "textarea") {
    input.rows = 2;
  } else {
    input.type = type || "text";
  }
  if (key === "vehicle") input.readOnly = true;
  if (key === "referenceLink") input.placeholder = "https://example.com";
  input.setAttribute("aria-label", label + " for " + lead.customerName);
  field.append(fieldLabel, input);
  if (key === "referenceLink") {
    const openLink = document.createElement("a");
    openLink.className = "record-link-open";
    openLink.target = "_blank";
    openLink.rel = "noopener noreferrer";
    openLink.textContent = "Open referral link ↗";
    openLink.setAttribute("aria-label", "Open referral link for " + lead.customerName + " in a new tab");
    setReferralLink(openLink, value);
    field.appendChild(openLink);
  }
  parent.appendChild(field);
}

function setReferralLink(link, value) {
  let safeUrl = "";
  try {
    const parsedUrl = new URL(value);
    if (parsedUrl.protocol === "http:" || parsedUrl.protocol === "https:") {
      safeUrl = parsedUrl.href;
    }
  } catch {
    safeUrl = "";
  }

  if (!safeUrl) {
    link.removeAttribute("href");
    link.setAttribute("aria-disabled", "true");
    return;
  }

  link.href = safeUrl;
  link.removeAttribute("aria-disabled");
}

function renderRecords() {
  const filtered = leads.filter(function (lead) {
    const recordDate = selectedStatus === "Reschedule" ?
      lead.followUpDate : lead.date;
    return recordDate === selectedDate &&
      lead.status === selectedStatus &&
      lead.vehicle === selectedVehicle;
  });
  recordsList.replaceChildren();
  document.getElementById("record-count").textContent = filtered.length;

  if (filtered.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-records";
    empty.textContent = "No " + selectedVehicle.toLowerCase() + " " +
      selectedStatus.toLowerCase() + " for this date. Use Assign New Leads to add a batch.";
    recordsList.appendChild(empty);
  } else {
    filtered.forEach(function (lead, index) {
      const card = document.createElement("article");
      card.className = "lead-accordion";
      if (lead.status === "Loss") card.classList.add("is-loss");
      if (lead.status === "Successful") card.classList.add("is-successful");
      if (lead.statusAnimation) {
        card.classList.add(lead.statusAnimation);
        lead.statusAnimation = "";
      }

      const header = document.createElement("div");
      header.className = "lead-row-header";

      if (lead.status !== "Loss" && lead.status !== "Successful") {
        const lostButton = document.createElement("button");
        lostButton.type = "button";
        lostButton.className = "mark-lost-button";
        lostButton.dataset.action = "lost";
        lostButton.dataset.leadId = lead.id;
        lostButton.textContent = "Lost";
        lostButton.setAttribute("aria-label", "Mark " + lead.customerName + " as lost");
        header.appendChild(lostButton);
      } else {
        const statusMarker = document.createElement("span");
        statusMarker.className = "lead-left-marker" +
          (lead.status === "Successful" ? " successful-marker" : "");
        statusMarker.textContent = lead.status === "Loss" ? "×" : "✓";
        statusMarker.setAttribute("aria-hidden", "true");
        header.appendChild(statusMarker);
      }

      const summary = document.createElement("button");
      summary.type = "button";
      summary.className = "lead-summary";
      summary.dataset.action = "expand";
      summary.dataset.leadId = lead.id;
      summary.setAttribute("aria-expanded", "false");
      summary.setAttribute("aria-label", "Show customer details for " + lead.customerName);
      const number = document.createElement("span");
      number.className = "lead-number";
      number.textContent = String(index + 1).padStart(2, "0");

      const customer = document.createElement("span");
      customer.className = "record-customer";
      const name = document.createElement("strong");
      name.textContent = lead.customerName || "New customer";
      const subtitle = document.createElement("small");
      subtitle.textContent = lead.vehicle + " · " + (lead.registrationNumber || "Registration pending");
      customer.append(name, subtitle);

      const status = document.createElement("span");
      status.className = "record-status";
      status.dataset.status = lead.status;
      status.textContent = lead.status;

      const arrow = document.createElement("span");
      arrow.className = "accordion-arrow";
      arrow.setAttribute("aria-hidden", "true");
      arrow.textContent = "⌄";
      summary.append(number, customer, status, arrow);
      header.appendChild(summary);

      if (lead.status !== "Loss" && lead.status !== "Successful") {
        const followUpButton = document.createElement("button");
        followUpButton.type = "button";
        followUpButton.className = "follow-up-button";
        followUpButton.dataset.action = "follow-up";
        followUpButton.dataset.leadId = lead.id;
        const scheduledDate = lead.followUpDate || "";
        followUpButton.setAttribute(
          "aria-label",
          (lead.status === "Reschedule" ? "Change follow-up for " : "Set follow-up for ") +
            lead.customerName + (scheduledDate ?
              " on " + formatDate(scheduledDate) + " at " + (lead.time || "a time to be set") :
              "")
        );
        const followUpTitle = document.createElement("span");
        followUpTitle.textContent = lead.status === "Reschedule" ? "Change follow-up" : "Follow up";
        const followUpDate = document.createElement("small");
        followUpDate.textContent = scheduledDate ?
          formatDate(scheduledDate, { month: "short", day: "numeric" }) +
            (lead.time ? " · " + lead.time : " · Set time") :
          "Choose date & time";
        followUpButton.append(followUpTitle, followUpDate);
        header.appendChild(followUpButton);
      }

      card.appendChild(header);

      if (lead.scheduleEditorOpen) {
        const editor = document.createElement("div");
        editor.className = "follow-up-editor";
        editor.setAttribute("role", "group");
        editor.setAttribute("aria-label", "Schedule follow-up for " + lead.customerName);

        const dateField = document.createElement("label");
        dateField.className = "follow-up-editor-field";
        const dateLabel = document.createElement("span");
        dateLabel.textContent = "Follow-up date";
        const dateInput = document.createElement("input");
        dateInput.type = "date";
        dateInput.required = true;
        dateInput.min = toDateValue(now);
        dateInput.value = lead.scheduleDraft.date;
        dateInput.dataset.leadId = lead.id;
        dateInput.dataset.scheduleField = "date";
        dateInput.setAttribute("aria-label", "Follow-up date for " + lead.customerName);
        dateField.append(dateLabel, dateInput);

        const timeField = document.createElement("label");
        timeField.className = "follow-up-editor-field";
        const timeLabel = document.createElement("span");
        timeLabel.textContent = "Follow-up time";
        const timeInput = document.createElement("input");
        timeInput.type = "time";
        timeInput.required = true;
        timeInput.value = lead.scheduleDraft.time;
        timeInput.dataset.leadId = lead.id;
        timeInput.dataset.scheduleField = "time";
        timeInput.setAttribute("aria-label", "Follow-up time for " + lead.customerName);
        timeField.append(timeLabel, timeInput);

        const editorActions = document.createElement("div");
        editorActions.className = "follow-up-editor-actions";
        const cancelButton = document.createElement("button");
        cancelButton.type = "button";
        cancelButton.className = "follow-up-cancel-button";
        cancelButton.dataset.action = "cancel-follow-up";
        cancelButton.dataset.leadId = lead.id;
        cancelButton.textContent = "Cancel";
        const scheduleButton = document.createElement("button");
        scheduleButton.type = "button";
        scheduleButton.className = "follow-up-save-button";
        scheduleButton.dataset.action = "save-follow-up";
        scheduleButton.dataset.leadId = lead.id;
        scheduleButton.textContent = "Schedule follow-up";
        editorActions.append(cancelButton, scheduleButton);
        editor.append(dateField, timeField, editorActions);
        card.appendChild(editor);
      }

      const details = document.createElement("div");
      details.className = "record-detail-panel";
      details.hidden = true;
      const detailGrid = document.createElement("div");
      detailGrid.className = "record-detail-grid";
      addDetail(detailGrid, "Customer name", lead.customerName, lead, "customerName");
      addDetail(detailGrid, "Vehicle", lead.vehicle, lead, "vehicle");
      addDetail(detailGrid, "Registration number", lead.registrationNumber, lead, "registrationNumber");
      addDetail(detailGrid, "Registration date", lead.registrationDate, lead, "registrationDate", "date");
      addDetail(detailGrid, "Contact number", lead.contactNumber, lead, "contactNumber", "tel");
      addDetail(detailGrid, "Address", lead.address, lead, "address", "textarea");
      addDetail(detailGrid, "Engine number", lead.engineNumber, lead, "engineNumber");
      addDetail(detailGrid, "Chassis number", lead.chassisNumber, lead, "chassisNumber");
      addDetail(detailGrid, "Referral link", lead.referenceLink, lead, "referenceLink", "url");
      addDetail(detailGrid, "Follow-up date", lead.followUpDate, lead, "followUpDate", "date");
      addDetail(detailGrid, "Follow-up time", lead.time, lead, "time", "time");
      details.appendChild(detailGrid);

      const documentRow = document.createElement("div");
      documentRow.className = "lead-document-row";
      const uploadLabel = document.createElement("label");
      uploadLabel.className = "record-upload";
      const uploadText = document.createElement("span");
      uploadText.textContent = lead.documentName || "Upload cover document";
      const fileInput = document.createElement("input");
      fileInput.type = "file";
      fileInput.accept = ".pdf,.png,.jpg,.jpeg";
      fileInput.className = "record-file-input";
      fileInput.dataset.leadId = lead.id;
      fileInput.setAttribute("aria-label", "Upload cover document for " + lead.customerName);
      uploadLabel.append(uploadText, fileInput);
      documentRow.appendChild(uploadLabel);

      const documentDate = document.createElement("label");
      documentDate.className = "record-document-date";
      const documentDateLabel = document.createElement("span");
      documentDateLabel.textContent = "Document upload date";
      const documentDateInput = document.createElement("input");
      documentDateInput.type = "date";
      documentDateInput.value = lead.documentDate || "";
      documentDateInput.dataset.leadId = lead.id;
      documentDateInput.dataset.field = "documentDate";
      documentDateInput.setAttribute("aria-label", "Document upload date for " + lead.customerName);
      documentDate.append(documentDateLabel, documentDateInput);
      documentRow.appendChild(documentDate);
      details.appendChild(documentRow);

      const actions = document.createElement("div");
      actions.className = "lead-detail-actions";
      const message = document.createElement("span");
      message.className = "lead-action-message";
      message.setAttribute("role", "status");
      const convertButton = document.createElement("button");
      convertButton.type = "button";
      convertButton.className = "convert-button";
      convertButton.dataset.action = "convert";
      convertButton.dataset.leadId = lead.id;
      convertButton.disabled = lead.status === "Successful" || lead.status === "Loss";
      convertButton.textContent = lead.status === "Successful" ? "Converted" : "Convert";
      actions.append(message, convertButton);
      details.appendChild(actions);

      card.appendChild(details);
      recordsList.appendChild(card);
    });
  }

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
      playAnimation(calendarPanel, "date-change-animation");
      selectedDate = dateValue;
      updateDateLabels();
      renderCalendar();
      renderRecords();
    });
    calendarDays.appendChild(dayButton);
  }
}

function makeLead(index, vehicle, date) {
  const suffix = String(index).padStart(2, "0");
  return {
    id: nextLeadId++,
    customerName: "Demo Customer " + suffix,
    registrationNumber: "DEMO-" + (vehicle === "Bike" ? "BK" : "CR") + "-" + suffix,
    registrationDate: toDateValue(new Date(now.getFullYear(), now.getMonth(), Math.max(1, now.getDate() - (index % 28)))),
    contactNumber: "0000000000",
    address: "Sample address " + suffix + ", Demo City",
    engineNumber: "DEMO-ENG-" + suffix,
    chassisNumber: "DEMO-CHS-" + suffix,
    referenceLink: "https://pro.turtlemintinsurance.com/v2/two-wheeler-insurance/create",
    date: date,
    followUpDate: "",
    time: String(9 + Math.floor((index - 1) / 2)).padStart(2, "0") +
      ":" + (index % 2 ? "00" : "30"),
    status: "New Leads",
    vehicle: vehicle,
    documentName: "",
    documentDate: "",
    hasDocument: false,
    convertedAt: ""
  };
}

document.getElementById("year").textContent = now.getFullYear();
document.getElementById("workspace-date").textContent = new Intl.DateTimeFormat(undefined, {
  weekday: "long",
  month: "long",
  day: "numeric",
  year: "numeric"
}).format(now);

for (let index = 1; index <= 20; index += 1) {
  leads.push(makeLead(index, "Bike", selectedDate));
}

updateDateLabels();
renderCalendar();
renderRecords();

document.getElementById("assign-leads-button").addEventListener("click", function () {
  playAnimation(this, "assign-click-animation");
  for (let index = 1; index <= 20; index += 1) {
    leads.push(makeLead(leads.length + 1, selectedVehicle, selectedDate));
  }
  selectedStatus = "New Leads";
  statusButtons.forEach(function (button) {
    button.classList.toggle("active", button.dataset.status === selectedStatus);
  });
  renderRecords();
  document.getElementById("assign-message").textContent =
    "20 new demo leads assigned. Fill in their details and upload a document before converting.";
  document.getElementById("records-card").scrollIntoView({ behavior: "smooth", block: "start" });
});

statusButtons.forEach(function (button) {
  button.addEventListener("click", function () {
    playAnimation(button, "status-click-animation");
    selectedStatus = button.dataset.status;
    statusButtons.forEach(function (item) {
      item.classList.toggle("active", item === button);
    });
    renderRecords();
  });
});

vehicleButtons.forEach(function (button) {
  button.addEventListener("click", function () {
    playAnimation(button, "vehicle-click-animation");
    selectedVehicle = button.dataset.vehicle;
    vehicleButtons.forEach(function (item) {
      const isSelected = item === button;
      item.classList.toggle("active", isSelected);
      item.setAttribute("aria-pressed", String(isSelected));
    });
    renderRecords();
  });
});

calendarToggle.addEventListener("click", function () {
  playAnimation(calendarToggle, "calendar-click-animation");
  const willOpen = calendarPanel.hidden;
  calendarPanel.hidden = !willOpen;
  calendarToggle.setAttribute("aria-expanded", String(willOpen));
  if (willOpen) renderCalendar();
});

document.getElementById("previous-month").addEventListener("click", function () {
  playAnimation(this, "month-click-animation");
  visibleMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() - 1, 1);
  renderCalendar();
});

document.getElementById("next-month").addEventListener("click", function () {
  playAnimation(this, "month-click-animation");
  visibleMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 1);
  renderCalendar();
});

recordsList.addEventListener("input", function (event) {
  const target = event.target;
  const leadId = Number(target.dataset.leadId);
  const lead = leads.find(function (item) {
    return item.id === leadId;
  });
  if (!lead) return;
  if (target.dataset.scheduleField && lead.scheduleDraft) {
    lead.scheduleDraft[target.dataset.scheduleField] = target.value;
    return;
  }
  if (!target.dataset.field) return;
  lead[target.dataset.field] = target.value;

  if (target.dataset.field === "referenceLink") {
    const openLink = target.closest(".record-field").querySelector(".record-link-open");
    setReferralLink(openLink, target.value);
  }

  if (target.dataset.field === "customerName" || target.dataset.field === "registrationNumber") {
    const card = target.closest(".lead-accordion");
    const name = card.querySelector(".record-customer strong");
    const subtitle = card.querySelector(".record-customer small");
    name.textContent = lead.customerName || "New customer";
    subtitle.textContent = lead.vehicle + " · " + (lead.registrationNumber || "Registration pending");
  }
  if (target.dataset.field === "followUpDate" || target.dataset.field === "time") {
    const followUpButton = target.closest(".lead-accordion").querySelector(".follow-up-button");
    if (followUpButton && lead.status === "Reschedule") {
      followUpButton.querySelector("small").textContent =
        formatDate(lead.followUpDate, { month: "short", day: "numeric" }) +
        (lead.time ? " · " + lead.time : " · Set time");
    }
  }
});

recordsList.addEventListener("change", function (event) {
  const target = event.target;
  if (!target.matches(".record-file-input")) return;
  const lead = leads.find(function (item) {
    return item.id === Number(target.dataset.leadId);
  });
  if (!lead) return;
  const file = target.files[0];
  if (!file) return;

  lead.documentName = file.name;
  lead.hasDocument = true;
  lead.documentDate = toDateValue(now);
  const card = target.closest(".lead-accordion");
  target.closest(".record-upload").querySelector("span").textContent = file.name;
  card.querySelector('[data-field="documentDate"]').value = lead.documentDate;
});

recordsList.addEventListener("click", function (event) {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const lead = leads.find(function (item) {
    return item.id === Number(button.dataset.leadId);
  });
  if (!lead) return;

  if (button.dataset.action === "expand") {
    playAnimation(button, "expand-click-animation");
    const card = button.closest(".lead-accordion");
    const panel = card.querySelector(".record-detail-panel");
    const willExpand = panel.hidden;
    panel.hidden = !willExpand;
    button.setAttribute("aria-expanded", String(willExpand));
    button.setAttribute("aria-label", (willExpand ? "Hide" : "Show") +
      " customer details for " + lead.customerName);
    return;
  }

  if (button.dataset.action === "lost") {
    lead.status = "Loss";
    lead.statusAnimation = "lead-loss-enter";
    selectedStatus = "Loss";
    statusButtons.forEach(function (item) {
      item.classList.toggle("active", item.dataset.status === selectedStatus);
    });
    document.getElementById("assign-message").textContent =
      lead.customerName + " moved to Loss. The lead details remain in the Loss list.";
    renderRecords();
    playAnimation(document.querySelector('.lead-nav-button[data-status="Loss"]'), "status-click-animation");
    return;
  }

  if (button.dataset.action === "follow-up") {
    const todayValue = toDateValue(now);
    lead.scheduleDraft = {
      date: lead.followUpDate && lead.followUpDate >= todayValue ?
        lead.followUpDate : (lead.date >= todayValue ? lead.date : todayValue),
      time: lead.time || ""
    };
    lead.scheduleEditorOpen = true;
    renderRecords();
    const dateInput = document.querySelector(
      '[data-schedule-field="date"][data-lead-id="' + lead.id + '"]'
    );
    if (dateInput) dateInput.focus();
    return;
  }

  if (button.dataset.action === "cancel-follow-up") {
    lead.scheduleEditorOpen = false;
    lead.scheduleDraft = null;
    renderRecords();
    return;
  }

  if (button.dataset.action === "save-follow-up") {
    const draft = lead.scheduleDraft || {};
    if (!draft.date || !draft.time || draft.date < toDateValue(now)) {
      playAnimation(button, "follow-up-error-animation");
      document.getElementById("assign-message").textContent =
        "Choose a valid date today or later and a follow-up time.";
      return;
    }

    lead.followUpDate = draft.date;
    lead.time = draft.time;
    lead.status = "Reschedule";
    lead.statusAnimation = "lead-reschedule-enter";
    lead.scheduleEditorOpen = false;
    lead.scheduleDraft = null;
    selectedStatus = "Reschedule";
    selectedDate = lead.followUpDate;
    const dateParts = selectedDate.split("-").map(Number);
    visibleMonth = new Date(dateParts[0], dateParts[1] - 1, 1);
    statusButtons.forEach(function (item) {
      item.classList.toggle("active", item.dataset.status === selectedStatus);
    });
    updateDateLabels();
    renderCalendar();
    renderRecords();
    document.getElementById("assign-message").textContent =
      lead.customerName + " scheduled for " +
      formatDate(lead.followUpDate, { month: "short", day: "numeric", year: "numeric" }) +
      " at " + lead.time + ". The lead is now in Reschedule.";
    playAnimation(document.querySelector('.lead-nav-button[data-status="Reschedule"]'), "status-click-animation");
    return;
  }

  if (button.dataset.action === "convert") {
    const card = button.closest(".lead-accordion");
    const message = card.querySelector(".lead-action-message");
    if (!lead.hasDocument) {
      playAnimation(button, "convert-error-animation");
      message.textContent = "Upload the cover document before converting.";
      return;
    }
    lead.status = "Successful";
    lead.convertedAt = toDateValue(now);
    lead.statusAnimation = "lead-success-enter";
    selectedStatus = "Successful";
    statusButtons.forEach(function (item) {
      item.classList.toggle("active", item.dataset.status === selectedStatus);
    });
    document.getElementById("assign-message").textContent =
      lead.customerName + " converted successfully. The details are in the Successful list.";
    renderRecords();
    showConversionCelebration(lead);
  }
});
