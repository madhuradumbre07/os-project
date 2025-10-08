(function(){
  document.addEventListener('DOMContentLoaded', init);

  function init(){
    const yearEl = document.getElementById('year');
    if(yearEl){ yearEl.textContent = new Date().getFullYear(); }

    setupAuthNavbar();

    const page = document.body.getAttribute('data-page');
    if(page === 'index'){
      guardAuth();
      setupSimulator();
    } else if(page === 'login'){
      redirectIfAuthenticated();
      setupLogin();
    } else if(page === 'register'){
      redirectIfAuthenticated();
      setupRegister();
    }
  }

  // Auth and navbar
  function setupAuthNavbar(){
    const currentUser = getCurrentUser();
    const navLogin = document.getElementById('nav-login');
    const navRegister = document.getElementById('nav-register');
    const navLogout = document.getElementById('nav-logout');

    if(navLogin && navRegister && navLogout){
      if(currentUser){
        navLogin.style.display = 'none';
        navRegister.style.display = 'none';
        navLogout.style.display = 'inline-block';
        navLogout.addEventListener('click', function(){
          localStorage.removeItem('currentUser');
          window.location.href = 'login.html';
        });
      } else {
        navLogin.style.display = 'inline-block';
        navRegister.style.display = 'inline-block';
        navLogout.style.display = 'none';
      }
    }
  }

  function guardAuth(){
    if(!getCurrentUser()){
      window.location.replace('login.html');
    }
  }
  function redirectIfAuthenticated(){
    if(getCurrentUser()){
      window.location.replace('index.html');
    }
  }
  function getCurrentUser(){
    return localStorage.getItem('currentUser');
  }
  function getUsers(){
    try{
      const raw = localStorage.getItem('users');
      return raw ? JSON.parse(raw) : [];
    }catch(e){
      return [];
    }
  }
  function saveUsers(users){
    localStorage.setItem('users', JSON.stringify(users));
  }

  // Register
  function setupRegister(){
    const form = document.getElementById('register-form');
    if(!form) return;

    form.addEventListener('submit', function(e){
      e.preventDefault();
      const name = /** @type {HTMLInputElement} */(document.getElementById('reg-name')).value.trim();
      const email = /** @type {HTMLInputElement} */(document.getElementById('reg-email')).value.trim().toLowerCase();
      const password = /** @type {HTMLInputElement} */(document.getElementById('reg-password')).value;
      const confirm = /** @type {HTMLInputElement} */(document.getElementById('reg-confirm')).value;

      // Basic validation
      if(!name || !email || !password || !confirm){
        alert('Please fill in all fields');
        return;
      }
      if(!/^\S+@\S+\.\S+$/.test(email)){
        alert('Please enter a valid email');
        return;
      }
      if(password.length < 6){
        alert('Password must be at least 6 characters');
        return;
      }
      if(password !== confirm){
        alert('Passwords do not match');
        return;
      }

      const users = getUsers();
      if(users.some(u => u.email === email)){
        alert('An account with this email already exists');
        return;
      }

      users.push({ name, email, password });
      saveUsers(users);
      alert('Registration successful! Please log in.');
      window.location.href = 'login.html';
    });
  }

  // Login
  function setupLogin(){
    const form = document.getElementById('login-form');
    if(!form) return;

    form.addEventListener('submit', function(e){
      e.preventDefault();
      const userOrEmail = /** @type {HTMLInputElement} */(document.getElementById('login-username')).value.trim();
      const password = /** @type {HTMLInputElement} */(document.getElementById('login-password')).value;
      if(!userOrEmail || !password){
        alert('Please fill in all fields');
        return;
      }
      const users = getUsers();
      const candidate = users.find(u => u.email.toLowerCase() === userOrEmail.toLowerCase() || u.name.toLowerCase() === userOrEmail.toLowerCase());
      if(!candidate || candidate.password !== password){
        alert('Invalid credentials');
        return;
      }
      localStorage.setItem('currentUser', candidate.email);
      window.location.href = 'index.html';
    });
  }

  // Simulator
  function setupSimulator(){
    // Elements
    const form = document.getElementById('process-form');
    const pidEl = document.getElementById('pid');
    const burstEl = document.getElementById('burst');
    const arrivalEl = document.getElementById('arrival');
    const clearBtn = document.getElementById('clear-processes');
    const tableBody = document.querySelector('#process-table tbody');
    const gantt = document.getElementById('gantt');
    const metricsBody = document.querySelector('#metrics-table tbody');
    const avgWtEl = document.getElementById('avg-wt');
    const avgTtEl = document.getElementById('avg-tt');
    const btnSjf = document.getElementById('btn-sjf');
    const btnSrtn = document.getElementById('btn-srtn');
    const runBtn = document.getElementById('run-sim');
    const algoLabel = document.getElementById('current-algo-label');

    if(!form || !pidEl || !burstEl || !arrivalEl || !tableBody || !gantt || !metricsBody || !avgWtEl || !avgTtEl || !btnSjf || !btnSrtn || !runBtn || !algoLabel){
      return;
    }

    /** @type {{pid:string, burst:number, arrival:number}[]} */
    let processes = [];
    /** @type {'SJF'|'SRTN'} */
    let algo = 'SJF';

    btnSjf.addEventListener('click', function(){
      algo = 'SJF';
      btnSjf.classList.remove('btn-secondary');
      btnSrtn.classList.add('btn-secondary');
      algoLabel.textContent = 'Algorithm: SJF';
    });
    btnSrtn.addEventListener('click', function(){
      algo = 'SRTN';
      btnSrtn.classList.remove('btn-secondary');
      btnSjf.classList.add('btn-secondary');
      algoLabel.textContent = 'Algorithm: SRTN';
    });

    form.addEventListener('submit', function(e){
      e.preventDefault();
      const pid = /** @type {HTMLInputElement} */(pidEl).value.trim();
      const burst = Number(/** @type {HTMLInputElement} */(burstEl).value);
      const arrival = Number(/** @type {HTMLInputElement} */(arrivalEl).value);

      if(!pid){ alert('PID is required'); return; }
      if(!isFinite(burst) || burst <= 0){ alert('Burst time must be a positive number'); return; }
      if(!isFinite(arrival) || arrival < 0){ alert('Arrival time must be zero or positive'); return; }
      if(processes.some(p => p.pid === pid)){
        alert('PID must be unique');
        return;
      }

      processes.push({ pid, burst, arrival });
      renderProcesses();
      /** @type {HTMLInputElement} */(pidEl).value = '';
      /** @type {HTMLInputElement} */(burstEl).value = '';
      /** @type {HTMLInputElement} */(arrivalEl).value = '';
    });

    clearBtn.addEventListener('click', function(){
      processes = [];
      renderProcesses();
      renderResults({ blocks: [], ticks: [], metrics: [], avgWt: null, avgTt: null });
    });

    runBtn.addEventListener('click', function(){
      if(processes.length === 0){ alert('Add at least one process'); return; }
      const result = (algo === 'SJF') ? simulateSJF(processes) : simulateSRTN(processes);
      renderResults(result);
    });

    function renderProcesses(){
      tableBody.innerHTML = '';
      processes
        .sort((a,b) => a.arrival - b.arrival || a.pid.localeCompare(b.pid))
        .forEach(function(proc, idx){
          const tr = document.createElement('tr');
          tr.innerHTML = '<td>'+escapeHtml(proc.pid)+'</td>'+
                         '<td>'+proc.burst+'</td>'+
                         '<td>'+proc.arrival+'</td>'+
                         '<td><button class="btn btn-outline small" data-index="'+idx+'">Remove</button></td>';
          tableBody.appendChild(tr);
        });
      // Bind remove buttons
      tableBody.querySelectorAll('button[data-index]').forEach(function(btn){
        btn.addEventListener('click', function(){
          const index = Number(btn.getAttribute('data-index'));
          processes.splice(index, 1);
          renderProcesses();
        });
      });
    }

    function renderResults(result){
      // Gantt blocks
      gantt.innerHTML = '';
      const scale = 28; // px per time unit
      result.blocks.forEach(function(block, i){
        const div = document.createElement('div');
        div.className = 'block block-'+(i%10);
        div.style.minWidth = Math.max(28, block.duration * scale) + 'px';
        div.style.height = '36px';
        div.textContent = block.pid === null ? 'Idle' : block.pid;
        gantt.appendChild(div);
      });

      // Metrics table
      metricsBody.innerHTML = '';
      result.metrics.forEach(function(m){
        const tr = document.createElement('tr');
        tr.innerHTML = '<td>'+escapeHtml(m.pid)+'</td>'+
                       '<td>'+m.waiting+'</td>'+
                       '<td>'+m.turnaround+'</td>';
        metricsBody.appendChild(tr);
      });
      avgWtEl.textContent = result.avgWt == null ? '-' : result.avgWt.toFixed(2);
      avgTtEl.textContent = result.avgTt == null ? '-' : result.avgTt.toFixed(2);
    }
  }

  // Algorithms
  /**
   * @param {{pid:string, burst:number, arrival:number}[]} input
   */
  function simulateSJF(input){
    const procs = input.map(p => ({...p})).sort((a,b)=>a.arrival-b.arrival);
    const n = procs.length;
    let time = 0;
    /** @type {{pid:string|null, start:number, end:number}[]} */
    const segments = [];
    /** @type {Record<string,{start:number, completion:number, waiting:number, turnaround:number}>} */
    const stats = {};
    const completed = new Set();

    while(completed.size < n){
      const available = procs.filter(p => p.arrival <= time && !completed.has(p.pid));
      if(available.length === 0){
        // idle until next arrival
        const nextArrival = procs.find(p => !completed.has(p.pid) && p.arrival > time);
        const idleEnd = nextArrival ? nextArrival.arrival : time+1;
        pushSegment(segments, null, time, idleEnd);
        time = idleEnd;
        continue;
      }
      available.sort((a,b)=>a.burst - b.burst || a.arrival - b.arrival);
      const p = available[0];
      const start = time;
      const end = start + p.burst;
      pushSegment(segments, p.pid, start, end);
      time = end;
      completed.add(p.pid);
      const turnaround = end - p.arrival;
      const waiting = turnaround - p.burst;
      stats[p.pid] = { start, completion: end, waiting, turnaround };
    }

    const metrics = Object.keys(stats).sort().map(pid => ({ pid, waiting: stats[pid].waiting, turnaround: stats[pid].turnaround }));
    const avgWt = metrics.reduce((s,m)=>s+m.waiting,0)/metrics.length;
    const avgTt = metrics.reduce((s,m)=>s+m.turnaround,0)/metrics.length;

    const blocks = segments.map(seg => ({ pid: seg.pid, duration: seg.end - seg.start }));
    return { blocks, ticks: [], metrics, avgWt, avgTt };
  }

  /**
   * @param {{pid:string, burst:number, arrival:number}[]} input
   */
  function simulateSRTN(input){
    const procs = input.map(p => ({ pid:p.pid, arrival:p.arrival, burst:p.burst, remaining:p.burst, completion:null }));
    const n = procs.length;
    let time = Math.min(...procs.map(p=>p.arrival));
    /** @type {{pid:string|null, start:number, end:number}[]} */
    const segments = [];
    /** @type {Record<string,{waiting:number, turnaround:number}>} */
    const stats = {};

    /** @type {string|null} */
    let runningPid = null;
    let segmentStart = time;

    while(true){
      const available = procs.filter(p => p.arrival <= time && p.remaining > 0);
      if(available.length === 0){
        // if all done, break; else jump to next arrival
        if(procs.every(p => p.remaining === 0)){
          if(runningPid !== null){
            pushSegment(segments, runningPid, segmentStart, time);
          }
          break;
        }
        const nextArrivalTime = Math.min(...procs.filter(p=>p.remaining>0 && p.arrival>time).map(p=>p.arrival));
        // close any open idle/running segments
        if(runningPid !== null){
          pushSegment(segments, runningPid, segmentStart, time);
          runningPid = null;
        }
        pushSegment(segments, null, time, nextArrivalTime);
        time = nextArrivalTime;
        segmentStart = time;
        continue;
      }
      // choose with smallest remaining time; tie-breaker by arrival then pid
      available.sort((a,b)=>a.remaining - b.remaining || a.arrival - b.arrival || a.pid.localeCompare(b.pid));
      const chosen = available[0];
      if(runningPid !== chosen.pid){
        if(runningPid !== null){
          pushSegment(segments, runningPid, segmentStart, time);
        }
        runningPid = chosen.pid;
        segmentStart = time;
      }
      // run for 1 unit
      chosen.remaining -= 1;
      time += 1;
      if(chosen.remaining === 0){
        chosen.completion = time;
      }
    }

    // compute stats
    procs.forEach(function(p){
      const turnaround = (p.completion||0) - p.arrival;
      const waiting = turnaround - p.burst;
      stats[p.pid] = { waiting, turnaround };
    });

    const metrics = Object.keys(stats).sort().map(pid => ({ pid, waiting: stats[pid].waiting, turnaround: stats[pid].turnaround }));
    const avgWt = metrics.reduce((s,m)=>s+m.waiting,0)/metrics.length;
    const avgTt = metrics.reduce((s,m)=>s+m.turnaround,0)/metrics.length;

    // merge adjacent segments of same pid for cleaner blocks
    const merged = [];
    for(let i=0;i<segments.length;i++){
      const seg = segments[i];
      if(merged.length && merged[merged.length-1].pid === seg.pid){
        merged[merged.length-1].end = seg.end;
      } else {
        merged.push({ ...seg });
      }
    }
    const blocks = merged.map(seg => ({ pid: seg.pid, duration: seg.end - seg.start }));
    return { blocks, ticks: [], metrics, avgWt, avgTt };
  }

  // Helpers
  function pushSegment(segments, pid, start, end){
    if(end <= start) return;
    segments.push({ pid, start, end });
  }
  function escapeHtml(s){
    return s.replace(/[&<>"]+/g, function(c){
      return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c] || c;
    });
  }
})();
