/**
 * Premium Student Task Manager - Advanced Application Logic
 * Integrates Web Audio synthesis, checklists, Pomodoro timer, dynamic metrics.
 */

// ==========================================
// SOUND SYNTHESIZER CLASS (WEB AUDIO API)
// ==========================================
class SoundSynth {
  constructor() {
    this.ctx = null;
  }

  init() {
    if (!this.ctx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        this.ctx = new AudioContextClass();
      }
    }
    // Resume context if suspended (browser security autoplay policies)
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  // Soft "pop" for checkbox toggles
  playPop() {
    this.init();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sine';
    // Frequency sweeps up rapidly
    osc.frequency.setValueAtTime(150, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(600, this.ctx.currentTime + 0.08);
    
    gain.gain.setValueAtTime(0.12, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.08);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start();
    osc.stop(this.ctx.currentTime + 0.08);
  }

  // Soft high-pitch double chime for success states
  playSuccess() {
    this.init();
    if (!this.ctx) return;

    const time = this.ctx.currentTime;
    
    const playNote = (freq, start, duration) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      
      gain.gain.setValueAtTime(0.08, start);
      gain.gain.exponentialRampToValueAtTime(0.005, start + duration);
      
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc.start(start);
      osc.stop(start + duration);
    };

    // Beautiful minor third chime sequence
    playNote(659.25, time, 0.12); // E5
    playNote(783.99, time + 0.08, 0.18); // G5
  }

  // Dynamic frequency swoop for deletions
  playSwoosh() {
    this.init();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(400, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(80, this.ctx.currentTime + 0.18);
    
    gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.18);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start();
    osc.stop(this.ctx.currentTime + 0.18);
  }

  // Classic retro digital arpeggio for timer alarms
  playAlarmChime() {
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
    
    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.12);
      
      gain.gain.setValueAtTime(0.1, now + idx * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.005, now + idx * 0.12 + 0.3);
      
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 0.35);
    });
  }

  // Ultra short tick sound for interactive navigation feedback
  playTick() {
    this.init();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1200, this.ctx.currentTime);
    
    gain.gain.setValueAtTime(0.05, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.02);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start();
    osc.stop(this.ctx.currentTime + 0.025);
  }
}

const Audio = new SoundSynth();

// ==========================================
// STATE MANAGEMENT
// ==========================================
let state = {
  tasks: [],
  currentFilter: 'all',
  activeCategoryFilter: null, // Click sidebar category stat to filter!
  searchQuery: '',
  currentSort: 'dateCreated',
  theme: 'light'
};

// ==========================================
// STUDY MOTIVATION QUOTES DATABASE
// ==========================================
const QUOTES_DB = [
  { text: "The expert in anything was once a beginner.", author: "Helen Hayes" },
  { text: "Success is the sum of small efforts, repeated day in and day out.", author: "Robert Collier" },
  { text: "You don't have to be great to start, but you have to start to be great.", author: "Zig Ziglar" },
  { text: "It always seems impossible until it's done.", author: "Nelson Mandela" },
  { text: "Focus on being productive instead of busy.", author: "Tim Ferriss" },
  { text: "Your talent determines what you can do. Your motivation determines how much you are willing to do.", author: "Lou Holtz" },
  { text: "The only place where success comes before work is in the dictionary.", author: "Vidal Sassoon" }
];
let currentQuoteIndex = 0;

// ==========================================
// DOM ELEMENT REFERENCES
// ==========================================
const DOM = {
  themeToggleBtn: document.getElementById('themeToggleBtn'),
  currentDateStr: document.getElementById('current-date-str'),
  
  // Numerical Stats
  statsTotal: document.getElementById('stats-total'),
  statsCompleted: document.getElementById('stats-completed'),
  statsPending: document.getElementById('stats-pending'),
  statsProgressPercent: document.getElementById('stats-progress-percent'),
  statsProgressFill: document.getElementById('stats-progress-fill'),
  
  // Creator Form
  taskForm: document.getElementById('taskForm'),
  taskTitleInput: document.getElementById('taskTitleInput'),
  taskPrioritySelect: document.getElementById('taskPrioritySelect'),
  taskCategorySelect: document.getElementById('taskCategorySelect'),
  taskDurationInput: document.getElementById('taskDurationInput'),
  taskDueDateInput: document.getElementById('taskDueDateInput'),
  
  // Toolbar Controls
  searchInput: document.getElementById('searchInput'),
  filterTabs: document.getElementById('filterTabs'),
  sortSelect: document.getElementById('sortSelect'),
  
  // Counts
  countAll: document.getElementById('count-all'),
  countPending: document.getElementById('count-pending'),
  countCompleted: document.getElementById('count-completed'),
  
  // Listings Container
  tasksContainer: document.getElementById('tasksContainer'),
  
  // Pomodoro timer nodes
  timerDisplay: document.getElementById('timerDisplay'),
  timerProgressRing: document.getElementById('timerProgressRing'),
  timerStatusText: document.getElementById('timerStatusText'),
  timerPlayBtn: document.getElementById('timerPlayBtn'),
  timerResetBtn: document.getElementById('timerResetBtn'),
  timerModesContainer: document.querySelector('.pomodoro-modes'),
  
  // Category progression metrics
  categoryProgressionList: document.getElementById('categoryProgressionList'),
  
  // Insights panel
  advisoryCard: document.querySelector('.advisory-card'),
  advisoryStatusLabel: document.getElementById('advisory-status-label'),
  insightQuoteText: document.getElementById('insightQuoteText'),
  insightAuthorText: document.getElementById('insightAuthorText'),
  refreshQuoteBtn: document.getElementById('refreshQuoteBtn')
};

// ==========================================
// CATEGORY AND PRIORITY METADATA MAPS
// ==========================================
const CATEGORY_MAP = {
  homework: {
    label: 'Homework',
    class: 'cat-homework',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`
  },
  project: {
    label: 'Project',
    class: 'cat-project',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>`
  },
  exam: {
    label: 'Exam Prep',
    class: 'cat-exam',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`
  },
  study: {
    label: 'Study',
    class: 'cat-study',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M4 19.5A2.5 2.5 0 0 0 6.5 22H20M4 19.5v-15A2.5 2.5 0 0 1 6.5 2M20 2v20"/></svg>`
  },
  personal: {
    label: 'Personal',
    class: 'cat-personal',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`
  },
  other: {
    label: 'Other',
    class: 'cat-other',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`
  }
};

const PRIORITY_ORDER = { high: 3, medium: 2, low: 1 };

// ==========================================
// POMODORO FOCUS TIMER ENGINE VARIABLES
// ==========================================
let timer = {
  duration: 25 * 60, // Default 25 min focus in seconds
  remaining: 25 * 60,
  intervalId: null,
  isRunning: false,
  mode: 'focus' // focus, short, long
};

const TIMER_MODES = {
  focus: { label: 'Time to Focus!', duration: 25 * 60 },
  short: { label: 'Time for Coffee!', duration: 5 * 60 },
  long: { label: 'Relax and Recharge!', duration: 15 * 60 }
};

// Ring circumference: 2 * PI * r (r = 44) = 276.46
const PROGRESS_RING_CIRCUMFERENCE = 276.46;

// ==========================================
// APPLICATION INITIALIZATION
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
  initDateDisplay();
  initTheme();
  loadData();
  setupEventListeners();
  initPomodoroTimer();
  render();
});

function initDateDisplay() {
  const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  DOM.currentDateStr.innerText = `Today is ${new Date().toLocaleDateString(undefined, options)}`;
  
  // Set default tomorrow due date
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  DOM.taskDueDateInput.value = tomorrow.toISOString().split('T')[0];
}

// ==========================================
// MULTI-THEME CONFIGURATION
// ==========================================
function initTheme() {
  const savedTheme = localStorage.getItem('theme') || 'light';
  setTheme(savedTheme);
}

function setTheme(theme) {
  state.theme = theme;
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('theme', theme);
}

function toggleTheme() {
  Audio.playTick();
  const nextTheme = state.theme === 'light' ? 'dark' : 'light';
  setTheme(nextTheme);
}

// ==========================================
// LOCAL STORAGE PERSISTENCE
// ==========================================
function loadData() {
  const storedTasks = localStorage.getItem('student_tasks_premium');
  if (storedTasks) {
    try {
      state.tasks = JSON.parse(storedTasks);
    } catch (e) {
      console.error("Error reading JSON from storage, fallback initialized.", e);
      state.tasks = [];
    }
  } else {
    // Premium Mock tasks containing sub-tasks on initial load
    state.tasks = [
      {
        id: 'mock-1',
        title: 'Submit Organic Chemistry Lab Report',
        completed: false,
        priority: 'high',
        category: 'homework',
        duration: 90,
        dueDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
        createdAt: Date.now() - 3600000,
        subtasks: [
          { id: 's1', text: 'Structure compound stereochemistry charts', completed: true },
          { id: 's2', text: 'Analyze reactant concentration kinetics', completed: false },
          { id: 's3', text: 'Write yield efficiency synthesis report', completed: false }
        ]
      },
      {
        id: 'mock-2',
        title: 'Midterm Prep: Linear Algebra Chapters 1-4',
        completed: false,
        priority: 'medium',
        category: 'study',
        duration: 120,
        dueDate: new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0],
        createdAt: Date.now() - 7200000,
        subtasks: [
          { id: 's4', text: 'Review vector subspace span formulas', completed: true },
          { id: 's5', text: 'Complete practice drill worksheet 2', completed: false }
        ]
      },
      {
        id: 'mock-3',
        title: 'Finalize Group Capstone Presentation Slides',
        completed: true,
        priority: 'high',
        category: 'project',
        duration: 60,
        dueDate: new Date(Date.now() - 86400000).toISOString().split('T')[0],
        createdAt: Date.now() - 86400000,
        subtasks: [
          { id: 's6', text: 'Draft timeline and roadmap diagrams', completed: true },
          { id: 's7', text: 'Merge slides and dry-run talk', completed: true }
        ]
      }
    ];
    saveData();
  }
}

function saveData() {
  localStorage.setItem('student_tasks_premium', JSON.stringify(state.tasks));
}

// ==========================================
// POMODORO TIMER WORKSPACE MODULE
// ==========================================
function initPomodoroTimer() {
  updateTimerDisplay();
  
  // Add listeners
  DOM.timerPlayBtn.addEventListener('click', toggleTimer);
  DOM.timerResetBtn.addEventListener('click', resetTimer);
  
  DOM.timerModesContainer.addEventListener('click', (e) => {
    const btn = e.target.closest('.timer-mode-btn');
    if (!btn) return;
    
    Audio.playTick();
    document.querySelectorAll('.timer-mode-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    
    setTimerMode(btn.getAttribute('data-mode'));
  });
}

function setTimerMode(mode) {
  stopTimer();
  timer.mode = mode;
  timer.duration = TIMER_MODES[mode].duration;
  timer.remaining = timer.duration;
  DOM.timerStatusText.innerText = TIMER_MODES[mode].label;
  
  // Set theme dial gradient colors matching state
  if (mode === 'focus') {
    document.documentElement.style.setProperty('--timer-glowing-accent', state.theme === 'light' ? '#4f46e5' : '#a855f7');
  } else {
    document.documentElement.style.setProperty('--timer-glowing-accent', '#2ed573');
  }
  
  updateTimerDisplay();
}

function updateTimerDisplay() {
  const mins = Math.floor(timer.remaining / 60);
  const secs = timer.remaining % 60;
  DOM.timerDisplay.innerText = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  
  // Arc calculation
  const offset = PROGRESS_RING_CIRCUMFERENCE - (PROGRESS_RING_CIRCUMFERENCE * (timer.remaining / timer.duration));
  DOM.timerProgressRing.style.strokeDashoffset = offset;
}

function toggleTimer() {
  Audio.init(); // Init context safely on click event
  Audio.playTick();
  if (timer.isRunning) {
    stopTimer();
  } else {
    startTimer();
  }
}

function startTimer() {
  timer.isRunning = true;
  DOM.timerPlayBtn.querySelector('.play-icon').classList.add('hidden');
  DOM.timerPlayBtn.querySelector('.pause-icon').classList.remove('hidden');
  
  timer.intervalId = setInterval(() => {
    timer.remaining--;
    if (timer.remaining < 0) {
      clearInterval(timer.intervalId);
      timer.remaining = 0;
      timer.isRunning = false;
      
      // Synthesis alarm
      Audio.playAlarmChime();
      alert(timer.mode === 'focus' ? 'Focus study session finished! Grab some water. 💧' : 'Break completed! Ready to lock back in? 📚');
      
      // Auto toggle to next recommended mode
      if (timer.mode === 'focus') {
        setTimerMode('short');
        document.querySelectorAll('.timer-mode-btn').forEach(b => {
          b.classList.toggle('active', b.getAttribute('data-mode') === 'short');
        });
      } else {
        setTimerMode('focus');
        document.querySelectorAll('.timer-mode-btn').forEach(b => {
          b.classList.toggle('active', b.getAttribute('data-mode') === 'focus');
        });
      }
    }
    updateTimerDisplay();
  }, 1000);
}

function stopTimer() {
  timer.isRunning = false;
  clearInterval(timer.intervalId);
  DOM.timerPlayBtn.querySelector('.play-icon').classList.remove('hidden');
  DOM.timerPlayBtn.querySelector('.pause-icon').classList.add('hidden');
}

function resetTimer() {
  Audio.playTick();
  stopTimer();
  timer.remaining = timer.duration;
  updateTimerDisplay();
}

// ==========================================
// EVENT CONTROLLERS BINDING
// ==========================================
function setupEventListeners() {
  DOM.themeToggleBtn.addEventListener('click', toggleTheme);

  DOM.taskForm.addEventListener('submit', (e) => {
    e.preventDefault();
    addTask();
  });

  DOM.searchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value.toLowerCase().trim();
    render();
  });

  DOM.filterTabs.addEventListener('click', (e) => {
    const tab = e.target.closest('.filter-tab');
    if (!tab) return;
    
    Audio.playTick();
    document.querySelectorAll('.filter-tab').forEach(b => b.classList.remove('active'));
    tab.classList.add('active');
    
    state.currentFilter = tab.getAttribute('data-filter');
    render();
  });

  DOM.sortSelect.addEventListener('change', (e) => {
    Audio.playTick();
    state.currentSort = e.target.value;
    render();
  });

  // Quotes refresh
  DOM.refreshQuoteBtn.addEventListener('click', () => {
    Audio.playTick();
    currentQuoteIndex = (currentQuoteIndex + 1) % QUOTES_DB.length;
    DOM.insightQuoteText.innerText = `"${QUOTES_DB[currentQuoteIndex].text}"`;
    DOM.insightAuthorText.innerText = `- ${QUOTES_DB[currentQuoteIndex].author}`;
  });
}

// ==========================================
// BUSINESS LOGIC & STATE MUTATORS
// ==========================================

// 1. CREATE TASK
function addTask() {
  const titleText = DOM.taskTitleInput.value.trim();
  if (!titleText) return;

  const rawDuration = parseInt(DOM.taskDurationInput.value);
  const durationValue = isNaN(rawDuration) || rawDuration <= 0 ? 0 : rawDuration;

  const newTask = {
    id: Date.now().toString(),
    title: titleText,
    completed: false,
    priority: DOM.taskPrioritySelect.value,
    category: DOM.taskCategorySelect.value,
    duration: durationValue,
    dueDate: DOM.taskDueDateInput.value || '',
    createdAt: Date.now(),
    subtasks: [] // Initially empty, premium checklists added on card expansion!
  };

  state.tasks.push(newTask);
  saveData();

  // Reset core inputs
  DOM.taskTitleInput.value = '';
  DOM.taskDurationInput.value = '';
  
  Audio.playSuccess();
  render();
}

// 2. TOGGLE COMPLETION
function toggleTaskCompletion(id) {
  state.tasks = state.tasks.map(task => {
    if (task.id === id) {
      const nextCompleted = !task.completed;
      if (nextCompleted) {
        Audio.playSuccess();
        // Set all subtasks completed if parent checked
        const updatedSubtasks = task.subtasks.map(s => ({ ...s, completed: true }));
        return { ...task, completed: nextCompleted, subtasks: updatedSubtasks };
      } else {
        Audio.playPop();
        return { ...task, completed: nextCompleted };
      }
    }
    return task;
  });
  saveData();
  render();
}

// 3. DELETE TASK
function deleteTask(id, taskElement) {
  if (!taskElement) return;
  Audio.playSwoosh();
  taskElement.classList.add('deleting');
  
  taskElement.addEventListener('animationend', () => {
    state.tasks = state.tasks.filter(t => t.id !== id);
    saveData();
    render();
  }, { once: true });
}

// 4. EDIT TITLE
function startEditTask(id, taskElement, titleSpan) {
  Audio.playTick();
  const originalTitle = titleSpan.innerText;
  
  const inputEl = document.createElement('input');
  inputEl.type = 'text';
  inputEl.className = 'edit-input-field';
  inputEl.value = originalTitle;
  
  taskElement.classList.add('editing-state');
  titleSpan.replaceWith(inputEl);
  inputEl.focus();

  const saveUpdate = () => {
    const newTitle = inputEl.value.trim();
    if (newTitle && newTitle !== originalTitle) {
      state.tasks = state.tasks.map(t => {
        if (t.id === id) return { ...t, title: newTitle };
        return t;
      });
      saveData();
      Audio.playSuccess();
    }
    render();
  };

  inputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') saveUpdate();
    if (e.key === 'Escape') render();
  });
  inputEl.addEventListener('blur', () => saveUpdate());
}

// ==========================================
// SUB-TASK ENGINE (INLINE CHECKLISTS)
// ==========================================
function addSubtask(taskId, textInput) {
  const text = textInput.value.trim();
  if (!text) return;
  
  state.tasks = state.tasks.map(task => {
    if (task.id === taskId) {
      const newSub = {
        id: Date.now().toString(),
        text: text,
        completed: false
      };
      const updatedSubtasks = [...task.subtasks, newSub];
      // Toggling subtasks clears total complete state if active
      return { ...task, subtasks: updatedSubtasks, completed: false };
    }
    return task;
  });
  
  saveData();
  Audio.playPop();
  render();
}

function toggleSubtask(taskId, subtaskId) {
  state.tasks = state.tasks.map(task => {
    if (task.id === taskId) {
      const updatedSubtasks = task.subtasks.map(sub => {
        if (sub.id === subtaskId) {
          const nextVal = !sub.completed;
          nextVal ? Audio.playPop() : Audio.playTick();
          return { ...sub, completed: nextVal };
        }
        return sub;
      });
      
      // Auto complete parent if all subtasks completed
      const allDone = updatedSubtasks.length > 0 && updatedSubtasks.every(s => s.completed);
      if (allDone && !task.completed) {
        Audio.playSuccess();
      }
      return { ...task, subtasks: updatedSubtasks, completed: allDone ? true : task.completed };
    }
    return task;
  });
  
  saveData();
  render();
}

function deleteSubtask(taskId, subtaskId) {
  Audio.playSwoosh();
  state.tasks = state.tasks.map(task => {
    if (task.id === taskId) {
      const updatedSubtasks = task.subtasks.filter(sub => sub.id !== subtaskId);
      return { ...task, subtasks: updatedSubtasks };
    }
    return task;
  });
  
  saveData();
  render();
}

// ==========================================
// ADVISORY & STATS ANALYTICS PIPELINE
// ==========================================
function updateAdvisoryAndStats() {
  const total = state.tasks.length;
  const completed = state.tasks.filter(t => t.completed).length;
  const pending = total - completed;
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

  // Render stats counters
  DOM.statsTotal.innerText = total;
  DOM.statsCompleted.innerText = completed;
  DOM.statsPending.innerText = pending;
  
  DOM.statsProgressPercent.innerText = `${percentage}%`;
  DOM.statsProgressFill.style.width = `${percentage}%`;

  DOM.countAll.innerText = total;
  DOM.countPending.innerText = pending;
  DOM.countCompleted.innerText = completed;

  // Workload density computation
  DOM.advisoryCard.classList.remove('healthy', 'busy', 'overload');
  
  const highPriorityPending = state.tasks.filter(t => !t.completed && t.priority === 'high').length;

  if (pending === 0) {
    DOM.advisoryCard.classList.add('healthy');
    DOM.advisoryStatusLabel.innerText = "Workload light - Great job! 🥳";
  } else if (pending > 3 || highPriorityPending >= 2) {
    DOM.advisoryCard.classList.add('overload');
    DOM.advisoryStatusLabel.innerText = "Workload Dense - Prioritize High tasks! ⚠️";
  } else {
    DOM.advisoryCard.classList.add('busy');
    DOM.advisoryStatusLabel.innerText = "Workload Active - Lock in focus! ⚡";
  }
}

// Render the interactive sidebar Category Progression widget
function renderCategoryProgression() {
  DOM.categoryProgressionList.innerHTML = '';
  
  // Compile list categories
  const categories = ['homework', 'project', 'exam', 'study', 'personal', 'other'];
  
  categories.forEach(cat => {
    const catTasks = state.tasks.filter(t => t.category === cat);
    const catTotal = catTasks.length;
    const catCompleted = catTasks.filter(t => t.completed).length;
    const ratio = catTotal > 0 ? Math.round((catCompleted / catTotal) * 100) : 0;
    
    const meta = CATEGORY_MAP[cat];
    
    const div = document.createElement('div');
    div.className = `progression-item ${cat} ${state.activeCategoryFilter === cat ? 'active-filter' : ''}`;
    div.setAttribute('aria-label', `${meta.label} Progression`);
    
    div.innerHTML = `
      <div class="progression-info">
        <span class="progression-name">
          ${meta.icon}
          ${meta.label}
        </span>
        <span class="progression-ratio">${catCompleted}/${catTotal} (${ratio}%)</span>
      </div>
      <div class="progression-bar-bg">
        <div class="progression-bar-fill-indicator" style="width: ${ratio}%"></div>
      </div>
    `;
    
    // Clicking progression sidebar pills toggles active filter state
    div.addEventListener('click', () => {
      Audio.playTick();
      if (state.activeCategoryFilter === cat) {
        state.activeCategoryFilter = null; // Toggle off filter
      } else {
        state.activeCategoryFilter = cat; // Toggle on filter
      }
      render();
    });
    
    DOM.categoryProgressionList.appendChild(div);
  });
}

// Due Date Helper countdowns
function calculateDueStatus(dueDateStr) {
  if (!dueDateStr) return { text: 'No Deadline', class: 'upcoming' };

  const targetDate = new Date(dueDateStr + 'T00:00:00');
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  targetDate.setHours(0, 0, 0, 0);

  const diff = targetDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diff / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return { text: `Overdue by ${Math.abs(diffDays)}d`, class: 'overdue' };
  } else if (diffDays === 0) {
    return { text: 'Due Today', class: 'today' };
  } else if (diffDays === 1) {
    return { text: 'Due Tomorrow', class: 'today' };
  } else {
    return { text: `${diffDays} days left`, class: 'upcoming' };
  }
}

// ==========================================
// RENDER RENDER LOOP
// ==========================================
function render() {
  updateAdvisoryAndStats();
  renderCategoryProgression();

  DOM.tasksContainer.innerHTML = '';

  // 1. FILTERING
  let filtered = state.tasks.filter(task => {
    // Toolbar All/Pending/Completed Filter
    if (state.currentFilter === 'pending' && task.completed) return false;
    if (state.currentFilter === 'completed' && !task.completed) return false;
    
    // Sidebar Category progressive ribbon filter
    if (state.activeCategoryFilter && task.category !== state.activeCategoryFilter) return false;
    
    // Toolbar search bar matching query
    if (state.searchQuery && !task.title.toLowerCase().includes(state.searchQuery)) return false;
    
    return true;
  });

  // 2. SORTING
  filtered.sort((a, b) => {
    if (state.currentSort === 'dueDate') {
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return new Date(a.dueDate) - new Date(b.dueDate);
    }
    if (state.currentSort === 'priority') {
      return PRIORITY_ORDER[b.priority] - PRIORITY_ORDER[a.priority];
    }
    if (state.currentSort === 'dateCreated') {
      return b.createdAt - a.createdAt;
    }
    return 0;
  });

  // Empty state check
  if (filtered.length === 0) {
    renderEmptyState();
    return;
  }

  // 3. TASK CARDS GENERATION
  filtered.forEach(task => {
    const card = document.createElement('div');
    card.className = `task-item priority-${task.priority} ${task.completed ? 'completed' : ''}`;
    card.id = `task-card-${task.id}`;
    
    const cat = CATEGORY_MAP[task.category] || CATEGORY_MAP.other;
    const dueInfo = calculateDueStatus(task.dueDate);

    // Calculate subtask ratio
    const subCount = task.subtasks.length;
    const subCompleted = task.subtasks.filter(s => s.completed).length;
    const subPercent = subCount > 0 ? Math.round((subCompleted / subCount) * 100) : 0;
    
    card.innerHTML = `
      <div class="task-primary-row">
        <!-- Circular custom checkbox -->
        <label class="checkbox-container" aria-label="Mark task completed">
          <input type="checkbox" ${task.completed ? 'checked' : ''}>
          <span class="custom-checkbox">
            <svg viewBox="0 0 24 24">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          </span>
        </label>

        <!-- Task Content Detail -->
        <div class="task-details">
          <div class="task-header-row">
            <span class="task-title" id="title-text-${task.id}">${escapeHtml(task.title)}</span>
          </div>
          
          <div class="badge-container">
            <!-- Category Tag -->
            <span class="badge ${cat.class}">
              ${cat.icon}
              ${cat.label}
            </span>
            
            <!-- Priority Badge -->
            <span class="badge priority-badge priority-${task.priority}">
              ${task.priority} Priority
            </span>

            <!-- Study duration badge -->
            ${task.duration > 0 ? `
              <span class="badge duration-badge">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                ${task.duration} min study
              </span>
            ` : ''}

            <!-- Due status countdown -->
            <div class="task-due-info">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                <line x1="16" y1="2" x2="16" y2="6"></line>
                <line x1="8" y1="2" x2="8" y2="6"></line>
                <line x1="3" y1="10" x2="21" y2="10"></line>
              </svg>
              <span class="due-countdown ${dueInfo.class}">${dueInfo.text}</span>
            </div>
            
            <!-- Checklist mini-progress bar indicator (if checklist items exist) -->
            ${subCount > 0 ? `
              <div>
                <div class="card-subtask-progress-wrapper" title="${subCompleted}/${subCount} steps completed">
                  <div class="card-subtask-progress-fill" style="width: ${subPercent}%"></div>
                </div>
                <span class="card-subtask-text">${subCompleted}/${subCount} Steps</span>
              </div>
            ` : ''}
          </div>
        </div>

        <!-- Action Button Operations -->
        <div class="task-actions">
          <!-- Toggle Subtask Expand Button -->
          <button class="btn-action subtask-toggle-btn" aria-label="Open task steps checklist" id="sub-toggle-${task.id}">
            <svg viewBox="0 0 24 24">
              <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
          </button>
          
          <button class="btn-action edit-btn" aria-label="Edit task title" id="edit-btn-${task.id}">
            <svg viewBox="0 0 24 24">
              <path d="M12 20h9"></path>
              <path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
            </svg>
          </button>
          <button class="btn-action delete-btn" aria-label="Delete task" id="delete-btn-${task.id}">
            <svg viewBox="0 0 24 24">
              <polyline points="3 6 5 6 21 6"></polyline>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
            </svg>
          </button>
        </div>
      </div>

      <!-- INLINE CHECKLIST EXPANDED SUBTASK PANEL -->
      <div class="subtasks-panel" id="sub-panel-${task.id}">
        <span class="subtask-title-header">Steps Checklist</span>
        
        <div class="subtasks-list">
          ${task.subtasks.map(sub => `
            <div class="subtask-item ${sub.completed ? 'completed' : ''}" id="sub-item-${sub.id}">
              <div class="subtask-left">
                <div class="subtask-checkbox" data-sub-id="${sub.id}">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4"><polyline points="20 6 9 17 4 12"/></svg>
                </div>
                <span class="subtask-text">${escapeHtml(sub.text)}</span>
              </div>
              <button class="btn-delete-subtask" data-sub-id="${sub.id}" aria-label="Delete step">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"></path></svg>
              </button>
            </div>
          `).join('')}
        </div>
        
        <!-- Add sub-step creator form inside card -->
        <div class="subtask-creator-form">
          <input type="text" class="subtask-creator-input" placeholder="Add study step (e.g. Draft Introduction...)" id="sub-input-${task.id}">
          <button class="btn-add-subtask" id="sub-add-btn-${task.id}">Add Step</button>
        </div>
      </div>
    `;

    // 4. SAFELY BIND INNER CLOSURES (Avoid DOM mismatch)
    
    // Complete Parent toggle
    const chk = card.querySelector('.checkbox-container input');
    chk.addEventListener('change', () => toggleTaskCompletion(task.id));

    // Delete Parent task
    const delBtn = card.querySelector('.delete-btn');
    delBtn.addEventListener('click', () => deleteTask(task.id, card));

    // Edit Parent title
    const editBtn = card.querySelector('.edit-btn');
    const titleSpan = card.querySelector(`#title-text-${task.id}`);
    editBtn.addEventListener('click', () => startEditTask(task.id, card, titleSpan));

    // Subtasks Expand panel toggle
    const subToggle = card.querySelector('.subtask-toggle-btn');
    const subPanel = card.querySelector(`#sub-panel-${task.id}`);
    
    // Restore toggle state from localStorage if active previously, otherwise default collapsed
    const cachedExpand = localStorage.getItem(`expanded_task_${task.id}`) === 'true';
    if (cachedExpand) {
      subPanel.classList.add('active');
      subToggle.classList.add('active');
    }

    subToggle.addEventListener('click', () => {
      Audio.playTick();
      const isActive = subPanel.classList.toggle('active');
      subToggle.classList.toggle('active', isActive);
      localStorage.setItem(`expanded_task_${task.id}`, isActive ? 'true' : 'false');
    });

    // Subtasks action items inside expanded checklists
    const subPanelList = card.querySelector(`#sub-panel-${task.id}`);
    
    // Inline Add Subtask binder
    const subAddBtn = subPanelList.querySelector(`#sub-add-btn-${task.id}`);
    const subInput = subPanelList.querySelector(`#sub-input-${task.id}`);
    
    subAddBtn.addEventListener('click', () => addSubtask(task.id, subInput));
    subInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') addSubtask(task.id, subInput);
    });

    // Checklist togglers and deletions
    subPanelList.querySelectorAll('.subtask-checkbox').forEach(box => {
      box.addEventListener('click', () => {
        const subId = box.getAttribute('data-sub-id');
        toggleSubtask(task.id, subId);
      });
    });

    subPanelList.querySelectorAll('.btn-delete-subtask').forEach(btn => {
      btn.addEventListener('click', () => {
        const subId = btn.getAttribute('data-sub-id');
        deleteSubtask(task.id, subId);
      });
    });

    DOM.tasksContainer.appendChild(card);
  });
}

// Render empty state widgets
function renderEmptyState() {
  const div = document.createElement('div');
  div.className = 'empty-state';
  
  let title = 'Take a well-deserved break! 🥳';
  let desc = 'No pending coursework found. Keep it up!';
  
  if (state.searchQuery) {
    title = 'No search matches';
    desc = `No tasks in this academic list matched query "${state.searchQuery}". Try alternative terms.`;
  } else if (state.activeCategoryFilter) {
    const meta = CATEGORY_MAP[state.activeCategoryFilter];
    title = `No ${meta.label} tasks`;
    desc = `You have completed all pending ${meta.label} assignments or exams. Awesome work!`;
  } else if (state.currentFilter === 'completed') {
    title = 'Finish tasks to fill this up!';
    desc = 'Completed school assignments and revisions will show up here as a progress trophy list.';
  } else if (state.currentFilter === 'pending') {
    title = 'Coursework fully completed!';
    desc = 'Wonderful job! All task checklists, study preps, and exam reviews are checked off.';
  }

  div.innerHTML = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
      <path d="M22 10v6M2 10l10-5 10 5-10 5z"></path>
      <path d="M6 12v5c0 2 2 3 6 3s6-1 6-3v-5"></path>
    </svg>
    <h3>${title}</h3>
    <p>${desc}</p>
  `;
  DOM.tasksContainer.appendChild(div);
}

function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
