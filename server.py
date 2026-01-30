import cv2
import time
import json
import numpy as np
from flask import Flask, Response, jsonify
from flask_cors import CORS
from flask_sock import Sock
from ultralytics import YOLO
from intelligence_engine import IntelligenceEngine

app = Flask(__name__)
CORS(app)
sock = Sock(app)
clients = []

# --- Configuration ---
def load_config():
    try:
        with open('config.json', 'r') as f:
            return json.load(f)
    except FileNotFoundError:
        print("config.json not found, using defaults.")
        return {}

config = load_config()
VIDEO_SOURCE = config.get('video_source', 1) # Default to 1
MODEL_PATH = config.get('model_path', 'yolov8n.pt')
RESTRICTED_ZONE_X_RATIO = config.get('restricted_zone_ratio', 0.7)

BASE_LAT = 12.9716
BASE_LON = 77.5946
LAT_SCALE = 0.001
LON_SCALE = 0.001

# Global State
engine = None
model = None
cap = None
tracker_state = {}

def pixel_to_latlon(x, y, width, height):
    rel_x = x / width
    rel_y = y / height
    lat = BASE_LAT + (rel_y * LAT_SCALE)
    lon = BASE_LON + (rel_x * LON_SCALE)
    return lat, lon

def determine_zone(x, width):
    if x / width > RESTRICTED_ZONE_X_RATIO:
        return "restricted"
    return "public"

def initialize_resources():
    global engine, model, cap
    print("Initializing Intelligence Engine...")
    engine = IntelligenceEngine(window_size_seconds=1) # Faster updates for WebSocket
    
    print(f"Loading YOLO model: {MODEL_PATH}...")
    model = YOLO(MODEL_PATH)
    
    print(f"Opening video source: {VIDEO_SOURCE}...")
    cap = cv2.VideoCapture(VIDEO_SOURCE)
    if not cap.isOpened():
        print(f"Failed to open source {VIDEO_SOURCE}, trying index 0...")
        cap = cv2.VideoCapture(0)
    
    if not cap.isOpened():
        print("CRITICAL: Could not open any video source.")

def broadcast(message):
    to_remove = []
    for ws in clients:
        try:
            ws.send(json.dumps(message))
        except:
            to_remove.append(ws)
    for ws in to_remove:
        clients.remove(ws)

@sock.route('/ws')
def ws(ws):
    clients.append(ws)
    print("Client connected")
    try:
        while True:
            data = ws.receive() # Keep connection alive, listen for commands if any
            # Optional: Handle commands from UI
    except:
        pass
    finally:
        if ws in clients:
            clients.remove(ws)
        print("Client disconnected")

def generate_frames():
    global cap, tracker_state
    
    if cap is None or not cap.isOpened():
        initialize_resources()

    while True:
        success, frame = cap.read()
        if not success:
            print("Failed to grab frame. Re-initializing camera...")
            cap.release()
            time.sleep(1)
            cap = cv2.VideoCapture(VIDEO_SOURCE)
            continue
            
        frame_width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        frame_height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        current_ts = time.time()
        
        # --- Military HUD Visuals ---
        # Darken edges for vignette effect (simulated with rectangles)
        cv2.rectangle(frame, (0, 0), (frame_width, 40), (0, 0, 0), -1) # Top Bar
        cv2.rectangle(frame, (0, frame_height-30), (frame_width, frame_height), (0, 0, 0), -1) # Bottom Bar
        
        # Header Text
        cv2.putText(frame, "MILITARY INTELLIGENCE COMMAND // LIVE FEED", (20, 25), cv2.FONT_HERSHEY_PLAIN, 1.2, (0, 255, 0), 1)
        cv2.putText(frame, f"CAM-{VIDEO_SOURCE} | {time.strftime('%H:%M:%S')} | SECURE", (frame_width - 250, 25), cv2.FONT_HERSHEY_PLAIN, 1.2, (0, 255, 0), 1)

        # Run YOLO Tracking
        results = model.track(frame, persist=True, classes=[0], verbose=False)

        # Draw Restricted Zone Line
        zone_line_x = int(frame_width * RESTRICTED_ZONE_X_RATIO)
        
        # Semi-transparent overlay for restricted zone
        overlay = frame.copy()
        cv2.rectangle(overlay, (zone_line_x, 0), (frame_width, frame_height), (0, 0, 50), -1)
        cv2.addWeighted(overlay, 0.3, frame, 0.7, 0, frame)
        
        cv2.line(frame, (zone_line_x, 0), (zone_line_x, frame_height), (0, 0, 255), 2)
        cv2.putText(frame, "RESTRICTED AREA", (zone_line_x + 10, frame_height - 50), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 0, 255), 2)

        if results and results[0].boxes and results[0].boxes.id is not None:
            boxes = results[0].boxes.xywh.cpu().numpy()
            track_ids = results[0].boxes.id.int().cpu().numpy()
            confs = results[0].boxes.conf.cpu().numpy()

            for box, track_id, conf in zip(boxes, track_ids, confs):
                x, y, w, h = box
                entity_id = f"person_{track_id}"
                
                lat, lon = pixel_to_latlon(x, y, frame_width, frame_height)
                zone = determine_zone(x, frame_width)
                
                speed = 0.0
                if entity_id in tracker_state:
                    prev_x, prev_y, prev_t = tracker_state[entity_id]
                    dist_pixels = np.sqrt((x - prev_x)**2 + (y - prev_y)**2)
                    time_diff = current_ts - prev_t
                    if time_diff > 0:
                        speed = dist_pixels / time_diff
                        speed = min(speed / 100.0, 10.0)
                
                tracker_state[entity_id] = (x, y, current_ts)

                suspicion_score = 0.1
                if zone == "restricted":
                    suspicion_score = 0.6
                    if speed < 0.2:
                        suspicion_score += 0.2
                
                record = {
                    "entity_id": entity_id,
                    "timestamp": current_ts,
                    "location": {"zone": zone, "lat": lat, "lon": lon},
                    "metrics": {"speed": float(speed), "loitering_time": 0, "direction": 0, "group_size": 1},
                    "activity_confidence": {"suspicious": float(suspicion_score), "normal": 1.0 - float(suspicion_score)}
                }

                result = engine.process_stream(record)
                
                # Broadcast result via WebSocket
                if result:
                    broadcast(result)
                
                # --- Visuals: Immediate Threat Detection ---
                label_text, label_color, box_color = engine.detect_immediate_threat(record)
                
                # Draw Bounding Box (Corners only for "Tactical" look?) - Keeping rect for now
                x1, y1 = int(x - w/2), int(y - h/2)
                x2, y2 = int(x + w/2), int(y + h/2)
                
                # Dynamic Box
                cv2.rectangle(frame, (x1, y1), (x2, y2), box_color, 2)
                
                # Label Background
                label_size = cv2.getTextSize(f"[{label_text}]", cv2.FONT_HERSHEY_PLAIN, 1, 1)[0]
                cv2.rectangle(frame, (x1, y1 - 20), (x1 + label_size[0] + 10, y1), box_color, -1)
                
                # Label Text
                cv2.putText(frame, f"[{label_text}] {track_id}", (x1 + 5, y1 - 5), cv2.FONT_HERSHEY_PLAIN, 1, (255, 255, 255), 1)
                
                # Additional Stats near box
                stats = f"SPD: {speed:.1f} | CONF: {suspicion_score:.2f}"
                cv2.putText(frame, stats, (x1, y2 + 15), cv2.FONT_HERSHEY_PLAIN, 0.8, (200, 200, 200), 1)

        ret, buffer = cv2.imencode('.jpg', frame)
        frame_bytes = buffer.tobytes()
        yield (b'--frame\r\n'
               b'Content-Type: image/jpeg\r\n\r\n' + frame_bytes + b'\r\n')

@app.route('/video_feed')
def video_feed():
    return Response(generate_frames(), mimetype='multipart/x-mixed-replace; boundary=frame')

@app.route('/current_mode', methods=['GET'])
def get_current_mode():
    return jsonify({"mode": "video"})

@app.route('/switch_mode/<mode>', methods=['POST'])
def switch_mode(mode):
    return jsonify({"status": "success", "message": f"Switched to {mode}"})

@app.route('/upload_video', methods=['POST'])
def upload_video():
    return jsonify({"status": "success", "message": "Upload simulated"})

if __name__ == '__main__':
    initialize_resources()
    app.run(host='0.0.0.0', port=8000, debug=False) # Debug=False to avoid reloader initializing strict resources twice
