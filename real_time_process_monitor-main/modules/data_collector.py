"""
Data Collection Module
- Responsible for interacting with the OS via psutil
- Exposes functions to list processes and safely terminate (optional)
"""
import psutil

def get_process_list():
    """Return a list of process info dicts.
    Each dict contains: pid, name, status, cpu_percent, memory_percent, username, create_time
    """
    procs = []
    # number of logical CPUs used to normalize per-process percent
    logical_cpus = psutil.cpu_count(logical=True) or 1

    # iterate safely and gather metrics; we use non-blocking per-process cpu_percent
    for p in psutil.process_iter(['pid', 'name', 'status', 'username', 'create_time']):
        try:
            info = p.info
            pid = info.get('pid')
            name = (info.get('name') or '<unknown>').strip()

            # Some OS report an Idle/System process (e.g., PID 0 on Windows). We label it
            is_idle = False
            if pid == 0 or name.lower() in ('system idle process', 'idle'):
                is_idle = True

            # non-blocking per-process cpu percent (may be 0 on first call)
            raw_cpu = p.cpu_percent(interval=None)
            # Normalize by logical CPU count so values don't exceed 100%
            cpu_norm = 0.0 if is_idle else min(100.0, float(raw_cpu) / float(logical_cpus))

            mem = 0.0
            try:
                mem = p.memory_percent()
            except (psutil.AccessDenied, psutil.NoSuchProcess):
                mem = 0.0

            procs.append({
                'pid': pid,
                'name': name,
                'status': info.get('status'),
                'cpu_percent': round(cpu_norm, 2),
                'memory_percent': round(mem, 2),
                'username': info.get('username'),
                'create_time': info.get('create_time'),
                'is_idle': is_idle
            })
        except (psutil.NoSuchProcess, psutil.AccessDenied):
            # skip processes that disappear or are not accessible
            continue
        except Exception:
            continue
    return procs

def terminate_process(pid: int) -> bool:
    """Attempt to terminate a process. Returns True if succeeded.
    Caller must ensure this is used safely (UI confirmation).
    """
    try:
        p = psutil.Process(pid)
        p.terminate()
        gone, alive = psutil.wait_procs([p], timeout=3)
        return len(alive) == 0
    except (psutil.NoSuchProcess, psutil.AccessDenied):
        return False
    except Exception:
        return False
