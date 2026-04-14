// ============================
//  doIt! — Colorful Todo App
//  app.js  (shared across pages)
// ============================

// ---- Storage helpers ----

function loadTasks() {
  try {
    return JSON.parse(localStorage.getItem('doit_tasks')) || defaultTasks();
  } catch { return defaultTasks(); }
}

function saveTasks() {
  localStorage.setItem('doit_tasks', JSON.stringify(tasks));
}

function defaultTasks() {
  return [
    { id: 1, title: 'Try out this todo app!',    priority: 'high',   due: '', done: false },
    { id: 2, title: 'Add your first task above', priority: 'low',    due: '', done: false },
  ];
}

function loadNextId() {
  return parseInt(localStorage.getItem('doit_nextId') || '3', 10);
}

function saveNextId() {
  localStorage.setItem('doit_nextId', String(nextId));
}

// ---- State ----

let tasks  = loadTasks();
let nextId = loadNextId();

// ---- Helpers ----

function today() {
  return new Date().toISOString().split('T')[0];
}

function isOverdue(task) {
  return task.due && task.due < today() && !task.done;
}

function getStatus(task) {
  if (task.done)       return 'done';
  if (isOverdue(task)) return 'overdue';
  return 'active';
}

function escHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

const priorityClass = { high: 'p-high', medium: 'p-medium', low: 'p-low' };
const priorityLabel = { high: '🔴 High', medium: '🟡 Medium', low: '🟢 Low' };

// ---- Add Task (index.html) ----

function addTask() {
  const input    = document.getElementById('task-input');
  const due      = document.getElementById('due-input').value;
  const priority = document.getElementById('priority-input').value;
  const title    = input.value.trim();

  if (!title) {
    input.focus();
    input.classList.add('input-error');
    setTimeout(() => input.classList.remove('input-error'), 800);
    return;
  }

  tasks.unshift({ id: nextId++, title, priority, due, done: false });
  saveTasks();
  saveNextId();
  input.value = '';
  document.getElementById('due-input').value = '';

  updateProgress();
  renderRecent();
}

// ---- Toggle / Delete (tasks.html) ----

function toggleDone(id) {
  const task = tasks.find(t => t.id === id);
  if (task) { task.done = !task.done; saveTasks(); }
  if (typeof renderTaskPage === 'function') { updateBadges(); renderTaskPage(); }
  if (typeof updateProgress === 'function') { updateProgress(); renderRecent(); }
}

function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  saveTasks();
  if (typeof renderTaskPage === 'function') { updateBadges(); renderTaskPage(); }
  if (typeof updateProgress === 'function') { updateProgress(); renderRecent(); }
}

// ---- Shared task card HTML ----

function taskCardHtml(t) {
  const overdue = isOverdue(t);
  const dueHtml = t.due
    ? `<span class="due-badge ${overdue ? 'overdue' : ''}">
         <i class="bi bi-calendar3 me-1"></i>${t.due}${overdue ? ' ⚠️' : ''}
       </span>`
    : '';

  return `
    <div class="todo-item ${t.done ? 'done' : ''}">
      <div
        class="todo-check ${t.done ? 'checked' : ''}"
        onclick="toggleDone(${t.id})"
        role="checkbox"
        aria-checked="${t.done}"
        tabindex="0"
        onkeydown="if(event.key==='Enter'||event.key===' ')toggleDone(${t.id})"
      >${t.done ? '<i class="bi bi-check-lg"></i>' : ''}</div>

      <div class="flex-grow-1 min-w-0">
        <div class="todo-title">${escHtml(t.title)}</div>
        <div class="d-flex align-items-center gap-2 flex-wrap mt-1">
          <span class="priority-badge ${priorityClass[t.priority]}">${priorityLabel[t.priority]}</span>
          ${dueHtml}
        </div>
      </div>

      <button class="todo-delete" onclick="deleteTask(${t.id})" aria-label="Delete task">
        <i class="bi bi-x-lg"></i>
      </button>
    </div>`;
}

function emptyState(msg, emoji) {
  return `<div class="empty-state">
    <span class="empty-emoji">${emoji || '🎉'}</span>
    <p>${msg}</p>
  </div>`;
}

// ---- Progress (index.html) ----

function updateProgress() {
  const el = id => document.getElementById(id);
  if (!el('prog-bar')) return;

  const total   = tasks.length;
  const done    = tasks.filter(t => t.done).length;
  const active  = tasks.filter(t => !t.done).length;
  const overdue = tasks.filter(t => isOverdue(t)).length;
  const pct     = total === 0 ? 0 : Math.round((done / total) * 100);

  el('prog-count').textContent = `${done} of ${total} done`;
  el('prog-bar').style.width   = pct + '%';
  el('prog-bar').setAttribute('aria-valuenow', pct);

  const emojis = ['🌱', '🌿', '🌸', '🌻', '🏆'];
  el('prog-emoji').textContent = emojis[Math.min(Math.floor(pct / 25), 4)];

  if (el('stat-active'))  el('stat-active').textContent  = active;
  if (el('stat-overdue')) el('stat-overdue').textContent = overdue;
  if (el('stat-done'))    el('stat-done').textContent    = done;
}

// ---- Recent (index.html) ----

function renderRecent() {
  const el = document.getElementById('recent-list');
  if (!el) return;

  const recent = tasks.slice(0, 3);
  if (recent.length === 0) {
    el.innerHTML = emptyState('No tasks yet. Add one above!', '📝');
    return;
  }
  el.innerHTML = recent.map(taskCardHtml).join('');
}

// ---- Badges (tasks.html) ----

function updateBadges() {
  const total   = tasks.length;
  const done    = tasks.filter(t => t.done).length;
  const active  = tasks.filter(t => !t.done && !isOverdue(t)).length;
  const overdue = tasks.filter(t => isOverdue(t)).length;

  const b = id => document.getElementById(id);
  if (b('badge-all'))     b('badge-all').textContent     = total;
  if (b('badge-active'))  b('badge-active').textContent  = active;
  if (b('badge-overdue')) b('badge-overdue').textContent = overdue;
  if (b('badge-done'))    b('badge-done').textContent    = done;
}

// ---- Task Page render (tasks.html) ----

function renderTaskPage() {
  const section = document.getElementById('task-section');
  if (!section) return;

  const tab = typeof currentTab !== 'undefined' ? currentTab : 'all';

  if (tab === 'all') {
    // Group by status
    const groups = [
      { key: 'overdue', label: '⏰ Overdue',  list: tasks.filter(t => isOverdue(t)),          color: 'group-overdue' },
      { key: 'active',  label: '🔵 Active',   list: tasks.filter(t => !t.done && !isOverdue(t)), color: 'group-active'  },
      { key: 'done',    label: '✅ Done',      list: tasks.filter(t => t.done),               color: 'group-done'    },
    ];

    let html = '';
    let hasAny = false;

    groups.forEach(g => {
      if (g.list.length === 0) return;
      hasAny = true;
      html += `
        <div class="status-group mb-4">
          <div class="status-group-header ${g.color}">
            ${g.label}
            <span class="group-count">${g.list.length}</span>
          </div>
          ${g.list.map(taskCardHtml).join('')}
        </div>`;
    });

    section.innerHTML = hasAny ? html : emptyState('No tasks yet! Add some on the Home page.', '📝');
    return;
  }

  // Filtered tabs
  let filtered = tasks;
  let msg = 'No tasks here!';
  let emoji = '🎉';

  if (tab === 'active') {
    filtered = tasks.filter(t => !t.done && !isOverdue(t));
    msg = 'No active tasks — great job!';
  } else if (tab === 'overdue') {
    filtered = tasks.filter(t => isOverdue(t));
    msg = 'No overdue tasks — you\'re on top of it!';
    emoji = '🎊';
  } else if (tab === 'done') {
    filtered = tasks.filter(t => t.done);
    msg = 'Nothing completed yet!';
    emoji = '💪';
  }

  section.innerHTML = filtered.length === 0
    ? emptyState(msg, emoji)
    : filtered.map(taskCardHtml).join('');
}
