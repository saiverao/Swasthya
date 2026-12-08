const doctors = [
  {
    id: 1,
    name: "Dr. Amit Das",
    specialization: "Cardiologist",
    fee: null,
    consultation: ["Online", "Offline"],
    clinic: "No operational clinic linked",
  },

  {
    id: 2,
    name: "Dr. Priya Verma",
    specialization: "Dermatologist",
    fee: null,
    consultation: ["Online", "Offline"],
    clinic: "No operational clinic linked",
  },

  {
    id: 3,
    name: "Dr. Gude Sneha",
    specialization: "General Physician",
    fee: null,
    consultation: ["Online", "Offline"],
    clinic: "No operational clinic linked",
  },

  {
    id: 4,
    name: "Dr. Sneha Singh",
    specialization: "Dentist",
    fee: null,
    consultation: ["Offline"],
    clinic: "No operational clinic linked",
  },

  {
    id: 5,
    name: "Dr. Arjun Mehta",
    specialization: "Pediatrician",
    fee: null,
    consultation: ["Online", "Offline"],
    clinic: "No operational clinic linked",
  },

  {
    id: 6,
    name: "Dr. Neha Gupta",
    specialization: "General Physician",
    fee: null,
    consultation: ["Online"],
    clinic: "No operational clinic linked",
  },
];

// 2. APPOINTMENT STORAGE

function getAppointments() {
  return readRecords("swasthya-appointments");
}

function saveAppointments(appointments) {
  localStorage.setItem("swasthya-appointments", JSON.stringify(appointments));
}

// 3. DISPLAY DOCTORS

function renderDoctors() {
  const grid = document.getElementById("doctorGrid");

  if (!grid) return;

  const search = document
    .getElementById("doctorSearch")
    .value.trim()
    .toLowerCase();

  const specialization = document.getElementById("specializationFilter").value;

  const consultation = document.getElementById("consultationFilter").value;

  const filteredDoctors = doctors.filter((doctor) => {
    const matchesSearch =
      doctor.name.toLowerCase().includes(search) ||
      doctor.specialization.toLowerCase().includes(search);

    const matchesSpecialization =
      specialization === "All" || doctor.specialization === specialization;

    const matchesConsultation =
      consultation === "All" || doctor.consultation.includes(consultation);

    return matchesSearch && matchesSpecialization && matchesConsultation;
  });

  document.getElementById("doctorCount").textContent =
    `${filteredDoctors.length} doctors found`;

  grid.innerHTML = "";

  if (filteredDoctors.length === 0) {
    grid.innerHTML = "<p>No doctors found.</p>";

    return;
  }

  filteredDoctors.forEach((doctor) => {
    const card = document.createElement("article");

    card.className = "doctor-card";

    card.innerHTML = `

            ${doctorPortrait(doctor.id, doctor.name)}

            <div class="doctor-information">

                <h2>${doctor.name}</h2>

                <p class="doctor-specialization">
                    ${doctor.specialization}
                </p>

                

                

                <div class="doctor-actions">

                    <button
                        data-action="bookDoctor" data-arg0="${doctor.id}" data-arg1="Online"
                        ${!doctor.consultation.includes("Online") ? "disabled" : ""}>
                        Online
                    </button>

                    <button
                        data-action="bookDoctor" data-arg0="${doctor.id}" data-arg1="Offline"
                        ${!doctor.consultation.includes("Offline") ? "disabled" : ""}>
                        Clinic Visit
                    </button>

                </div>

            </div>
        `;

    grid.appendChild(card);
  });
}

// 4. OPEN APPOINTMENT PAGE

function bookDoctor(id, type) {
  const doctor = doctors.find((item) => item.id === id);

  if (!doctor || !doctor.consultation.includes(type)) {
    alert("This consultation type is unavailable.");
    return;
  }

  window.location.href = `appointment.html?doctor=${id}&type=${type}`;
}

// 5. LOAD SELECTED DOCTOR

function loadSelectedDoctor() {
  const container = document.getElementById("selectedDoctor");

  if (!container) return;

  const params = new URLSearchParams(window.location.search);

  const doctorId = Number(params.get("doctor"));

  const doctor = doctors.find((item) => item.id === doctorId);

  if (!doctor) {
    container.innerHTML = `
            <p>Please select a doctor from the doctor directory.</p>
            <a href="doctor.html">Find Doctors</a>
        `;

    document.getElementById("appointmentForm").hidden = true;

    return;
  }

  const requestedType = params.get("type");

  const validType = doctor.consultation.includes(requestedType);

  container.innerHTML = `

        <div class="selected-doctor-card">

            ${doctorPortrait(doctor.id, doctor.name)}

            <div>

                <h2>${doctor.name}</h2>

                <p>${doctor.specialization}</p>

                

            </div>

        </div>

    `;

  if (validType) {
    document.getElementById("consultationType").value = requestedType;
  }

  const doctorInput = document.createElement("input");

  doctorInput.type = "hidden";
  doctorInput.id = "selectedDoctorId";
  doctorInput.value = doctor.id;

  document.getElementById("appointmentForm").appendChild(doctorInput);

  updateConsultationInformation();
}

// 6. CONSULTATION TYPE

function updateConsultationInformation() {
  const type = document.getElementById("consultationType").value;

  const clinic = document.getElementById("clinicInformation");

  const params = new URLSearchParams(window.location.search);

  const doctor = doctors.find(
    (item) => item.id === Number(params.get("doctor")),
  );

  if (!clinic) return;

  if (type === "Offline" && doctor) {
    clinic.hidden = false;

    clinic.textContent = "Fictional clinic location: " + doctor.clinic;
  } else if (type === "Online") {
    clinic.hidden = false;

    clinic.textContent =
      "Online consultations are currently unavailable.";
  } else {
    clinic.hidden = true;

    clinic.textContent = "";
  }

  if (doctor && !doctor.consultation.includes(type)) {
    clinic.hidden = false;

    clinic.textContent = "This doctor does not offer this consultation type.";
  }
}

// 7. AVAILABLE TIME SLOTS

function getAppointmentDateTime(date, time) {
  if (
    typeof date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    typeof time !== "string"
  ) {
    return null;
  }

  const timeParts = /^(\d{1,2}):([0-5]\d)\s*(AM|PM)$/i.exec(time);
  const dateParts = date.split("-").map(Number);
  if (!timeParts || dateParts.length !== 3) {
    return null;
  }

  const [year, month, day] = dateParts;
  let hours = Number(timeParts[1]);
  const minutes = Number(timeParts[2]);
  if (hours < 1 || hours > 12) {
    return null;
  }
  hours = (hours % 12) + (timeParts[3].toUpperCase() === "PM" ? 12 : 0);

  const dateTime = new Date(year, month - 1, day, hours, minutes);
  if (
    dateTime.getFullYear() !== year ||
    dateTime.getMonth() !== month - 1 ||
    dateTime.getDate() !== day
  ) {
    return null;
  }
  return dateTime;
}

const timeSlots = [
  "09:00 AM",
  "10:00 AM",
  "11:00 AM",
  "12:00 PM",
  "02:00 PM",
  "03:00 PM",
  "04:00 PM",
  "05:00 PM",
];

function updateTimeSlots() {
  const dateInput = document.getElementById("appointmentDate");

  const timeInput = document.getElementById("appointmentTime");

  if (!dateInput || !timeInput) return;

  const selectedDate = dateInput.value;

  timeInput.innerHTML = '<option value="">Select time</option>';

  if (!selectedDate) return;

  const selected = new Date(selectedDate + "T00:00:00");

  const minimum = new Date();

  minimum.setHours(0, 0, 0, 0);

  if (selected < minimum) {
    timeInput.innerHTML = '<option value="">Select a future date</option>';

    return;
  }

  let bookedAppointments;
  try {
    bookedAppointments = getAppointments();
  } catch {
    timeInput.innerHTML =
      '<option value="">Appointment history is unavailable</option>';
    return;
  }
  const now = new Date();
  const doctorId = Number(document.getElementById("selectedDoctorId")?.value);

  timeSlots.forEach((slot) => {
    const alreadyBooked = bookedAppointments.some((appointment) => {
      return (
        appointment.doctorId === doctorId &&
        appointment.date === selectedDate &&
        appointment.time === slot &&
        appointment.status !== "Cancelled"
      );
    });
    const slotDateTime = getAppointmentDateTime(selectedDate, slot);
    const hasPassed = !slotDateTime || slotDateTime <= now;

    const option = document.createElement("option");

    option.value = slot;

    option.textContent =
      alreadyBooked || hasPassed ? `${slot} - Unavailable` : slot;

    option.disabled = alreadyBooked || hasPassed;

    timeInput.appendChild(option);
  });
}

// 8. SUBMIT APPOINTMENT

async function submitAppointment(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector('button[type="submit"]');
  if (button.disabled || form.hidden || !form.reportValidity()) return;
  button.disabled = true;
  try {
    await withDataLock(async () => {
      const currentUser = getCurrentUser();
      if (!currentUser || currentUser.role !== "patient") {
        redirectToLoginWithReturn();
        return;
      }

      const doctorId = Number(
        document.getElementById("selectedDoctorId")?.value,
      );

      const doctor = doctors.find((item) => item.id === doctorId);

      if (!doctor) {
        alert("Please select a valid doctor.");

        return;
      }

      const name = document.getElementById("patientName").value.trim();

      const age = Number(document.getElementById("patientAge").value);

      const phone = document.getElementById("patientPhone").value.trim();

      const email = document.getElementById("patientEmail").value.trim();

      const type = document.getElementById("consultationType").value;

      const date = document.getElementById("appointmentDate").value;

      const time = document.getElementById("appointmentTime").value;

      const concern = document.getElementById("patientConcern").value.trim();

      if (!doctor.consultation.includes(type)) {
        alert("Selected consultation type is unavailable.");

        return;
      }

      if (
        !timeSlots.includes(time) ||
        name.length < 2 ||
        name.length > 100 ||
        !Number.isInteger(age) ||
        age < 1 ||
        age > 120 ||
        !/^[6-9][0-9]{9}$/.test(phone)
      ) {
        alert("Please select an available time slot.");

        return;
      }

      const appointmentDateTime = getAppointmentDateTime(date, time);
      if (!appointmentDateTime || appointmentDateTime <= new Date()) {
        alert("Please select a future date and time.");
        updateTimeSlots();
        return;
      }

      const appointments = getAppointments();

      const slotTaken = appointments.some((item) => {
        return (
          item.doctorId === doctor.id &&
          item.date === date &&
          item.time === time &&
          item.status !== "Cancelled"
        );
      });

      if (slotTaken) {
        alert("This slot is already booked. Please select another time.");

        updateTimeSlots();

        return;
      }

      const appointment = {
        id: "SWA-" + crypto.randomUUID(),

        owner: currentUser.id,

        doctorId: doctor.id,

        doctor: doctor.name,

        specialization: doctor.specialization,

        patient: name,

        age: age,

        phone: phone,

        email: email,

        type: type,

        date: date,

        time: time,

        concern: concern,

        fee: doctor.fee,

        status: "Pending",

        createdAt: new Date().toISOString(),
      };

      appointments.push(appointment);

      saveAppointments(appointments);

      document.getElementById("appointmentForm").reset();

      document.getElementById("appointmentForm").hidden = true;

      document.getElementById("selectedDoctor").hidden = true;

      document.getElementById("bookingResult").innerHTML = `

        <div class="booking-success">

            <h2>✓ Appointment Request Created!</h2>

            <p><strong>Appointment ID:</strong> ${appointment.id}</p>

            <p><strong>Patient:</strong> ${escapeHTML(appointment.patient)}</p>

            <p><strong>Doctor:</strong> ${appointment.doctor}</p>

            <p><strong>Consultation:</strong> ${appointment.type}</p>

            <p><strong>Date:</strong> ${appointment.date}</p>

            <p><strong>Time:</strong> ${appointment.time}</p>

            <p><strong>Fee:</strong> Unavailable — no consultation arranged</p>

            <p><strong>Status:</strong> ${appointment.status}</p>

            <p>
                Your request has been saved. This fictional profile does not provide clinical consultations.
            </p>

            <a href="doctor.html">Find Another Doctor</a>

            <a href="../../index.html">Return Home</a>

        </div>

    `;
    });
  } catch {
    alert("Unable to save appointment. Existing records have been preserved.");
  } finally {
    button.disabled = false;
  }
}

// 9. INITIALIZE PAGE

document.addEventListener("DOMContentLoaded", function () {
  const doctorGrid = document.getElementById("doctorGrid");

  if (doctorGrid) {
    const consultation = new URLSearchParams(window.location.search).get(
      "consultation",
    );
    const consultationFilter = document.getElementById("consultationFilter");

    if (consultation === "Online" || consultation === "Offline") {
      consultationFilter.value = consultation;
    }

    document
      .getElementById("doctorSearch")
      .addEventListener("input", renderDoctors);

    document
      .getElementById("specializationFilter")
      .addEventListener("change", renderDoctors);

    consultationFilter.addEventListener("change", renderDoctors);

    renderDoctors();
  }

  const appointmentForm = document.getElementById("appointmentForm");
  if (appointmentForm) {
    const currentUser = getCurrentUser();
    if (!currentUser || currentUser.role !== "patient") {
      redirectToLoginWithReturn();
      return;
    }

    loadSelectedDoctor();

    const dateInput = document.getElementById("appointmentDate");

    const today = new Date();

    const localDate = [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, "0"),
      String(today.getDate()).padStart(2, "0"),
    ].join("-");

    dateInput.min = localDate;

    dateInput.addEventListener("change", updateTimeSlots);

    document
      .getElementById("consultationType")
      .addEventListener("change", updateConsultationInformation);

    appointmentForm.addEventListener("submit", submitAppointment);
  }
});
