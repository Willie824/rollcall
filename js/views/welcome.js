/*
 * views/welcome.js
 * The start screen. It is the first thing anyone sees, and the way in for
 * each kind of user: organizers, volunteers, and people who want to apply.
 * The sheet on the right is live: it shows the next real opportunity.
 */
"use strict";

(function (App) {
  const { esc, fullName, formatDate, formatTime, plural } = App.utils;
  const store = App.store;
  const ui = App.ui;

  const PREVIEW_LINES = 6;   // most lines shown on the preview sheet
  let choosingName = false;  // true while the volunteer name picker is showing

  /** The tilted sign-up sheet: the next opportunity, with first names only. */
  function previewSheet() {
    const opp = store.upcoming()[0];
    if (!opp) {
      return `
        <figure class="hero-sheet">
          <figcaption><strong>Your first opportunity</strong><span>Create one to start a sign-up sheet</span></figcaption>
          <ol class="signup-sheet">
            ${Array.from({ length: 4 }, () => '<li class="open-line"><span>Open spot</span></li>').join("")}
          </ol>
        </figure>`;
    }

    const lines = Math.min(opp.capacity, PREVIEW_LINES);
    const names = store.signupsFor(opp.id)
      .map((item) => store.volunteer(item.volunteerId))
      .filter(Boolean)
      .slice(0, lines)
      .map((person) => `${person.firstName} ${person.lastName[0]}.`); // a public screen shows no full names
    const open = opp.capacity - store.filled(opp.id);

    return `
      <figure class="hero-sheet">
        <figcaption>
          <strong>${esc(opp.title)}</strong>
          <span>${formatDate(opp.date, "short")}, ${formatTime(opp.start)} to ${formatTime(opp.end)}</span>
        </figcaption>
        <ol class="signup-sheet">
          ${names.map((name, index) => `<li><span class="signed-name" style="--order:${index}">${esc(name)}</span></li>`).join("")}
          ${Array.from({ length: lines - names.length }, () => '<li class="open-line"><span>Open spot</span></li>').join("")}
        </ol>
        <p class="hero-note">${open > 0 ? `<span class="flag">${plural(open, "open spot")}</span>` : "This sheet is full"}</p>
      </figure>`;
  }

  /** The three ways in, or the name picker after "I'm a volunteer". */
  function choices() {
    if (!choosingName) {
      return `
        <div class="choice-row">
          <button type="button" class="btn-pill btn-pill-solid" data-action="organizer">I'm an organizer</button>
          <button type="button" class="btn-pill" data-action="volunteer">I'm a volunteer</button>
          <a class="btn-pill" href="#apply">Apply to volunteer</a>
        </div>`;
    }

    const active = store.volunteers()
      .filter((person) => person.status === "active")
      .sort((a, b) => a.lastName.localeCompare(b.lastName));

    if (active.length === 0) {
      return `
        <p class="welcome-lede">No volunteers are on record yet. Apply to volunteer, or ask an organizer to add you.</p>
        <div class="choice-row">
          <a class="btn-pill btn-pill-solid" href="#apply">Apply to volunteer</a>
          <button type="button" class="btn-pill" data-action="back">Back</button>
        </div>`;
    }

    return `
      <form class="choose-name" novalidate>
        ${ui.select({
          label: "Your name", name: "volunteerId", placeholder: "Choose your name",
          options: active.map((person) => ({ value: person.id, label: fullName(person) }))
        })}
        <div class="choice-row">
          <button type="submit" class="btn-pill btn-pill-solid">Continue</button>
          <button type="button" class="btn-pill" data-action="back">Back</button>
        </div>
      </form>`;
  }

  function render(root) {
    root.innerHTML = `
      <div class="welcome">
        <p class="welcome-bar">
          <span class="brand-name">Rollcall</span>
          <span>${esc(store.settings().orgName)}</span>
        </p>
        <div class="welcome-body">
          <div>
            <h1>Every volunteer, every shift, every hour in one place.</h1>
            <p class="welcome-lede">Rollcall helps ${esc(store.settings().orgName)} recruit volunteers, fill sign-up sheets and keep a record of service.</p>
            <div id="welcome-choices">${choices()}</div>
          </div>
          ${previewSheet()}
        </div>
      </div>`;

    /* Redraws only the buttons, then puts the cursor on the first control. */
    const showChoices = () => {
      const area = root.querySelector("#welcome-choices");
      area.innerHTML = choices();
      area.querySelector("select, button, a").focus();
    };

    root.onclick = (event) => {
      const button = event.target.closest("[data-action]");
      if (!button) return;

      if (button.dataset.action === "organizer") {
        store.updateSettings({ role: "organizer", volunteerId: null });
        window.location.hash = "#dashboard";
      }
      if (button.dataset.action === "volunteer") {
        choosingName = true;
        showChoices();
      }
      if (button.dataset.action === "back") {
        choosingName = false;
        showChoices();
      }
    };

    root.onsubmit = (event) => {
      event.preventDefault();
      const volunteerId = ui.readForm(event.target).volunteerId;
      if (!volunteerId) {
        ui.showErrors(event.target, { volunteerId: "Choose your name to continue." });
        return;
      }
      choosingName = false;
      store.updateSettings({ role: "volunteer", volunteerId });
      window.location.hash = "#dashboard";
    };
  }

  App.views.welcome = { title: () => "Welcome", render };
})(window.App);
