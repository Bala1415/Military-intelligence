import cv2
import time
import json
import numpy as np
from ultralytics import YOLO
from intelligence_engine import IntelligenceEngine

# --- Configuration ---
def load_config():
    try:
        with open('config.json', 'r') as f:
            return json.load(f)
    except FileNotFoundError:
        print("config.json not found, using defaults.")
        return {}

config = load_config()
VIDEO_SOURCE = config.get('video_source', 1)
# VIDEO_SOURCE = "path/to/video.mp4" 
MODEL_PATH = config.get('model_path', 'yolov8n.pt')
CONF_THRESHOLD = config.get('conf_threshold', 0.3)
RESTRICTED_ZONE_X_RATIO = config.get('restricted_zone_ratio', 0.6)

# Base Geolocation for relative mapping
BASE_LAT = 12.9716
BASE_LON = 77.5946
LAT_SCALE = 0.001 # Approx scale for screen height
LON_SCALE = 0.001 # Approx scale for screen width

def pixel_to_latlon(x, y, width, height):
    """
    Map screen pixels to relative Lat/Lon.
    x, y: Top-left origin
    """
    rel_x = x / width
    rel_y = y / height
    
    lat = BASE_LAT + (rel_y * LAT_SCALE)
    lon = BASE_LON + (rel_x * LON_SCALE)
    
    return lat, lon

def determine_zone(x, width):
    """
    Simple zoning logic: Right side of screen is 'restricted'
    """
    if x / width > RESTRICTED_ZONE_X_RATIO:
        return "restricted"
    return "public"

def main():
    print("Initializing Intelligence Engine...")
    engine = IntelligenceEngine(window_size_seconds=3) # Faster window for real-time feel

    print(f"Loading YOLO model: {MODEL_PATH}...")
    model = YOLO(MODEL_PATH)

    print(f"Opening video source: {VIDEO_SOURCE}...")
    cap = cv2.VideoCapture(VIDEO_SOURCE)

    if not cap.isOpened():
        print("Error: Could not open video source.")
        return

    # Get video properties
    frame_width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    frame_height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    
    print(f"Video Resolution: {frame_width}x{frame_height}")

    # Track entity history for speed calculation (Mocking some parts if needed)
    # The IntelligenceEngine tracks history, but we need instantaneous speed for input.
    # We'll use a simple dict {id: (prev_x, prev_y, prev_time)}
    tracker_state = {} 

    frame_count = 0
    start_time = time.time()
    
    current_threat_level = "NORMAL"
    current_threat_score = 0.0
    current_reasoning = []

    try:
        while True:
            ret, frame = cap.read()
            if not ret:
                break
            
            current_ts = time.time()
            frame_count += 1

            # Run YOLO Tracking
            # persist=True is crucial for ID tracking across frames
            results = model.track(frame, persist=True, classes=[0], verbose=False) # classes=[0] for Person only

            # Draw Restricted Zone Line
            zone_line_x = int(frame_width * RESTRICTED_ZONE_X_RATIO)
            cv2.line(frame, (zone_line_x, 0), (zone_line_x, frame_height), (0, 0, 255), 2)
            cv2.putText(frame, "Restricted Zone", (zone_line_x + 10, 50), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 0, 255), 2)

            detected_detected = False
            
            if results and results[0].boxes and results[0].boxes.id is not None:
                boxes = results[0].boxes.xywh.cpu().numpy()
                track_ids = results[0].boxes.id.int().cpu().numpy()
                confs = results[0].boxes.conf.cpu().numpy()
                
                detected_detected = True

                for box, track_id, conf in zip(boxes, track_ids, confs):
                    x, y, w, h = box
                    entity_id = f"person_{track_id}"
                    
                    # Coordinate Mapping
                    lat, lon = pixel_to_latlon(x, y, frame_width, frame_height)
                    zone = determine_zone(x, frame_width)
                    
                    # Speed Calculation
                    speed = 0.0
                    if entity_id in tracker_state:
                        prev_x, prev_y, prev_t = tracker_state[entity_id]
                        dist_pixels = np.sqrt((x - prev_x)**2 + (y - prev_y)**2)
                        time_diff = current_ts - prev_t
                        if time_diff > 0:
                            speed = dist_pixels / time_diff # Pixels per second
                            # Normalize speed to something meaningful (e.g., 0-10)
                            speed = min(speed / 100.0, 10.0) 
                    
                    tracker_state[entity_id] = (x, y, current_ts)

                    # Suspicion Heuristic
                    # Base suspicion on Zone
                    suspicion_score = 0.1 # Base baseline
                    if zone == "restricted":
                        suspicion_score = 0.6 # Immediate jump if in restricted
                        if speed < 0.2: # Loitering/Still in restricted
                            suspicion_score += 0.2
                    
                    record = {
                        "entity_id": entity_id,
                        "timestamp": current_ts,
                        "location": {
                            "zone": zone,
                            "lat": lat,
                            "lon": lon
                        },
                        "metrics": {
                            "speed": float(speed),
                            "loitering_time": 0, # Engine handles duration
                            "direction": 0, # Simplified
                            "group_size": 1
                        },
                        "activity_confidence": {
                            "suspicious": float(suspicion_score),
                            "normal": 1.0 - float(suspicion_score)
                        }
                    }

                    # Feed to Engine
                    result = engine.process_stream(record)
                    
                    # Update Visualization State if Engine returns a window result
                    if result:
                        current_threat_level = result['threat_level']
                        current_threat_score = result['threat_score']
                        current_reasoning = result['reasoning']
                        
                        # Export for UI (optional, keeping existing logic)
                        try:
                            import os
                            os.makedirs('ui/data', exist_ok=True)
                            with open('ui/data/graph.json', 'w') as f:
                                json.dump(result['graph'], f)
                            with open('ui/data/status.json', 'w') as f:
                                json.dump({
                                    "time_window": result['time_window'],
                                    "threat_level": current_threat_level,
                                    "threat_score": current_threat_score,
                                    "reasoning": current_reasoning
                                }, f)
                        except:
                            pass

                    # Draw Bounding Box
                    x1, y1 = int(x - w/2), int(y - h/2)
                    x2, y2 = int(x + w/2), int(y + h/2)
                    
                    color = (0, 255, 0) if zone == "public" else (0, 0, 255)
                    cv2.rectangle(frame, (x1, y1), (x2, y2), color, 2)
                    label = f"ID:{track_id} {conf:.2f} S:{suspicion_score:.2f}"
                    cv2.putText(frame, label, (x1, y1 - 10), cv2.FONT_HERSHEY_SIMPLEX, 0.5, color, 2)

            else:
                 # Process empty frame to keep engine clock ticking if needed? 
                 # Actually engine only process records. If no detection, no records.
                 pass
            
            # --- Dashboard Overlay ---
            # Draw Threat Level on Top
            overlay_color = (0, 255, 0) # Green
            if current_threat_level == "WATCH": overlay_color = (0, 255, 255) # Yellow
            elif current_threat_level == "SUSPICIOUS": overlay_color = (0, 165, 255) # Orange
            elif current_threat_level == "CRITICAL": overlay_color = (0, 0, 255) # Red

            cv2.rectangle(frame, (0, 0), (frame_width, 80), (0,0,0), -1)
            cv2.putText(frame, f"Threat Level: {current_threat_level} ({current_threat_score:.2f})", 
                        (20, 40), cv2.FONT_HERSHEY_SIMPLEX, 1, overlay_color, 2)
            
            if current_reasoning:
                cv2.putText(frame, f"Reason: {current_reasoning[0]}", (20, 70), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (200, 200, 200), 1)

            cv2.imshow("Intelligence Graph Engine - Live Feed", frame)

            if cv2.waitKey(1) & 0xFF == ord('q'):
                break
            
            # Slow down loop slightly if needed to match engine window size? 
            # No, process as fast as possible. Engine handles windowing by time.

    except KeyboardInterrupt:
        print("Stopping...")
    finally:
        cap.release()
        cv2.destroyAllWindows()
        print("Done.")

if __name__ == "__main__":
    main()
