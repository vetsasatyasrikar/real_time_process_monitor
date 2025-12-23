"""
Frontend Dashboard Module (Flask)
- Serves a simple HTML dashboard
- Provides JSON API endpoints for processes and safe termination
"""
from flask import Flask, render_template, jsonify, request
from modules import data_collector, processor
import traceback

app = Flask(__name__)
# Set to True to allow terminate POSTs (student can toggle in the source)
app.config['ALLOW_TERMINATE'] = False

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/processes')
def api_processes():
    try:
        # Collect processes and compute summary. Processor uses system metrics for totals.
        procs = data_collector.get_process_list()
        summary = processor.summarize(procs)
        top = processor.top_n(procs, n=200)
        return jsonify({'processes': top, 'summary': summary})
    except Exception as e:
        traceback.print_exc()
        return jsonify({'error': 'failed to collect processes', 'details': str(e)}), 500

@app.route('/api/terminate', methods=['POST'])
def api_terminate():
    if not app.config.get('ALLOW_TERMINATE'):
        return jsonify({'error': 'Termination disabled by server config.'}), 403
    data = request.get_json() or {}
    pid = data.get('pid')
    confirm = data.get('confirm')
    if not pid or confirm is not True:
        return jsonify({'error': 'Invalid request. Provide pid and confirm=true.'}), 400
    try:
        success = data_collector.terminate_process(int(pid))
        if success:
            return jsonify({'ok': True})
        else:
            return jsonify({'error': 'Could not terminate process (insufficient permission or not found).'}), 500
    except Exception as e:
        traceback.print_exc()
        return jsonify({'error': 'exception', 'details': str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True)
