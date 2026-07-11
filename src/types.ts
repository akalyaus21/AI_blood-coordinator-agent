export enum BloodGroup {
  A_POS = "A+",
  A_NEG = "A-",
  B_POS = "B+",
  B_NEG = "B-",
  AB_POS = "AB+",
  AB_NEG = "AB-",
  O_POS = "O+",
  O_NEG = "O-"
}

export interface Donor {
  id: string;
  name: string;
  age: number;
  gender: string;
  bloodGroup: BloodGroup;
  phone: string;
  email: string;
  password?: string; // Hashed password
  createdAt?: string;
  updatedAt?: string;
  role?: "donor";
  city: string;
  location: string;
  lastDonationDate: string; // YYYY-MM-DD
  healthStatus: string; // "Healthy" | "On Medication" | "Underweight" | etc.
  availability: boolean;
  latitude: number;
  longitude: number;
}

export interface Hospital {
  id: string;
  hospitalName: string;
  address: string;
  city: string;
  location: string;
  contactPerson: string;
  email: string;
  password?: string; // Hashed password
  createdAt?: string;
  updatedAt?: string;
  role?: "hospital";
  phone: string;
  latitude: number;
  longitude: number;
}

export interface BloodRequest {
  id: string;
  hospitalId: string;
  hospitalName: string;
  patientName: string;
  bloodGroup: BloodGroup;
  unitsRequired: number;
  emergencyLevel: "Normal" | "Critical" | "Emergency";
  location: string;
  city?: string;
  requiredBefore: string; // ISO string or date
  status: "Pending" | "Matching" | "Matched" | "Completed";
  createdAt: string;
  matchedDonors: string[]; // donorIds
  confirmedDonors: string[]; // donorIds
  notifiedDonors?: string[]; // donorIds currently notified
  declinedDonors?: string[]; // donorIds who declined
  acceptances?: {
    [donorId: string]: {
      donorName: string;
      bloodGroup: string;
      distanceKm: number;
      etaMinutes: number;
      acceptedAt: string;
      arrived?: boolean;
    };
  };
}

export interface Campaign {
  id: string;
  title: string;
  description: string;
  location: string;
  city: string;
  date: string;
  organizedBy: string;
  donorsRegistered: number;
}

export interface Notification {
  id: string;
  role: "admin" | "hospital" | "donor";
  targetId: string; // donorId, hospitalId, or "all" or "admin"
  title: string;
  message: string;
  type: "emergency" | "match" | "acceptance" | "confirmation" | "campaign" | "general";
  createdAt: string;
  isRead: boolean;
}

export interface AgentLog {
  agentName: "Master Agent" | "Blood Matching Agent" | "Availability Agent" | "Distance Agent" | "Priority Agent" | "Notification Agent";
  timestamp: string;
  message: string;
  status: "info" | "success" | "warning" | "error" | "process";
}

export interface CoordinationResult {
  requestId: string;
  logs: AgentLog[];
  matches: Array<{
    donorId: string;
    donorName: string;
    bloodGroup: BloodGroup;
    distanceKm: number;
    compatibilityScore: number; // 0-100
    rank: number;
    reasoning: string;
  }>;
  priorityLevel: "Normal" | "High" | "Critical";
  assignedTimeline: string;
}

export interface ChatMessage {
  id: string;
  sender: "user" | "ai";
  text: string;
  timestamp: string;
}
