(() => {
  if (getCurrentUser()?.role !== "patient") {
    redirectToLoginWithReturn();
    return;
  }
  const initialOwner = getCurrentUser().id;
  const key = "swasthya-prescriptions";
  const form = document.getElementById("prescriptionForm"),
    message = document.getElementById("prescriptionStatus");
  const owner = () =>
    typeof getCurrentUser === "function"
      ? getCurrentUser()?.role === "patient"
        ? getCurrentUser().id
        : "guest"
      : "guest";
  const read = () => {
    return readRecords(key);
  };
  const cartSignature = () =>
    JSON.stringify(
      getCart()
        .filter((x) => x.prescriptionRequired)
        .map((x) => [String(x.id), Number(x.quantity)])
        .sort((a, b) => a[0].localeCompare(b[0])),
    );
  function render() {
    try {
      const records = read().filter((x) => x.owner === owner());
      const history = document.getElementById("rxHistory");
      history.replaceChildren();
      document.getElementById("rxStats").textContent = [
        "Pending",
        "Approved",
        "Rejected",
      ]
        .map((s) => `${s}: ${records.filter((x) => x.status === s).length}`)
        .join("  •  ");
      if (!records.length)
        history.textContent = "No prescriptions uploaded yet.";
      for (const r of records.reverse()) {
        const card = document.createElement("article");
        card.className = "rx-card";
        const title = document.createElement("h3");
        title.textContent = r.id + " — " + r.name;
        const status = document.createElement("p");
        status.textContent =
          (["Pending", "Approved", "Rejected"].includes(r.status)
            ? r.status
            : "Pending") +
          " · " +
          new Date(r.createdAt).toLocaleString();
        const preview = document.createElement("a");
        preview.textContent = "View file";
        preview.href = safeDocumentURL(r.data);
        preview.download = r.name;
        const del = document.createElement("button");
        del.type = "button";
        del.textContent = "Delete";
        del.onclick = async () => {
          try {
            await withDataLock(async () => {
              if (owner() !== initialOwner) return;
              localStorage.setItem(
                key,
                JSON.stringify(
                  read().filter(
                    (x) => !(x.id === r.id && x.owner === initialOwner),
                  ),
                ),
              );
              render();
            });
          } catch (e) {
            message.textContent =
              "Unable to complete request. Please try again.";
          }
        };
        card.append(title, status, preview, del);
        history.append(card);
      }
    } catch (e) {
      message.textContent = "Unable to complete request. Please try again.";
    }
  }
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (getCurrentUser()?.role !== "patient") {
      redirectToLoginWithReturn();
      return;
    }
    if (form.querySelector("button").disabled) return;
    const file = document.getElementById("prescriptionFile").files[0];
    if (
      !file ||
      !["image/jpeg", "image/png", "application/pdf"].includes(file.type) ||
      file.size > 1048576
    ) {
      message.textContent = "Choose a JPG, PNG or PDF under 1 MB.";
      return;
    }
    const button = form.querySelector("button");
    button.disabled = true;
    try {
      await validateDocument(file);
      const data = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      await withDataLock(async () => {
        if (owner() !== initialOwner) throw Error("Account changed");
        const records = read();
        records.push({
          id: "RX-" + crypto.randomUUID(),
          owner: owner(),
          name: file.name,
          data,
          status: "Pending",
          signature: cartSignature(),
          createdAt: new Date().toISOString(),
        });
        localStorage.setItem(key, JSON.stringify(records));
      });
      form.reset();
      message.textContent = "Prescription uploaded. Pending approval.";
      render();
    } catch (e) {
      message.textContent =
        "Unable to upload: choose a valid, uncorrupted JPG, PNG or PDF under 1 MB.";
    } finally {
      button.disabled = false;
    }
  });
  window.addEventListener("storage", render);
  window.addEventListener("focus", render);
  render();
})();
