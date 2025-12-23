"""
Processing & Analysis Module
- Functions to sort/filter processes and produce summary metrics
"""
from typing import List, Dict

def top_n(processes: List[Dict], n: int = 50) -> List[Dict]:
    """Return top-n processes sorted by CPU then memory (descending)."""
    procs = sorted(processes, key=lambda p: (p.get('cpu_percent', 0), p.get('memory_percent', 0)), reverse=True)
    return procs[:n]

def summarize(processes: List[Dict]) -> Dict:
    """Return summary stats: total processes, total_cpu (approx), total_memory (approx)"""
    import psutil

    # total processes (exclude explicit 'idle' if present)
    total = len([p for p in processes if not p.get('is_idle')])

    # For a reliable total CPU% use psutil's system-wide CPU measurement (0-100)
    try:
        system_cpu = round(psutil.cpu_percent(interval=0.1), 2)
    except Exception:
        system_cpu = round(psutil.cpu_percent(interval=None), 2)

    # For memory, use system virtual memory percent for accuracy
    try:
        vm = psutil.virtual_memory()
        system_mem = round(vm.percent, 2)
    except Exception:
        system_mem = round(sum(p.get('memory_percent', 0) for p in processes), 2)

    running = sum(1 for p in processes if p.get('status') == 'running')
    return {
        'total_processes': total,
        'total_cpu_percent': system_cpu,
        'total_memory_percent': system_mem,
        'running_processes': running
    }
