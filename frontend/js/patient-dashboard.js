"use strict";

(() => {
  const currentUser = getCurrentUser();
  if (!currentUser || currentUser.role !== "patient") {
    redirectToLoginWithReturn();
    return;
  }

  const APPOINTMENT_KEY = "swasthya-appointments";
  const ORDER_KEY = "swasthya-orders";
  function readList(key) {
    try {
      return readRecords(key);
    } catch (error) {
      console.warn("Unable to read", key, error);
      return [];
    }
  }
  function ownsAppointment(item) {
    return item.owner === currentUser.id;
  }
  function ownsOrder(item) {
    return item.owner === currentUser.id;
  }
  function make(tag, text, className) {
    const element = document.createElement(tag);
    if (text !== undefined) element.textContent = String(text);
    if (className) element.className = className;
    return element;
  }
  function isCancelled(item) {
    return String(item.status || "").toLowerCase() === "cancelled";
  }
  function isUpcoming(item) {
    if (
      ["Completed", "Cancelled"].includes(item.status) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(item.date || "")
    )
      return false;
    const timeParts = /^(\d{1,2}):([0-5]\d)\s*(AM|PM)$/i.exec(item.time || "");
    if (!timeParts) return false;
    let hours = Number(timeParts[1]);
    if (hours < 1 || hours > 12) return false;
    hours = (hours % 12) + (timeParts[3].toUpperCase() === "PM" ? 12 : 0);
    const [year, month, day] = item.date.split("-").map(Number);
    const date = new Date(year, month - 1, day, hours, Number(timeParts[2]));
    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day
    )
      return false;
    return date >= new Date();
  }
  function addEmpty(container, message) {
    container.appendChild(make("p", message, "empty"));
  }
  function renderAppointments() {
    const appointments = readList(APPOINTMENT_KEY).filter(ownsAppointment);
    const orders = readList(ORDER_KEY).filter(ownsOrder);
    document.getElementById("totalAppointments").textContent =
      appointments.length;
    document.getElementById("upcomingAppointments").textContent =
      appointments.filter(isUpcoming).length;
    document.getElementById("cancelledAppointments").textContent =
      appointments.filter(isCancelled).length;
    document.getElementById("totalOrders").textContent = orders.length;
    const filter = document.getElementById("appointmentFilter").value;
    const filtered = appointments.filter(
      (item) =>
        filter === "all" ||
        (filter === "cancelled" && isCancelled(item)) ||
        (filter === "upcoming" && isUpcoming(item)) ||
        (filter === "history" && !isCancelled(item) && !isUpcoming(item)),
    );
    const container = document.getElementById("appointmentsList");
    container.replaceChildren();
    if (!filtered.length) addEmpty(container, "No appointments found.");
    [...filtered].reverse().forEach((item) => {
      const row = make("article", undefined, "entry");
      if (item.doctorId) { const portrait = make("div"); portrait.innerHTML = doctorPortrait(item.doctorId, item.doctor, true); row.appendChild(portrait); }
      const details = make("div");
      details.append(
        make("h3", item.doctor || "Doctor appointment"),
        make(
          "p",
          `${item.specialization || "Consultation"} · ${item.type || ""}`,
        ),
        make("p", `Date: ${item.date || "—"} · Time: ${item.time || "—"}`),
        make("p", `Patient: ${item.patient || "—"} · ID: ${item.id || "—"}`),
      );
      const actions = make("div");
      actions.appendChild(
        make(
          "span",
          displayRecordStatus(item.status),
          `status${isCancelled(item) ? " cancelled" : ""}`,
        ),
      );
      if (isUpcoming(item) && item.id) {
        const button = make("button", "Cancel Appointment", "cancel");
        button.type = "button";
        button.addEventListener("click", () => cancelAppointment(item.id));
        actions.appendChild(button);
      }
      row.append(details, actions);
      container.appendChild(row);
    });
  }
  async function cancelAppointment(id) {
    if (!window.confirm("Cancel this appointment?")) return;
    try {
      await withDataLock(async () => {
        const appointments = readRecords(APPOINTMENT_KEY);
        const target = appointments.find((item) => item.id === id);
        if (
          !target ||
          !ownsAppointment(target) ||
          getCurrentUser()?.id !== currentUser.id ||
          !isUpcoming(target)
        ) {
          alert("This appointment can no longer be cancelled.");
          renderAll();
          return;
        }
        target.status = "Cancelled";
        target.cancelledAt = new Date().toISOString();
        localStorage.setItem(APPOINTMENT_KEY, JSON.stringify(appointments));
        renderAll();
      });
    } catch (error) {
      alert("Unable to cancel the appointment. Please try again.");
    }
  }
  function renderOrders() {
    const container = document.getElementById("ordersList");
    container.replaceChildren();
    const orders = readList(ORDER_KEY).filter(ownsOrder);
    if (!orders.length) {
      addEmpty(container, "No medicine orders yet.");
      return;
    }
    [...orders].reverse().forEach((item) => {
      const row = make("article", undefined, "entry");
      const details = make("div");
      const itemCount = Array.isArray(item.items)
        ? item.items.reduce(
            (total, product) => total + Number(product?.quantity || 0),
            0,
          )
        : 0;
      details.append(
        make("h3", `Order ${item.id || "—"}`),
        make("p", `Placed: ${item.date || "—"}`),
        make("p", `Items: ${itemCount} · Total: ₹${item.total ?? "—"}`),
      );
      details.append(
        make("p", `Payment: ${displayPaymentStatus(item.paymentStatus)}`),
      );
      const track = make("a", "Track order");
      track.href = "tracking.html?id=" + encodeURIComponent(item.id);
      details.append(track);
      if (["Pending", "Confirmed"].includes(item.status)) {
        const cancel = make("button", "Cancel order", "cancel");
        cancel.type = "button";
        cancel.onclick = async () => {
          if (!confirm("Cancel this order? This does not issue a refund."))
            return;
          try {
            await withDataLock(async () => {
              const records = readRecords(ORDER_KEY),
                order = records.find((o) => o.id === item.id);
              if (
                !order ||
                order.owner !== getCurrentUser()?.id ||
                !["Pending", "Confirmed"].includes(order.status)
              )
                return;
              order.status = "Cancelled";
              localStorage.setItem(ORDER_KEY, JSON.stringify(records));
              renderAll();
            });
          } catch {
            alert(
              "Unable to cancel order. Existing records have been preserved.",
            );
          }
        };
        details.append(cancel);
      }
      const status = displayRecordStatus(item.status);
      row.append(details, make("span", status, "status"));
      container.appendChild(row);
    });
  }
  function renderAll() {
    renderAppointments();
    renderOrders();
  }
  document.addEventListener("DOMContentLoaded", () => {
    const profile = make("section", undefined, "panel");
    profile.append(
      make("h2", "My Profile"),
      make("p", currentUser.name),
      make("p", currentUser.email),
    );
    const prescriptions = make("a", "Manage prescriptions");
    prescriptions.href = "prescription.html";
    profile.append(prescriptions);
    document.querySelector("main").append(profile);
    document
      .getElementById("appointmentFilter")
      .addEventListener("change", renderAppointments);
    window.addEventListener("storage", renderAll);
    renderAll();
  });
})();
