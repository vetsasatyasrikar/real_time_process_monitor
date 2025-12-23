const DEFAULT_REFRESH = 3000
let REFRESH_MS = DEFAULT_REFRESH
let pollTimer = null

// chart history (keep last 40 samples)
const MAX_HISTORY = 40
const cpuHistory = []
const memHistory = []
const labels = []

let latestProcesses = []

function initCharts(){
  // prepare canvas grid for both charts
  drawChartGrid('cpuChart')
  drawChartGrid('memChart')
}

function drawChartGrid(id){
  const c = document.getElementById(id)
  if(!c) return
  const ctx = c.getContext('2d')
  const w = c.width = c.clientWidth
  const h = c.height = c.clientHeight
  ctx.clearRect(0,0,w,h)
  // subtle background
  ctx.fillStyle = 'rgba(0,0,0,0)'
  ctx.fillRect(0,0,w,h)
  // faint horizontal grid lines
  ctx.strokeStyle = 'rgba(255,255,255,0.03)'
  ctx.lineWidth = 1
  for(let i=1;i<=4;i++){
    const y = Math.round(i*(h/5))
    ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(w,y); ctx.stroke()
  }
}

function redrawLine(id, dataArray, color){
  const c = document.getElementById(id)
  if(!c) return
  const ctx = c.getContext('2d')
  const w = c.width = c.clientWidth
  const h = c.height = c.clientHeight
  ctx.clearRect(0,0,w,h)
  drawChartGrid(id)
  if(!dataArray.length) return
  const maxY = 100
  const stepX = w / Math.max(1, (MAX_HISTORY-1))
  ctx.beginPath()
  ctx.moveTo(0, h - (dataArray[0]/maxY)*h)
  for(let i=1;i<dataArray.length;i++){
    const x = i * stepX
    const y = h - (dataArray[i]/maxY)*h
    ctx.lineTo(x,y)
  }
  ctx.strokeStyle = color
  ctx.lineWidth = 2
  ctx.stroke()
  // fill area
  ctx.lineTo(w, h)
  ctx.lineTo(0, h)
  ctx.closePath()
  ctx.fillStyle = color.replace('rgb','rgba').replace(')',',0.06)')
  try{ ctx.fill() }catch(e){}
}

async function fetchData(){
  try{
    const res = await fetch('/api/processes')
    if(!res.ok) throw new Error('Network')
    const data = await res.json()
    latestProcesses = data.processes || []
    updateSummary(data.summary)
    applyFiltersAndRender()
  }catch(e){
    console.error('Failed to fetch', e)
  }
}

function startPolling(){
  if(pollTimer) clearInterval(pollTimer)
  pollTimer = setInterval(fetchData, REFRESH_MS)
}

function pushHistory(cpu, mem){
  const t = new Date().toLocaleTimeString()
  if(labels.length >= MAX_HISTORY){ labels.shift(); cpuHistory.shift(); memHistory.shift() }
  labels.push(t); cpuHistory.push(cpu); memHistory.push(mem)
  redrawLine('cpuChart', cpuHistory, 'rgb(0,240,255)')
  redrawLine('memChart', memHistory, 'rgb(155,255,0)')
}

function updateSummary(summary){
  const cpu = Math.min(Math.round(summary.total_cpu_percent || 0), 100)
  const mem = Math.min(Math.round(summary.total_memory_percent || 0), 100)
  document.getElementById('cpuPercent').innerText = cpu
  document.getElementById('memPercent').innerText = mem
  document.getElementById('procCount').innerText = summary.total_processes || 0
  const cpuBar = document.getElementById('cpuBar')
  const memBar = document.getElementById('memBar')
  if(cpuBar) cpuBar.style.width = cpu + '%'
  if(memBar) memBar.style.width = mem + '%'
  pushHistory(cpu, mem)
}

function applyFiltersAndRender(){
  const q = (document.getElementById('searchBox').value || '').toLowerCase().trim()
  const sortBy = document.getElementById('sortBy').value
  let procs = latestProcesses.slice()
  if(q){
    procs = procs.filter(p => (p.name||'').toLowerCase().includes(q) || String(p.pid).includes(q))
  }
  if(sortBy === 'cpu') procs.sort((a,b)=>b.cpu_percent - a.cpu_percent)
  else if(sortBy === 'memory') procs.sort((a,b)=>b.memory_percent - a.memory_percent)
  else if(sortBy === 'pid') procs.sort((a,b)=>a.pid - b.pid)
  else if(sortBy === 'name') procs.sort((a,b)=>(a.name||'').localeCompare(b.name||''))
  updateTable(procs)
}

function updateTable(processes){
  const tbody = document.querySelector('#procTable tbody')
  tbody.innerHTML = ''
  for(const p of processes){
    const tr = document.createElement('tr')
    tr.dataset.pid = p.pid
    tr.innerHTML = `
      <td>${p.pid}</td>
      <td>${escapeHtml(p.name)}</td>
      <td>${p.status}</td>
      <td>${p.cpu_percent}</td>
      <td>${p.memory_percent}</td>
    `
    // visual hints for high resource usage
    if(p.cpu_percent >= 70) tr.classList.add('high-cpu')
    if(p.memory_percent >= 70) tr.classList.add('high-mem')
    if(p.is_idle) tr.classList.add('idle-row')
    tr.addEventListener('click', ()=>openProcessModal(p.pid))
    tbody.appendChild(tr)
  }
}

function escapeHtml(s){ if(!s) return ''
  return s.replace(/[&<>"']/g, function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"}[c]}) }

// Modal actions
function openProcessModal(pid){
  const p = latestProcesses.find(x=>x.pid==pid)
  if(!p) return
  document.getElementById('procModal').setAttribute('aria-hidden','false')
  document.getElementById('modalTitle').innerText = `PID ${p.pid} — ${p.name}`
  document.getElementById('modalBody').innerText = JSON.stringify(p, null, 2)
  document.getElementById('modalMsg').innerText = ''
  const termBtn = document.getElementById('terminateBtn')
  termBtn.onclick = ()=>terminateProc(p.pid)
}

function closeModal(){ document.getElementById('procModal').setAttribute('aria-hidden','true') }

async function terminateProc(pid){
  const btn = document.getElementById('terminateBtn')
  btn.disabled = true
  btn.innerText = 'Terminating...'
  try{
    const res = await fetch('/api/terminate', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pid,confirm:true})})
    const data = await res.json()
    if(res.ok){ document.getElementById('modalMsg').innerText = 'Terminated (server accepted)'; fetchData() }
    else{ document.getElementById('modalMsg').innerText = data.error || 'Failed'; }
  }catch(e){ document.getElementById('modalMsg').innerText = 'Network error' }
  btn.disabled = false; btn.innerText = 'Terminate'
}

// wire up UI
document.addEventListener('DOMContentLoaded', ()=>{
  initCharts()
  fetchData()
  startPolling()
  document.getElementById('searchBox').addEventListener('input', applyFiltersAndRender)
  document.getElementById('sortBy').addEventListener('change', applyFiltersAndRender)
  document.getElementById('manualRefresh').addEventListener('click', fetchData)
  document.getElementById('refreshInterval').addEventListener('change', (e)=>{
    REFRESH_MS = parseInt(e.target.value,10) || DEFAULT_REFRESH
    startPolling()
  })
  document.getElementById('modalClose').addEventListener('click', closeModal)
  document.getElementById('modalRefresh').addEventListener('click', ()=>{
    const pid = document.getElementById('modalTitle').innerText.split(' ')[1]
    closeModal(); setTimeout(fetchData, 200)
  })
})

// no flashy animations — UI remains responsive and accessible
