import networkx as nx
import numpy as np
from collections import deque
import time
import torch
import torch.nn as nn

class LSTMModel(nn.Module):
    def __init__(self, input_size=4, hidden_size=16, num_layers=1):
        super(LSTMModel, self).__init__()
        self.hidden_size = hidden_size
        self.num_layers = num_layers
        self.lstm = nn.LSTM(input_size, hidden_size, num_layers, batch_first=True)
        self.fc = nn.Linear(hidden_size, 1)
        self.sigmoid = nn.Sigmoid()

    def forward(self, x):
        h0 = torch.zeros(self.num_layers, x.size(0), self.hidden_size).to(x.device)
        c0 = torch.zeros(self.num_layers, x.size(0), self.hidden_size).to(x.device)
        
        out, _ = self.lstm(x, (h0, c0))
        out = self.fc(out[:, -1, :])
        return self.sigmoid(out)

class Entity:
    def __init__(self, record):
        self.id = record['entity_id']
        self.history = deque(maxlen=20) # Keep last 20 updates
        self.lstm_buffer = deque(maxlen=5) # Buffer for LSTM (sequence length 5)
        self.update(record)
    
    def update(self, record):
        self.timestamp = record['timestamp']
        self.location = record['location']
        self.metrics = record['metrics']
        self.confidence = record['activity_confidence']
        self.record = record
        
        # Prepare features for LSTM: [speed, is_restricted, lat_norm, lon_norm]
        is_restricted = 1.0 if record['location']['zone'] == 'restricted' else 0.0
        # Normalize simple relatives for demo
        feat = [
             record['metrics'].get('speed', 0.0),
             is_restricted,
             (record['location']['lat'] - 12.97) * 100, # Simple norm
             (record['location']['lon'] - 77.59) * 100
        ]
        self.lstm_buffer.append(feat)

    def add_history(self, record):
        self.history.append(record)

class TemporalGraph:
    def __init__(self, time_window_id):
        self.graph = nx.DiGraph()
        self.window_id = time_window_id
        self.graph.add_node(time_window_id, type='TimeWindow', label='Window')

    def add_entity(self, entity, lstm_threat_score=0.0):
        # Add Entity Node
        color = '#4ade80' # Green
        if lstm_threat_score > 0.5: color = '#ef4444' # Red
        elif lstm_threat_score > 0.3: color = '#facc15' # Yellow

        self.graph.add_node(entity.id, 
                            type='Entity', 
                            label=entity.id.split('_')[-1], # Short ID
                            suspicion=float(lstm_threat_score), 
                            speed=entity.metrics.get('speed', 0),
                            color=color)
        
        # Add Location Node
        loc_id = f"Zone_{entity.location['zone']}"
        self.graph.add_node(loc_id, type='Location', label=loc_id, color='#60a5fa')
        
        # Edges
        self.graph.add_edge(entity.id, loc_id, type='located_at')
        self.graph.add_edge(entity.id, self.window_id, type='observed_in')
        
        if lstm_threat_score > 0.6:
             self.graph.add_edge(entity.id, self.window_id, type='suspicious_in', weight=float(lstm_threat_score))

    def add_co_presence(self, entity1, entity2, distance):
        self.graph.add_edge(entity1.id, entity2.id, type='co_present_with', weight=distance)
        self.graph.add_edge(entity2.id, entity1.id, type='co_present_with', weight=distance)

    def get_graph_data(self):
        nodes = []
        for n, data in self.graph.nodes(data=True):
            nodes.append({
                "id": str(n),
                "type": data.get('type', 'Unknown'),
                "val": 1 + data.get('suspicion', 0) * 5, # Size based on suspicion
                "color": data.get('color', '#94a3b8'),
                "name": data.get('label', str(n))
            })

        edges = []
        for u, v, data in self.graph.edges(data=True):
            edge = {
                "source": str(u),
                "target": str(v),
                "name": data.get('type', 'related_to'),
            }
            edges.append(edge)
            
        return {"nodes": nodes, "links": edges}

class IntelligenceEngine:
    def __init__(self, window_size_seconds=1):
        self.window_size = window_size_seconds
        self.entities = {} # Global state of current entities
        self.current_window_data = []
        self.window_start_time = None
        self.window_counter = 0
        
        # LSTM Initialization
        self.lstm = LSTMModel()
        self.lstm.eval() # Inference mode

    def process_stream(self, stream_record):
        current_time = stream_record['timestamp']
        
        if self.window_start_time is None:
            self.window_start_time = current_time

        # Always update entity state immediately for tracking
        e_id = stream_record['entity_id']
        if e_id not in self.entities:
            self.entities[e_id] = Entity(stream_record)
        else:
            self.entities[e_id].update(stream_record)
        self.entities[e_id].add_history(stream_record)

        self.current_window_data.append(stream_record)

        # Check if window needs to slide (Emit graph update)
        if current_time - self.window_start_time >= self.window_size:
            result = self._finalize_window()
            self.window_start_time = current_time
            self.current_window_data = [] # Clear only window data, keep entities
            return result
        
        return None

    def _finalize_window(self):
        self.window_counter += 1
        window_id = f"W{self.window_counter}"
        graph = TemporalGraph(window_id)
        
        active_ids = {r['entity_id'] for r in self.current_window_data}
        overall_threat_level = "NORMAL"
        max_threat_score = 0.0
        reasoning = []
        
        alerts = []

        for e_id in active_ids:
            entity = self.entities[e_id]
            
            # LSTM Prediction
            lstm_score = 0.0
            if len(entity.lstm_buffer) >= 1:
                # Pad if less than 5, or just take what we have? 
                # For demo, just dup last frame if needed or run on variable length if batch_first=True handled valid logic
                # Simplified: Need fixed seq len 5 for my simple model def? 
                # Actually PyTorch LSTM handles arbitrary seq len if not batched fixed.
                
                input_seq = torch.tensor([list(entity.lstm_buffer)], dtype=torch.float32)
                with torch.no_grad():
                    lstm_score = self.lstm(input_seq).item()

            # --- Advanced Threat Scoring ---
            # 1. Repetition (Loitering/Visiting same spot)
            # Simple heuristic: How many recent historical points are close to current location?
            repetition_score = 0.0
            nearby_counts = 0
            if len(entity.history) > 5:
                for h in list(entity.history)[-10:]: # Look at last 10 points
                    d = np.sqrt((h['location']['lat'] - entity.location['lat'])**2 + (h['location']['lon'] - entity.location['lon'])**2)
                    if d < 0.0001: nearby_counts += 1
                repetition_score = min(1.0, nearby_counts / 8.0)
            
            # 2. Coordination (Co-presence)
            # Calculated in the secondary loop below, but we need it here. 
            # Let's do a quick check against other active entities
            coordination_score = 0.0
            for other_id in active_ids:
                if other_id == e_id: continue
                other = self.entities[other_id]
                d = np.sqrt((entity.location['lat'] - other.location['lat'])**2 + (entity.location['lon'] - other.location['lon'])**2)
                if d < 0.0005: # Close proximity
                    coordination_score = 1.0 # High coordination if moving together
                    break
            
            # 3. Temporal Anomaly (Unusual timing/Sudden change)
            # For demo: Use acceleration or random 'night' factor. 
            # Let's use speed variance for "Sudden change"
            temporal_score = 0.0
            speeds = [h['metrics'].get('speed', 0) for h in list(entity.history)[-5:]]
            if len(speeds) > 2:
                variance = np.var(speeds)
                if variance > 0.5: temporal_score = 0.8 # Erratic behavior
            
            # 4. Communication Silence
            # We don't have Comms data, so we simulate: 
            # If moving fast but 'silent' (randomly assigned silence factor for 'hostile' simulation)
            silence_score = 0.0
            if entity.metrics.get('speed', 0) > 0.5:
                # Mock: Predict silence based on entity ID hash or something deterministic for stability
                # Or just assume generic silence for demo purposes on high speed
                silence_score = 0.5 
            
            if entity.location['zone'] == 'restricted':
                repetition_score = max(repetition_score, 0.9) # Force high if loitering in restricted

            # --- FINAL FORMULA ---
            # Threat Score = (Repetition × 0.3) + (Coordination × 0.3) + (Time Anomaly × 0.2) + (Communication Silence × 0.2)
            calculated_threat = (repetition_score * 0.3) + \
                                (coordination_score * 0.3) + \
                                (temporal_score * 0.2) + \
                                (silence_score * 0.2)
            
            # Combine with LSTM for robustness (Max or Weighted Average?)
            # Usage implies this formula IS the score. Let's use it as the primary.
            final_threat_score = max(lstm_score, calculated_threat) 

            # Debug output for User
            if final_threat_score > 0.4:
                print(f"[THREAT ALGO] Entity:{e_id} | Rep:{repetition_score:.2f} Coor:{coordination_score:.2f} Time:{temporal_score:.2f} Sil:{silence_score:.2f} -> Tot:{calculated_threat:.2f} / Final:{final_threat_score:.2f}")

            graph.add_entity(entity, final_threat_score)
            
            if final_threat_score > max_threat_score:
                max_threat_score = final_threat_score
                
            if final_threat_score > 0.6:
                reasoning.append(f"Entity {e_id} threat: {final_threat_score:.2f} (Rep:{repetition_score:.1f} Coor:{coordination_score:.1f})")

            # Create Alert Object if Critical
            if final_threat_score > 0.65: # Lowered threshold slightly for demo sensitivity
                alerts.append({
                    "id": f"ALERT_{window_id}_{e_id}",
                    "severity": "CRITICAL" if final_threat_score > 0.8 else "WARNING",
                    "title": "Restricted Zone Intrusion" if entity.location['zone'] == 'restricted' else "Suspicious Activity",
                    "timestamp": time.strftime("%H:%M:%S"),
                    "zone": f"Zone_{entity.location['zone']}",
                    "entities": [e_id],
                    "description": f"Threat Confidence: {final_threat_score:.2f}",
                    "details": {
                        "Speed": f"{entity.metrics.get('speed', 0):.2f}",
                        "Confidence": f"{final_threat_score*100:.1f}%",
                        "Zone": entity.location['zone'],
                        "Pattern": f"R:{repetition_score:.1f} C:{coordination_score:.1f} T:{temporal_score:.1f} S:{silence_score:.1f}"
                    },
                    "lstm_probs": {
                        "repetition": repetition_score, 
                        "coordination": coordination_score,
                        "temporal": temporal_score,
                        "silence": silence_score
                    }
                })
                
        # Co-presence
        active_entities = [self.entities[eid] for eid in active_ids]
        for i in range(len(active_entities)):
             for j in range(i + 1, len(active_entities)):
                e1 = active_entities[i]
                e2 = active_entities[j]
                # Simple distance
                d = np.sqrt((e1.location['lat'] - e2.location['lat'])**2 + (e1.location['lon'] - e2.location['lon'])**2)
                if d < 0.00005: 
                    graph.add_co_presence(e1, e2, d)


        # Generate Timeline Events
        timeline = []
        for alert in alerts:
            timeline.append({
                "time": alert['timestamp'],
                "unit": alert['entities'][0] if alert['entities'] else "Unknown",
                "event": alert['title'],
                "zone": alert['zone']
            })

        # Construct final JSON for WebSocket
        # Matches App.jsx structure
        return {
            "type": "STATE_UPDATE",
            "mode": "video",
            "threat_level": overall_threat_level,
            "threat_score": max_threat_score,
            "reasoning": reasoning,
            "graph": graph.get_graph_data()['links'], # Simple Edge List for Graph.jsx
            "graph_data_full": graph.get_graph_data(),
            "alerts": alerts,
            "timeline": timeline,
            "heatmap": self._generate_heatmap(active_entities)
        }

    def _generate_heatmap(self, active_entities):
        # 10x10 Grid over the monitored area
        # BASE_LAT = 12.9716, approx range 0.001
        grid_size = 5 # Match frontend default 5x5 or upgrade frontend? Frontend is 5x5
        # Wait, Frontend Heatmap.jsx has generic mapping but defaults to 5x5. 
        # Line 23: grid-cols-5. So it expects 5 columns. I should perform 5x5 grid.
        
        # Initialize grid
        grid = np.zeros((grid_size, grid_size))
        
        for entity in active_entities:
            # Map Lat/Lon to 0-4
            rel_lat = (entity.location['lat'] - 12.9716) / 0.001
            rel_lon = (entity.location['lon'] - 77.5946) / 0.001
            
            x = int(rel_lon * grid_size)
            y = int(rel_lat * grid_size)
            
            x = max(0, min(grid_size - 1, x))
            y = max(0, min(grid_size - 1, y))
            
            score = 1.0
            if entity.confidence['suspicious'] > 0.5:
                score += entity.confidence['suspicious'] * 5
            
            grid[y][x] += score

        return grid.tolist()

    def detect_immediate_threat(self, record):
        """
        Returns (Label, Color, BoundingBoxColor) for visual overlay
        """
        zone = record['location']['zone']
        speed = record['metrics'].get('speed', 0)
        
        if zone == 'restricted':
            if speed < 0.2:
                return "LOITERING", (0, 0, 255), (0, 0, 255) # Red
            else:
                return "INTRUSION", (0, 0, 255), (0, 0, 255) # Red
        
        if speed > 2.0: # Threshold for 'running' in this norm space
            return "FAST MOVER", (0, 255, 255), (0, 255, 255) # Yellow
            
        return "SCANNING", (0, 255, 0), (0, 255, 0) # Green
