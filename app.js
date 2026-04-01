import { initializeApp } from "https://www.gstatic.com/firebasejs/12.11.0/firebase-app.js";
import {
  getDatabase,
  ref,
  onValue,
  push,
  set,
  remove,
} from "https://www.gstatic.com/firebasejs/12.11.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyANvEJMf3K8Or81_nTh2uyRAbcUYNdqpuI",
  authDomain: "james-todo-backend.firebaseapp.com",
  projectId: "james-todo-backend",
  storageBucket: "james-todo-backend.firebasestorage.app",
  messagingSenderId: "669254205069",
  appId: "1:669254205069:web:c4e0f327a225ab00e96cc4",
  databaseURL: "https://james-todo-backend-default-rtdb.firebaseio.com/",
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const todosRef = ref(db, "todos");

const addForm = document.getElementById("addForm");
const todoInput = document.getElementById("todoInput");
const addSubmit = document.getElementById("addSubmit");
const addError = document.getElementById("addError");
const listError = document.getElementById("listError");
const todoList = document.getElementById("todoList");
const emptyState = document.getElementById("emptyState");

function showAddError(message) {
  addError.textContent = message;
  addError.classList.remove("hidden");
}

function clearAddError() {
  addError.textContent = "";
  addError.classList.add("hidden");
}

function showListError(message) {
  listError.textContent = message;
  listError.classList.remove("hidden");
}

function clearListError() {
  listError.textContent = "";
  listError.classList.add("hidden");
}

/** @type {{ id: string, text: string }[]} */
let todos = [];

function updateEmptyState() {
  emptyState.classList.toggle("hidden", todos.length > 0);
}

function createTodoElement(todo) {
  const li = document.createElement("li");
  li.className = "todo-item";
  li.dataset.id = todo.id;

  const textSpan = document.createElement("span");
  textSpan.className = "todo-text";
  textSpan.textContent = todo.text;

  const editInput = document.createElement("input");
  editInput.type = "text";
  editInput.className = "todo-edit-input";
  editInput.value = todo.text;
  editInput.maxLength = 200;
  editInput.setAttribute("aria-label", "할 일 수정");
  editInput.hidden = true;

  const actions = document.createElement("div");
  actions.className = "todo-actions";

  const editBtn = document.createElement("button");
  editBtn.type = "button";
  editBtn.className = "btn btn-ghost btn-edit";
  editBtn.textContent = "수정";

  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "btn btn-ghost btn-delete";
  deleteBtn.textContent = "삭제";

  const saveBtn = document.createElement("button");
  saveBtn.type = "button";
  saveBtn.className = "btn btn-ghost btn-save";
  saveBtn.textContent = "저장";
  saveBtn.hidden = true;

  const cancelBtn = document.createElement("button");
  cancelBtn.type = "button";
  cancelBtn.className = "btn btn-ghost";
  cancelBtn.textContent = "취소";
  cancelBtn.hidden = true;

  function enterEditMode() {
    li.classList.add("editing");
    textSpan.hidden = true;
    editInput.hidden = false;
    editBtn.hidden = true;
    deleteBtn.hidden = true;
    saveBtn.hidden = false;
    cancelBtn.hidden = false;
    editInput.focus();
    editInput.select();
  }

  function exitEditMode() {
    li.classList.remove("editing");
    textSpan.hidden = false;
    editInput.hidden = true;
    editBtn.hidden = false;
    deleteBtn.hidden = false;
    saveBtn.hidden = true;
    cancelBtn.hidden = true;
    const current = todos.find((t) => t.id === todo.id);
    editInput.value = current ? current.text : todo.text;
  }

  editBtn.addEventListener("click", () => enterEditMode());

  cancelBtn.addEventListener("click", () => exitEditMode());

  saveBtn.addEventListener("click", async () => {
    const next = editInput.value.trim();
    if (!next) {
      editInput.focus();
      return;
    }
    saveBtn.disabled = true;
    clearListError();
    try {
      await set(ref(db, `todos/${todo.id}`), { text: next });
      exitEditMode();
    } catch (err) {
      console.error(err);
      showListError(
        "수정 내용을 저장하지 못했습니다. Firebase Realtime Database 규칙과 연결을 확인하세요."
      );
    } finally {
      saveBtn.disabled = false;
    }
  });

  editInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      saveBtn.click();
    }
    if (e.key === "Escape") {
      e.preventDefault();
      cancelBtn.click();
    }
  });

  deleteBtn.addEventListener("click", async () => {
    deleteBtn.disabled = true;
    clearListError();
    try {
      await remove(ref(db, `todos/${todo.id}`));
    } catch (err) {
      console.error(err);
      showListError(
        "삭제하지 못했습니다. Firebase Realtime Database 규칙과 연결을 확인하세요."
      );
    } finally {
      deleteBtn.disabled = false;
    }
  });

  actions.append(editBtn, deleteBtn, saveBtn, cancelBtn);
  li.append(textSpan, editInput, actions);
  return li;
}

function render() {
  todoList.replaceChildren();
  todos.forEach((todo) => {
    todoList.appendChild(createTodoElement(todo));
  });
  updateEmptyState();
}

onValue(todosRef, (snapshot) => {
  const data = snapshot.val();
  todos = [];
  if (data && typeof data === "object") {
    for (const id of Object.keys(data)) {
      const row = data[id];
      if (row && typeof row.text === "string") {
        todos.push({ id, text: row.text });
      }
    }
  }
  render();
});

addForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearAddError();

  const text = todoInput.value.trim();
  if (!text) return;

  addSubmit.disabled = true;
  try {
    // Realtime Database에 새 할 일 노드 추가 (자동 생성 키)
    await push(todosRef, { text });
    todoInput.value = "";
    todoInput.focus();
  } catch (err) {
    console.error(err);
    showAddError(
      "저장에 실패했습니다. Firebase Realtime Database 규칙에서 쓰기가 허용되는지 확인하세요."
    );
  } finally {
    addSubmit.disabled = false;
  }
});
