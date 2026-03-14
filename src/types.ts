export interface AuditLog {
  id: number;
  timestamp: string;
  event_type: string;
  camera_id: string;
  vin: string;
  result: string;
  details: string;
}

export interface ROI {
  id?: number;
  camera_id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  params: any;
}

export interface CameraStatus {
  id: string;
  status: 'online' | 'offline' | 'inspecting';
  lastVin?: string;
  lastResult?: 'OK' | 'NOK';
}

export interface TriggerEvent {
  source: string;
  type: string;
  vin?: string;
  timestamp: string;
}
