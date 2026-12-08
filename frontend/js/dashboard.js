const roleSelect = document.getElementById("roleSelect");

const dashboardUser = getCurrentUser();

const validRoles = ["doctor", "pharmacy", "admin"];
if (!dashboardUser || !validRoles.includes(dashboardUser.role)) {
  window.location.replace(getPageURL("login.html"));
}

let role = dashboardUser ? dashboardUser.role : "patient";
roleSelect.value = role;
roleSelect.disabled = true;

function getData(key) {
  try {
    const data = JSON.parse(localStorage.getItem(key) || "[]");

    return Array.isArray(data)
      ? data.filter((item) => item && typeof item === "object")
      : [];
  } catch (error) {
    console.error("Storage error:", key, error);

    return [];
  }
}

function getAppointments() {
  if (!["doctor", "admin"].includes(getCurrentUser()?.role)) return [];
  return getData("swasthya-appointments").filter(
    (a) => role !== "doctor" || a.doctorId === dashboardUser.doctorId,
  );
}

function getOrders() {
  if (!["pharmacy", "admin"].includes(getCurrentUser()?.role)) return [];
  const orders = getData("swasthya-orders");
  return orders;
}

function saveAppointments(appointments) {
  const all = readRecords("swasthya-appointments");
  localStorage.setItem(
    "swasthya-appointments",
    JSON.stringify(
      all.map((item) => appointments.find((a) => a.id === item.id) || item),
    ),
  );
}

function saveOrders(orders) {
  readRecords("swasthya-orders");

  localStorage.setItem("swasthya-orders", JSON.stringify(orders));
}

function safe(value) {
  return escapeHTML(value ?? "");
}

function getStatus(item) {
  return displayRecordStatus(item.status);
}

function statCard(title, value) {
  return `
        <div class="stat-card">

            <p>${safe(title)}</p>

            <h2>${safe(value)}</h2>

        </div>
    `;
}

function showDashboard() {
  let identity = document.getElementById('staffDoctorIdentity');
  if (role === 'doctor' && !identity) {
    identity = document.createElement('div'); identity.id = 'staffDoctorIdentity'; identity.className = 'staff-doctor-identity';
    identity.innerHTML = doctorPortrait(dashboardUser.doctorId, dashboardUser.name, true) + '<p>Fictional doctor profile · generated portrait</p>';
    document.querySelector('.main-content')?.prepend(identity);
  }
  const appointments = getAppointments();

  const orders = getOrders();

  const completedAppointments = appointments.filter(
    (a) => getStatus(a) === "Completed",
  ).length;

  const pendingAppointments = appointments.filter(
    (a) => getStatus(a) === "Pending",
  ).length;

  const deliveredOrders = orders.filter(
    (o) => getStatus(o) === "Delivered",
  ).length;

  const activeOrders = orders.filter((o) =>
    ["Pending", "Confirmed", "Packed", "Shipped"].includes(getStatus(o)),
  ).length;

  const title = role.charAt(0).toUpperCase() + role.slice(1);

  document.getElementById("dashboardTitle").textContent = title + " Dashboard";

  document.getElementById("roleBadge").textContent = title;

  let stats = "";

  if (role === "patient") {
    stats =
      statCard("My Appointments", appointments.length) +
      statCard("Medicine Orders", orders.length) +
      statCard("Completed Consultations", completedAppointments);

    document.getElementById("stats").innerHTML = stats;

    showAppointments();
  } else if (role === "doctor") {
    stats =
      statCard("Total Appointments", appointments.length) +
      statCard("Pending Appointments", pendingAppointments) +
      statCard("Completed Consultations", completedAppointments);

    document.getElementById("stats").innerHTML = stats;

    showAppointments();
  } else if (role === "pharmacy") {
    stats =
      statCard("Total Orders", orders.length) +
      statCard("Delivered Orders", deliveredOrders) +
      statCard("Active Orders", activeOrders);

    document.getElementById("stats").innerHTML = stats;

    showOrders();
  } else if (role === "admin") {
    stats =
      statCard("Total Appointments", appointments.length) +
      statCard("Total Orders", orders.length) +
      statCard("Completed Consultations", completedAppointments) +
      statCard("Delivered Orders", deliveredOrders);

    document.getElementById("stats").innerHTML = stats;

    document.getElementById("content").innerHTML = `

            <h2>System Management</h2>

            <p>Welcome to Swasthya Administration.</p>

            <br>

            <button class="action"
                data-action="showAppointments">
                Manage Appointments
            </button>

            <button class="action"
                data-action="showOrders">
                Manage Medicine Orders
            </button>

        `;
  }
}

function showAppointments() {
  const appointments = getAppointments();

  const content = document.getElementById("content");

  if (appointments.length === 0) {
    content.innerHTML = `

            <h2>Appointments</h2>

            <p class="empty">
                No appointments found.
            </p>

        `;

    return;
  }

  let rows = "";

  appointments.forEach((a, index) => {
    const status = getStatus(a);

    let actions = "—";

    // Patient can cancel appointments

    if (role === "patient" && ["Pending", "Confirmed"].includes(status)) {
      actions = `

                <button class="action cancel"
                    data-action="openCancelModal" data-arg0="${index}"
                    type="button">
                    Cancel
                </button>

            `;
    }

    // Doctor and Admin can manage appointments

    if (role === "doctor" || role === "admin") {
      if (status === "Pending") {
        actions = `

                    <button class="action"
                        data-action="updateAppointment" data-arg0="${index}" data-arg1="Confirmed">

                        Accept

                    </button>

                `;
      } else if (status === "Confirmed") {
        actions = `

                    <button class="action"
                        data-action="updateAppointment" data-arg0="${index}" data-arg1="Completed">

                        Complete

                    </button>

                `;
      }
    }

    rows += `

            <tr>

                <td>${safe(a.patient || a.patientName || "Patient")}</td>

                <td>${safe(a.doctor || a.doctorName || "Doctor")}</td>

                <td>${safe(a.specialization || "General")}</td>

                <td>${safe(a.date || "—")}</td>

                <td>${safe(a.time || "—")}</td>

                <td>${safe(a.type || "Online")}</td>

                <td>
                    <span class="status">
                        ${safe(status)}
                    </span>
                </td>

                <td>${actions}</td>

            </tr>

        `;
  });

  content.innerHTML = `

        <h2>
            Doctor Appointments (${appointments.length})
        </h2>

        <table>

            <thead>

                <tr>

                    <th>Patient</th>

                    <th>Doctor</th>

                    <th>Specialization</th>

                    <th>Date</th>

                    <th>Time</th>

                    <th>Type</th>

                    <th>Status</th>

                    <th>Action</th>

                </tr>

            </thead>

            <tbody>

                ${rows}

            </tbody>

        </table>

    `;
}

function updateAppointment(index, newStatus) {
  if (getCurrentUser()?.id !== dashboardUser?.id) return;
  const appointments = getAppointments();

  const appointment = appointments[index];

  if (!appointment) {
    alert("Appointment not found.");

    return;
  }

  const currentStatus = getStatus(appointment);

  const allowed =
    (role === "patient" &&
      newStatus === "Cancelled" &&
      ["Pending", "Confirmed"].includes(currentStatus)) ||
    (["doctor", "admin"].includes(role) &&
      currentStatus === "Pending" &&
      newStatus === "Confirmed") ||
    (["doctor", "admin"].includes(role) &&
      currentStatus === "Confirmed" &&
      newStatus === "Completed");

  if (!allowed) {
    alert("This action is not allowed.");

    return;
  }

  if (
    newStatus === "Cancelled" &&
    !confirm("Are you sure you want to cancel this appointment?")
  ) {
    return;
  }

  appointment.status = newStatus;

  saveAppointments(appointments);

  showDashboard();

  showAppointments();

  alert("Appointment updated successfully!");
}

function showOrders() {
  const orders = getOrders();

  const content = document.getElementById("content");

  if (orders.length === 0) {
    content.innerHTML = `

            <h2>Medicine Orders</h2>

            <p class="empty">
                No medicine orders found.
            </p>

        `;

    return;
  }

  let rows = "";

  orders.forEach((order, index) => {
    const status = getStatus(order);

    let actions = "—";

    // Pharmacy and Admin can update orders

    if (role === "pharmacy" || role === "admin") {
      const nextStatus = {
        Pending: "Confirmed",

        Confirmed: "Packed",

        Packed: "Shipped",

        Shipped: "Delivered",
      }[status];

      if (
        nextStatus &&
        !(order.paymentMethod === "UPI" && order.paymentStatus !== "Verified")
      ) {
        actions = `

                    <button class="action"
                        data-action="updateOrder" data-arg0="${index}" data-arg1="${nextStatus}">

                        ${nextStatus}

                    </button>

                `;
      }
    }

    if (
      ["pharmacy", "admin"].includes(role) &&
      order.paymentMethod === "UPI" &&
      order.paymentStatus === "Pending verification"
    ) {
      actions = `<button class="action" data-action="reviewPayment" data-arg0="${index}" data-arg1="Verified">Verify payment</button> <button class="action cancel" data-action="reviewPayment" data-arg0="${index}" data-arg1="Rejected">Reject payment</button>`;
    }
    rows += `

            <tr>

                <td>${safe(order.id || "ORD-" + (index + 1))}</td>

                <td>${safe(order.customer || order.customerName || "Customer")}</td>

                <td>${safe(order.phone || "—")}</td>

                <td>₹${safe(order.total || 0)}<br>${safe(order.paymentMethod || "—")}<br>${safe(displayPaymentStatus(order.paymentStatus))}<br>${safe(order.paymentReference || "")}</td>

                <td>${safe(order.date || "—")}</td>

                <td>
                    <span class="status">
                        ${safe(status)}
                    </span>
                </td>

                <td>${actions}</td>

            </tr>

        `;
  });

  content.innerHTML = `

        <h2>
            Medicine Orders (${orders.length})
        </h2>

        <table>

            <thead>

                <tr>

                    <th>Order ID</th>

                    <th>Customer</th>

                    <th>Phone</th>

                    <th>Amount</th>

                    <th>Date</th>

                    <th>Status</th>

                    <th>Action</th>

                </tr>

            </thead>

            <tbody>

                ${rows}

            </tbody>

        </table>

    `;
}

function updateOrder(index, newStatus) {
  if (
    getCurrentUser()?.id !== dashboardUser?.id ||
    (role !== "pharmacy" && role !== "admin")
  ) {
    alert("Access denied!");

    return;
  }

  const orders = getOrders();

  const order = orders[index];

  if (!order) {
    alert("Order not found.");

    return;
  }

  const currentStatus = getStatus(order);

  const nextStatus = {
    Pending: "Confirmed",

    Confirmed: "Packed",

    Packed: "Shipped",

    Shipped: "Delivered",
  }[currentStatus];

  if (newStatus !== nextStatus) {
    alert("Invalid order status!");

    return;
  }

  if (order.paymentMethod === "UPI" && order.paymentStatus !== "Verified") {
    alert("Payment verification required.");
    return;
  }
  order.status = newStatus;

  saveOrders(orders);

  showDashboard();

  showOrders();

  alert("Order updated successfully!");
}

function showProfile() {
  let profile = {};

  try {
    profile = JSON.parse(
      localStorage.getItem("profile_" + dashboardUser?.id) || "{}",
    );
  } catch (error) {
    profile = {};
  }

  document.getElementById("content").innerHTML = `

        <h2>My Profile</h2>

        <form id="profileForm" class="profile-form">

            <label for="profileName">Full Name</label>

            <input
                type="text"
                id="profileName"
                required
            >

            <label for="profileEmail">Email Address</label>

            <input
                type="email"
                id="profileEmail"
                required
            >

            <label for="profilePhone">Phone Number</label>

            <input
                type="tel"
                id="profilePhone"
                pattern="[0-9]{10}"
                required
            >

            <label for="profileCity">City</label>

            <input
                type="text"
                id="profileCity"
            >

            <button type="submit" class="action">
                Save Profile
            </button>

        </form>

    `;

  document.getElementById("profileName").value = profile.name || "";

  document.getElementById("profileEmail").value = profile.email || "";

  document.getElementById("profilePhone").value = profile.phone || "";

  document.getElementById("profileCity").value = profile.city || "";

  document
    .getElementById("profileForm")
    .addEventListener("submit", saveProfile);
}

function saveProfile(event) {
  event.preventDefault();

  const profile = {
    name: document.getElementById("profileName").value,

    email: document.getElementById("profileEmail").value,

    phone: document.getElementById("profilePhone").value,

    city: document.getElementById("profileCity").value,
  };

  localStorage.setItem("profile_" + dashboardUser?.id, JSON.stringify(profile));

  alert("Profile updated successfully!");
}

function logoutDashboard() {
  logoutUser();
}

// Refresh when another tab changes appointment/order data

window.addEventListener("storage", function (event) {
  if (
    event.key === "swasthya-appointments" ||
    event.key === "swasthya-orders" ||
    event.key === "swasthya-prescriptions" ||
    event.key === null
  ) {
    showDashboard();
  }
});

// Refresh when returning to dashboard tab

window.addEventListener("focus", function () {
  showDashboard();
});

// Refresh when page is restored

window.addEventListener("pageshow", function () {
  showDashboard();
});

showDashboard();

let appointmentToCancel = null;

function openCancelModal(index) {
  appointmentToCancel = index;

  document.getElementById("cancelModal").style.display = "flex";
}

function closeCancelModal() {
  appointmentToCancel = null;

  document.getElementById("cancelModal").style.display = "none";
}

function confirmCancelAppointment() {
  if (appointmentToCancel === null) return;

  const index = appointmentToCancel;

  closeCancelModal();

  updateAppointment(index, "Cancelled");
}

// Prescription review
function showPrescriptionReview() {
  if (!["pharmacy", "admin"].includes(role)) return;
  const content = document.getElementById("content");
  content.replaceChildren();
  const heading = document.createElement("h2");
  heading.textContent = "Prescription Review";
  content.append(heading);
  const notice = document.createElement("p");
  notice.textContent =
    "Document review does not constitute clinical verification.";
  content.append(notice);
  const records = getData("swasthya-prescriptions");
  if (!records.length) content.append("No prescriptions uploaded yet.");
  records.forEach((r) => {
    const card = document.createElement("section");
    card.className = "stat-card";
    const title = document.createElement("p");
    title.textContent =
      r.id +
      " — " +
      r.name +
      " — " +
      (["Pending", "Approved", "Rejected"].includes(r.status)
        ? r.status
        : "Pending");
    const link = document.createElement("a");
    link.textContent = "View file";
    link.href = safeDocumentURL(r.data);
    link.download = r.name;
    card.append(title, link);
    if (r.status === "Pending")
      for (const status of ["Approved", "Rejected"]) {
        const button = document.createElement("button");
        button.className = "action";
        button.textContent = status === "Approved" ? "Approve" : "Reject";
        button.onclick = async () => {
          try {
            await withDataLock(async () => {
              if (!["admin", "pharmacy"].includes(getCurrentUser()?.role))
                return;
              const latest = readRecords("swasthya-prescriptions");
              const item = latest.find((x) => x.id === r.id);
              if (!item || item.status !== "Pending") return;
              item.status = status;
              try {
                localStorage.setItem(
                  "swasthya-prescriptions",
                  JSON.stringify(latest),
                );
                showPrescriptionReview();
              } catch (e) {
                title.textContent = "Unable to save review.";
              }
            });
          } catch {
            title.textContent = "Unable to save review.";
          }
        };
        card.append(button);
      }
    content.append(card);
  });
}
if (["pharmacy", "admin"].includes(role)) {
  const button = document.createElement("button");
  button.className = "action";
  button.textContent = "Review Prescriptions";
  button.type = "button";
  button.onclick = showPrescriptionReview;
  document.getElementById("content").before(button);
}

function reviewPayment(index, status) {
  if (
    !["admin", "pharmacy"].includes(getCurrentUser()?.role) ||
    !["Verified", "Rejected"].includes(status)
  )
    return;
  const orders = getOrders(),
    order = orders[index];
  if (
    !order ||
    order.paymentMethod !== "UPI" ||
    order.paymentStatus !== "Pending verification"
  )
    return;
  if (
    !confirm(
      status === "Verified"
        ? "Confirm only after independently checking the recipient bank or UPI statement for the exact amount and reference."
        : "Reject this payment reference?",
    )
  )
    return;
  order.paymentStatus = status;
  order.paymentReviewedAt = new Date().toISOString();
  saveOrders(orders);
  showOrders();
}

// Serialize mutations with checkout/booking/uploads across all same-origin tabs.
for (const name of ["updateAppointment", "updateOrder", "reviewPayment"]) {
  const action = window[name];
  window[name] = async (...args) => {
    try {
      await withDataLock(async () => {
        if (getCurrentUser()?.id !== dashboardUser?.id) return;
        readRecords("swasthya-orders");
        readRecords("swasthya-appointments");
        action(...args);
      });
    } catch {
      alert(
        "Unable to save this change. Existing records have been preserved.",
      );
    }
  };
}
