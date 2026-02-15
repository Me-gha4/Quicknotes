const editorView = document.getElementById("editor-view");
const savedView = document.getElementById("saved-view");
const viewScreen = document.getElementById("view-screen");

const titleInput = document.getElementById("note-title");
const noteInput = document.getElementById("note");
const counter = document.getElementById("counter");
const status = document.getElementById("status");

const miniNotes = document.getElementById("mini-notes");
const savedNotesList = document.getElementById("saved-notes-list");

const viewTitle = document.getElementById("view-title");
const viewContent = document.getElementById("view-content");

let currentNoteId = null;
let saveTimeout = null;

function showEditor() {
  editorView.classList.remove("hidden");
  savedView.classList.add("hidden");
  viewScreen.classList.add("hidden");
}

function showSaved() {
  editorView.classList.add("hidden");
  savedView.classList.remove("hidden");
  viewScreen.classList.add("hidden");
  loadSavedNotes();
}

function showView() {
  editorView.classList.add("hidden");
  savedView.classList.add("hidden");
  viewScreen.classList.remove("hidden");
}

function saveNote() {
  const title = titleInput.value.trim() || "Untitled";
  const content = noteInput.value.trim();
  if (!content) return;

  chrome.storage.local.get(["notes"], (data) => {
    const notes = data.notes || {};

    if (!currentNoteId)
      currentNoteId = Date.now().toString();

    notes[currentNoteId] = {
      title,
      content,
      pinned: notes[currentNoteId]?.pinned || false,
      updated: Date.now()
    };

    chrome.storage.local.set({ notes }, () => {
      status.textContent = "Auto-saved";
      loadMiniNotes();
    });
  });
}

noteInput.addEventListener("input", () => {
  counter.textContent = noteInput.value.length + " characters";
  status.textContent = "Saving...";
  clearTimeout(saveTimeout);
  saveTimeout = setTimeout(saveNote, 600);
});

titleInput.addEventListener("input", () => {
  clearTimeout(saveTimeout);
  saveTimeout = setTimeout(saveNote, 600);
});

noteInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    const start = noteInput.selectionStart;
    const textBefore = noteInput.value.substring(0, start);
    const lines = textBefore.split("\n");
    const lastLine = lines[lines.length - 1];
    const match = lastLine.match(/^(\d+)\.\s/);

    if (match) {
      e.preventDefault();
      const next = parseInt(match[1]) + 1;
      noteInput.setRangeText(`\n${next}. `, start, start, "end");
    }
  }
});

function loadMiniNotes() {
  miniNotes.innerHTML = "";

  chrome.storage.local.get(["notes"], (data) => {
    const notes = data.notes || {};

    Object.entries(notes)
      .sort((a, b) => b[1].updated - a[1].updated)
      .slice(0, 6) 
      .forEach(([id, note]) => {

        const div = document.createElement("div");
        div.className = "note-item";
        div.textContent = note.pinned ? "📌 " + note.title : note.title;

        div.onclick = () => {
          currentNoteId = id;
          viewTitle.textContent = note.title;
          viewContent.textContent = note.content;
          showView();
        };

        miniNotes.appendChild(div);
      });
  });
}

function loadSavedNotes(filter = "") {
  savedNotesList.innerHTML = "";

  chrome.storage.local.get(["notes"], (data) => {
    const notes = data.notes || {};

    Object.entries(notes)
      .sort((a, b) => {
        if (b[1].pinned !== a[1].pinned)
          return b[1].pinned - a[1].pinned;
        return b[1].updated - a[1].updated;
      })
      .forEach(([id, note]) => {

        if (
          !note.title.toLowerCase().includes(filter) &&
          !note.content.toLowerCase().includes(filter)
        ) return;

        const div = document.createElement("div");
        div.className = "note-item";

        const titleSpan = document.createElement("span");
        titleSpan.textContent = note.pinned ? "📌 " + note.title : note.title;

        const actions = document.createElement("div");
        actions.style.display = "flex";
        actions.style.gap = "8px";

        const pinBtn = document.createElement("span");
        pinBtn.textContent = note.pinned ? "📌" : "📍";
        pinBtn.style.cursor = "pointer";
        pinBtn.onclick = (e) => {
          e.stopPropagation();
          note.pinned = !note.pinned;
          chrome.storage.local.set({ notes }, () => loadSavedNotes(filter));
        };

        const deleteBtn = document.createElement("span");
        deleteBtn.textContent = "🗑️";
        deleteBtn.style.cursor = "pointer";
        deleteBtn.onclick = (e) => {
          e.stopPropagation();
          delete notes[id];
          chrome.storage.local.set({ notes }, () => {
            loadSavedNotes(filter);
            loadMiniNotes();
          });
        };

        actions.appendChild(pinBtn);
        actions.appendChild(deleteBtn);

        div.appendChild(titleSpan);
        div.appendChild(actions);

        div.onclick = () => {
          currentNoteId = id;
          viewTitle.textContent = note.title;
          viewContent.textContent = note.content;
          showView();
        };

        savedNotesList.appendChild(div);
      });
  });
}

document.getElementById("view-saved").onclick = showSaved;
document.getElementById("back-from-saved").onclick = showEditor;
document.getElementById("back-from-view").onclick = showSaved;

document.getElementById("edit-note").onclick = () => {
  chrome.storage.local.get(["notes"], (data) => {
    const note = data.notes[currentNoteId];
    if (!note) return;

    titleInput.value = note.title;
    noteInput.value = note.content;
    counter.textContent = note.content.length + " characters";

    showEditor();
  });
};

document.getElementById("new-note").onclick = () => {
  currentNoteId = null;
  titleInput.value = "";
  noteInput.value = "";
  counter.textContent = "0 characters";
};

document.getElementById("search").addEventListener("input", (e) => {
  loadSavedNotes(e.target.value.toLowerCase());
});

loadMiniNotes();

