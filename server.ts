import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import { db, isCompatible, getDistanceKm } from "./server-db";
import { Donor, Hospital, BloodRequest, Campaign, Notification, AgentLog, BloodGroup } from "./src/types";

// Load environment variables
dotenv.config();

// Initialize Express
const app = express();
app.use(express.json());

const PORT = 3000;

// Lazy initialize Gemini AI client
let ai: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!ai) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey && apiKey !== "MY_GEMINI_API_KEY") {
      ai = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });
    }
  }
  return ai;
}

// Helper to retry transient GenAI / Gemini calls with exponential backoff
async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  retries = 3,
  delayMs = 1000,
  backoffFactor = 2
): Promise<T> {
  try {
    return await fn();
  } catch (error: any) {
    if (retries <= 0) {
      throw error;
    }
    const errorMessage = error?.message || String(error);
    const statusCode = error?.status || error?.code || 0;
    
    const isTransient = 
      statusCode === 503 || 
      statusCode === 429 || 
      errorMessage.includes("503") || 
      errorMessage.includes("429") ||
      errorMessage.includes("UNAVAILABLE") ||
      errorMessage.includes("high demand") ||
      errorMessage.includes("fetch failed") ||
      errorMessage.includes("rate limit") ||
      errorMessage.includes("socket hang up");
      
    if (!isTransient) {
      throw error;
    }
    
    const cleanMsg = errorMessage.replace(/[\r\n]/g, " ").slice(0, 120);
    console.log(`[Transient Retry] Gemini call attempt failed: ${cleanMsg}. Retrying in ${delayMs}ms... (${retries} retries left)`);
    await new Promise((resolve) => setTimeout(resolve, delayMs));
    return retryWithBackoff(fn, retries - 1, delayMs * backoffFactor, backoffFactor);
  }
}

// Helper to log steps
function createAgentLog(
  agentName: AgentLog["agentName"],
  message: string,
  status: AgentLog["status"] = "info"
): AgentLog {
  return {
    agentName,
    timestamp: new Date().toISOString(),
    message,
    status
  };
}

// AI Coordination Function (Multi-Agent System)
async function runMultiAgentCoordination(requestId: string): Promise<{
  logs: AgentLog[];
  matches: any[];
  priorityLevel: string;
  assignedTimeline: string;
}> {
  const request = db.requests.find((r) => r.id === requestId);
  if (!request) {
    throw new Error("Request not found");
  }

  const logs: AgentLog[] = [];
  logs.push(createAgentLog("Master Agent", `Emergency Match Protocol initiated for request ${request.id} (${request.bloodGroup} needed).`, "process"));

  // 1. Priority Agent Analysis
  logs.push(createAgentLog("Priority Agent", `Analyzing urgency factors for Patient: "${request.patientName}" at Location: "${request.location}". Emergency Level: ${request.emergencyLevel}.`, "info"));
  let priorityLevel = "Normal";
  let assignedTimeline = "Response requested within 24 hours.";

  if (request.emergencyLevel === "Critical") {
    priorityLevel = "High";
    assignedTimeline = "Urgent response required within 4-6 hours.";
    logs.push(createAgentLog("Priority Agent", `Emergency Level is CRITICAL. Priority upgraded to HIGH. Timeline assigned: 4-6 hours.`, "warning"));
  } else if (request.emergencyLevel === "Emergency") {
    priorityLevel = "Critical";
    assignedTimeline = "CRITICAL: Immediate dispatch required. Response needed within 1 hour.";
    logs.push(createAgentLog("Priority Agent", `Emergency Level is IMMEDIATE EMERGENCY! Priority escalated to CRITICAL. Timeline assigned: < 1 hour.`, "error"));
  } else {
    logs.push(createAgentLog("Priority Agent", `Emergency Level is Normal. Priority set to NORMAL. Timeline: 24 hours.`, "success"));
  }

  // 2. Blood Matching Agent
  logs.push(createAgentLog("Blood Matching Agent", `Scanning entire registered donor pool for compatible blood groups for recipient type ${request.bloodGroup}...`, "info"));
  
  const programCompatibleDonors = db.donors.filter((d) => isCompatible(d.bloodGroup, request.bloodGroup));
  logs.push(createAgentLog("Blood Matching Agent", `Compatibility scan complete. Found ${programCompatibleDonors.length} blood-compatible donors out of ${db.donors.length} registered.`, "success"));

  // 3. Availability Agent
  logs.push(createAgentLog("Availability Agent", `Verifying age, health status, and safe donation interval eligibility (>56 days since last donation) for ${programCompatibleDonors.length} matching donors...`, "info"));
  
  const eligibleDonors: Donor[] = [];
  const today = new Date();

  for (const donor of programCompatibleDonors) {
    // Check general availability toggle
    if (!donor.availability) {
      logs.push(createAgentLog("Availability Agent", `Donor "${donor.name}" (${donor.bloodGroup}) excluded: Availability toggle set to offline.`, "warning"));
      continue;
    }

    // Check health status
    if (donor.healthStatus.toLowerCase() !== "healthy") {
      logs.push(createAgentLog("Availability Agent", `Donor "${donor.name}" excluded: Health alert - "${donor.healthStatus}".`, "warning"));
      continue;
    }

    // Check age eligibility (18-65 standard)
    if (donor.age < 18 || donor.age > 65) {
      logs.push(createAgentLog("Availability Agent", `Donor "${donor.name}" excluded: Age (${donor.age}) outside safe donor window.`, "warning"));
      continue;
    }

    // Check last donation interval (56 days)
    const lastDonDate = new Date(donor.lastDonationDate);
    const diffTime = Math.abs(today.getTime() - lastDonDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 56) {
      logs.push(createAgentLog("Availability Agent", `Donor "${donor.name}" excluded: Recent donation (${diffDays} days ago). Safe interval is 56 days. Eligible in ${56 - diffDays} days.`, "warning"));
      continue;
    }

    eligibleDonors.push(donor);
    logs.push(createAgentLog("Availability Agent", `Donor "${donor.name}" (${donor.bloodGroup}) passed all health, age, and interval checks. Verified ELIGIBLE.`, "success"));
  }

  logs.push(createAgentLog("Availability Agent", `Eligibility assessment complete. ${eligibleDonors.length} out of ${programCompatibleDonors.length} donors are fully eligible.`, "info"));

  // 4. Distance Proximity Agent
  logs.push(createAgentLog("Distance Agent", `Calculating coordinates & Geodistance from donor locations to patient hospital location "${request.location}"...`, "info"));
  
  // Find hospital coordinates
  const hospital = db.hospitals.find((h) => h.hospitalName === request.hospitalName) || db.hospitals[0];
  const donorDistances = eligibleDonors.map((donor) => {
    const distanceKm = getDistanceKm(donor.latitude, donor.longitude, hospital.latitude, hospital.longitude);
    return {
      donor,
      distanceKm
    };
  });

  // Sort by distance
  donorDistances.sort((a, b) => a.distanceKm - b.distanceKm);
  donorDistances.forEach(({ donor, distanceKm }) => {
    logs.push(createAgentLog("Distance Agent", `Proximity check: "${donor.name}" is ${distanceKm} km away from "${hospital.hospitalName}" (${donor.location} → ${hospital.location}).`, "info"));
  });

  // 5. Orchestrate Gemini AI if available for final ranking and narrative reasoning
  let rankedMatches: any[] = [];
  const gemini = getGeminiClient();

  if (gemini) {
    try {
      logs.push(createAgentLog("Master Agent", `Contacting Google Gemini AI to synthesize clinical factors, proximity, and formulate optimized donor ranking...`, "process"));
      
      const prompt = `
        You are the Master AI Agent of our Intelligent Emergency Blood Matching System.
        We have an urgent blood request that we need to match:
        Request details:
        - Hospital: ${request.hospitalName}
        - Required Blood Group: ${request.bloodGroup}
        - Units Needed: ${request.unitsRequired}
        - Urgency Level: ${request.emergencyLevel} (Priority assigned: ${priorityLevel})
        - Patient Name: ${request.patientName}
        
        We have filtered and verified the following eligible, healthy, and compatible donors:
        ${JSON.stringify(donorDistances.map(d => ({
          id: d.donor.id,
          name: d.donor.name,
          bloodGroup: d.donor.bloodGroup,
          distanceKm: d.distanceKm,
          location: d.donor.location,
          age: d.donor.age,
          gender: d.donor.gender,
          lastDonationDate: d.donor.lastDonationDate
        })))}

        Your tasks:
        1. Formulate a final ranked recommendation list (top matches). 
        2. Assign a compatibility score (0-100) combining blood compatibility (exact matches should score higher than alternate compatible groups like O- for A+), and distance (closer is better).
        3. Write a natural language professional clinical reasoning for why each donor is ranked there.
        4. Draft the SMS push notification message that the Notification Agent should send.
        
        Return ONLY a JSON response matching this schema:
        {
          "matches": [
            {
              "donorId": "string",
              "donorName": "string",
              "bloodGroup": "string",
              "distanceKm": number,
              "compatibilityScore": number,
              "rank": number,
              "reasoning": "Clinical & logistics justification...",
              "smsTemplate": "string"
            }
          ]
        }
      `;

      let response;
      try {
        response = await retryWithBackoff(() =>
          gemini.models.generateContent({
            model: "gemini-3.5-flash",
            contents: prompt,
            config: {
              responseMimeType: "application/json",
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  matches: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        donorId: { type: Type.STRING },
                        donorName: { type: Type.STRING },
                        bloodGroup: { type: Type.STRING },
                        distanceKm: { type: Type.NUMBER },
                        compatibilityScore: { type: Type.NUMBER },
                        rank: { type: Type.INTEGER },
                        reasoning: { type: Type.STRING },
                        smsTemplate: { type: Type.STRING }
                      },
                      required: ["donorId", "donorName", "bloodGroup", "distanceKm", "compatibilityScore", "rank", "reasoning", "smsTemplate"]
                    }
                  }
                },
                required: ["matches"]
              }
            }
          })
        );
      } catch (firstModelError: any) {
        logs.push(createAgentLog("Master Agent", `Primary Gemini model (gemini-3.5-flash) is experiencing high demand. Seamlessly falling back to high-availability secondary model (gemini-3.1-flash-lite)...`, "warning"));
        const modelErrorMsg = firstModelError?.message || String(firstModelError);
        console.log(`[Model Fallback] Primary model (3.5-flash) was busy (${modelErrorMsg.slice(0, 100)}). Trying fallback (3.1-flash-lite)...`);
        response = await retryWithBackoff(() =>
          gemini.models.generateContent({
            model: "gemini-3.1-flash-lite",
            contents: prompt,
            config: {
              responseMimeType: "application/json",
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  matches: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        donorId: { type: Type.STRING },
                        donorName: { type: Type.STRING },
                        bloodGroup: { type: Type.STRING },
                        distanceKm: { type: Type.NUMBER },
                        compatibilityScore: { type: Type.NUMBER },
                        rank: { type: Type.INTEGER },
                        reasoning: { type: Type.STRING },
                        smsTemplate: { type: Type.STRING }
                      },
                      required: ["donorId", "donorName", "bloodGroup", "distanceKm", "compatibilityScore", "rank", "reasoning", "smsTemplate"]
                    }
                  }
                },
                required: ["matches"]
              }
            }
          })
        );
      }

      const result = JSON.parse(response.text.trim());
      rankedMatches = result.matches;
      logs.push(createAgentLog("Master Agent", `Gemini AI successfully completed multi-criteria synthesis and formulated an optimal matching strategy.`, "success"));
    } catch (error: any) {
      const errorMsg = error?.message || String(error);
      console.log(`[Heuristic Fallback] Gemini coordination fell back to robust deterministic matching: ${errorMsg.slice(0, 100)}`);
      logs.push(createAgentLog("Master Agent", `Gemini AI call failed, initiating high-speed deterministic matching fallback engine.`, "warning"));
      rankedMatches = [];
    }
  }

  // Fallback programmatic ranking if Gemini is offline or fails
  if (rankedMatches.length === 0) {
    rankedMatches = donorDistances.map(({ donor, distanceKm }, index) => {
      // Calculate a compatibility score out of 100
      let score = 100;
      // Deduct for distance (10 points per km, max 40 deduction)
      score -= Math.min(distanceKm * 10, 40);
      // Perfect blood group match? (e.g. O+ to O+ is perfect, O- to O+ is compatible but deduct 10 points to preserve universal O- if possible)
      if (donor.bloodGroup !== request.bloodGroup) {
        score -= 15;
      }
      
      return {
        donorId: donor.id,
        donorName: donor.name,
        bloodGroup: donor.bloodGroup,
        distanceKm: distanceKm,
        compatibilityScore: Math.round(score),
        rank: index + 1,
        reasoning: `${donor.name} is a ${donor.bloodGroup} donor located in ${donor.location} (${distanceKm} km away). Fully verified healthy and eligible. Recommended due to high proximity and group compatibility.`,
        smsTemplate: `Urgent! Blood Request at ${request.hospitalName} for ${request.bloodGroup} blood. You are a matching donor 1.2km away. Reply ACCEPT to volunteer.`
      };
    });
    logs.push(createAgentLog("Master Agent", `Deterministic ranking engine completed. Rank list created.`, "success"));
  }

  // 6. Notification Agent
  logs.push(createAgentLog("Notification Agent", `Preparing alert templates for top ${rankedMatches.length} matching donors...`, "info"));
  
  // Actually dispatch notifications in the DB!
  rankedMatches.slice(0, 3).forEach((match) => {
    const matchedDonor = db.donors.find((d) => d.id === match.donorId);
    if (matchedDonor) {
      db.notifications.push({
        id: `notif-auto-${Date.now()}-${match.donorId}`,
        role: "donor",
        targetId: match.donorId,
        title: "🚨 EMERGENCY Blood Matching Alert",
        message: `You are matched for an urgent blood request of type ${request.bloodGroup} at ${request.hospitalName}. Distance is ${match.distanceKm} km. Please review and accept now!`,
        type: "emergency",
        createdAt: new Date().toISOString(),
        isRead: false
      });
      logs.push(createAgentLog("Notification Agent", `Emergency matched notification dispatched to donor "${match.donorName}" (${match.bloodGroup}) via SMS and Web-Push.`, "success"));
    }
  });

  // Notify hospital that matching is done
  db.notifications.push({
    id: `notif-auto-hosp-${Date.now()}`,
    role: "hospital",
    targetId: request.hospitalId,
    title: "Blood Request Matched Successfully",
    message: `Our Multi-Agent system has found ${rankedMatches.length} eligible matching donors for patient ${request.patientName}. Urgent invitations sent.`,
    type: "match",
    createdAt: new Date().toISOString(),
    isRead: false
  });
  logs.push(createAgentLog("Notification Agent", `Matching summary sent to hospital dashboard for immediate action.`, "success"));

  // Update Request Status in DB
  request.status = rankedMatches.length > 0 ? "Matched" : "Pending";
  request.matchedDonors = rankedMatches.map((m) => m.donorId);
  request.notifiedDonors = rankedMatches.slice(0, 3).map((m) => m.donorId);
  request.declinedDonors = [];

  logs.push(createAgentLog("Master Agent", `Multi-Agent coordination cycle successfully completed. All operations synchronized.`, "success"));

  return {
    logs,
    matches: rankedMatches,
    priorityLevel,
    assignedTimeline
  };
}

// ==========================================
// REST API ENDPOINTS
// ==========================================

import crypto from "crypto";

function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password).digest("hex");
}

// Authenticate / Login
app.post("/api/auth/login", (req, res) => {
  const { email, password, role } = req.body;

  if (!email || !password) {
    return res.status(400).json({ success: false, message: "Please provide email and password" });
  }

  if (role === "admin") {
    const isEmailOk = (email.toLowerCase() === "admin@bloodconnect.ai" || email.toLowerCase() === "admin@example.com" || email.toLowerCase() === "akalyaus@gmail.com");
    if (isEmailOk) {
      if (password === "password123") {
        return res.json({
          success: true,
          user: { id: "admin", name: "Coordinator Admin", email: email, role: "admin" }
        });
      } else {
        return res.status(401).json({ success: false, message: "Invalid email or password" });
      }
    }
    return res.status(404).json({ success: false, message: "Account not found" });
  }

  if (role === "hospital") {
    const hosp = db.hospitals.find((h) => h.email.toLowerCase() === email.toLowerCase());
    if (!hosp) {
      return res.status(404).json({ success: false, message: "Account not found" });
    }
    
    const hashed = hashPassword(password);
    if (hosp.password === hashed) {
      return res.json({
        success: true,
        user: { ...hosp, role: "hospital" }
      });
    }
    return res.status(401).json({ success: false, message: "Invalid email or password" });
  }

  if (role === "donor") {
    const donor = db.donors.find((d) => d.email.toLowerCase() === email.toLowerCase());
    if (!donor) {
      return res.status(404).json({ success: false, message: "Account not found" });
    }

    const hashed = hashPassword(password);
    if (donor.password === hashed) {
      return res.json({
        success: true,
        user: { ...donor, role: "donor" }
      });
    }
    return res.status(401).json({ success: false, message: "Invalid email or password" });
  }

  return res.status(400).json({ success: false, message: "Invalid user role specified" });
});

// Register Donor
app.post("/api/auth/register-donor", (req, res) => {
  const { name, age, gender, bloodGroup, phone, email, password, city, location, lastDonationDate, healthStatus, availability, latitude, longitude } = req.body;

  // Validate non-empty fields
  if (!name || !age || !gender || !bloodGroup || !phone || !email || !password || !city || !location) {
    return res.status(400).json({ success: false, message: "All fields are required" });
  }

  // Validate password length
  if (password.length < 8) {
    return res.status(400).json({ success: false, message: "Password must be at least 8 characters" });
  }

  // Validate email uniqueness
  const exists = db.donors.some((d) => d.email.toLowerCase() === email.toLowerCase()) || db.hospitals.some((h) => h.email.toLowerCase() === email.toLowerCase());
  if (exists) {
    return res.status(400).json({ success: false, message: "Email is already registered" });
  }

  const newDonor: Donor = {
    id: `donor-${Date.now()}`,
    name,
    age: parseInt(age),
    gender,
    bloodGroup: bloodGroup as BloodGroup,
    phone,
    email,
    password: hashPassword(password),
    role: "donor",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    city,
    location,
    lastDonationDate: lastDonationDate || new Date().toISOString().split('T')[0],
    healthStatus: healthStatus || "Healthy",
    availability: availability !== undefined ? availability : true,
    latitude: typeof latitude === "number" ? latitude : 13.0827, // Default to Chennai center if missing
    longitude: typeof longitude === "number" ? longitude : 80.2707
  };

  db.donors.push(newDonor);

  // Notify admin
  db.notifications.push({
    id: `notif-reg-${Date.now()}`,
    role: "admin",
    targetId: "admin",
    title: "New Donor Registered",
    message: `${newDonor.name} (${newDonor.bloodGroup}) registered from ${newDonor.location}, ${newDonor.city}.`,
    type: "general",
    createdAt: new Date().toISOString(),
    isRead: false
  });

  res.json({ success: true, user: { ...newDonor, role: "donor" } });
});

// Register Hospital
app.post("/api/auth/register-hospital", (req, res) => {
  const { hospitalName, address, city, location, contactPerson, email, phone, password, latitude, longitude } = req.body;

  // Validate non-empty fields
  if (!hospitalName || !address || !city || !location || !contactPerson || !email || !phone || !password) {
    return res.status(400).json({ success: false, message: "All fields are required" });
  }

  // Validate password length
  if (password.length < 8) {
    return res.status(400).json({ success: false, message: "Password must be at least 8 characters" });
  }

  const exists = db.hospitals.some((h) => h.email.toLowerCase() === email.toLowerCase()) || db.donors.some((d) => d.email.toLowerCase() === email.toLowerCase());
  if (exists) {
    return res.status(400).json({ success: false, message: "Hospital email already registered" });
  }

  const newHospital: Hospital = {
    id: `hosp-${Date.now()}`,
    hospitalName,
    address,
    city,
    location,
    contactPerson,
    email,
    phone,
    password: hashPassword(password),
    role: "hospital",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    latitude: typeof latitude === "number" ? latitude : 13.0827,
    longitude: typeof longitude === "number" ? longitude : 80.2707
  };

  db.hospitals.push(newHospital);

  // Notify admin
  db.notifications.push({
    id: `notif-hosp-reg-${Date.now()}`,
    role: "admin",
    targetId: "admin",
    title: "New Hospital Registered",
    message: `${newHospital.hospitalName} registered in ${newHospital.location}.`,
    type: "general",
    createdAt: new Date().toISOString(),
    isRead: false
  });

  res.json({ success: true, user: { ...newHospital, role: "hospital" } });
});

// Get Database State
app.get("/api/db/state", (req, res) => {
  res.json({
    donors: db.donors,
    hospitals: db.hospitals,
    requests: db.requests,
    campaigns: db.campaigns,
    notifications: db.notifications
  });
});

// Create Blood Request (Hospital)
app.post("/api/requests/create", async (req, res) => {
  const { hospitalId, patientName, bloodGroup, unitsRequired, emergencyLevel, location, requiredBefore } = req.body;

  const hospital = db.hospitals.find((h) => h.id === hospitalId);
  if (!hospital) {
    return res.status(404).json({ success: false, message: "Hospital not found" });
  }

  const newRequest: BloodRequest = {
    id: `req-${Date.now()}`,
    hospitalId,
    hospitalName: hospital.hospitalName,
    patientName,
    bloodGroup: bloodGroup as BloodGroup,
    unitsRequired: parseInt(unitsRequired),
    emergencyLevel,
    location: location || hospital.location,
    requiredBefore: requiredBefore || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    status: "Pending",
    createdAt: new Date().toISOString(),
    matchedDonors: [],
    confirmedDonors: []
  };

  db.requests.unshift(newRequest);

  // Trigger Multi-Agent AI coordination
  try {
    const coordination = await runMultiAgentCoordination(newRequest.id);
    res.json({
      success: true,
      request: newRequest,
      coordination
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get coordination report manually
app.post("/api/requests/coordinate", async (req, res) => {
  const { requestId } = req.body;
  try {
    const coordination = await runMultiAgentCoordination(requestId);
    res.json({ success: true, coordination });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Donor Accepts Blood Request
app.post("/api/requests/accept", (req, res) => {
  const { requestId, donorId } = req.body;

  const request = db.requests.find((r) => r.id === requestId);
  const donor = db.donors.find((d) => d.id === donorId);

  if (!request || !donor) {
    return res.status(404).json({ success: false, message: "Request or Donor not found" });
  }

  if (!request.confirmedDonors.includes(donorId)) {
    request.confirmedDonors.push(donorId);
    request.status = "Matched"; // Transition status
  }

  if (!request.acceptances) {
    request.acceptances = {};
  }

  // Calculate distance & ETA (average 40 km/h)
  const hospital = db.hospitals.find((h) => h.id === request.hospitalId) || db.hospitals[0];
  const distanceKm = getDistanceKm(donor.latitude, donor.longitude, hospital.latitude, hospital.longitude);
  const etaMinutes = Math.max(5, Math.round(distanceKm * 2.5 + 5));

  request.acceptances[donorId] = {
    donorName: donor.name,
    bloodGroup: donor.bloodGroup,
    distanceKm: parseFloat(distanceKm.toFixed(1)),
    etaMinutes: etaMinutes,
    acceptedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  };

  // Notify hospital
  db.notifications.push({
    id: `notif-acc-${Date.now()}`,
    role: "hospital",
    targetId: request.hospitalId,
    title: "✅ Blood Request Accepted",
    message: `Donor ${donor.name} (${donor.bloodGroup}) has accepted the emergency request for patient ${request.patientName}. They are heading to your location.`,
    type: "acceptance",
    createdAt: new Date().toISOString(),
    isRead: false
  });

  // Notify admin
  db.notifications.push({
    id: `notif-acc-adm-${Date.now()}`,
    role: "admin",
    targetId: "admin",
    title: "Donor Dispatched",
    message: `${donor.name} has agreed to donate ${donor.bloodGroup} at ${request.hospitalName} for ${request.patientName}.`,
    type: "acceptance",
    createdAt: new Date().toISOString(),
    isRead: false
  });

  res.json({ success: true, request });
});

// Donor Declines Blood Request
app.post("/api/requests/decline", (req, res) => {
  const { requestId, donorId } = req.body;

  const request = db.requests.find((r) => r.id === requestId);
  const donor = db.donors.find((d) => d.id === donorId);

  if (!request || !donor) {
    return res.status(404).json({ success: false, message: "Request or Donor not found" });
  }

  if (!request.declinedDonors) {
    request.declinedDonors = [];
  }
  if (!request.notifiedDonors) {
    request.notifiedDonors = request.matchedDonors.slice(0, 3);
  }

  if (!request.declinedDonors.includes(donorId)) {
    request.declinedDonors.push(donorId);
  }

  // Notify admin
  db.notifications.push({
    id: `notif-dec-adm-${Date.now()}`,
    role: "admin",
    targetId: "admin",
    title: "Donor Declined Match",
    message: `${donor.name} has declined the emergency request for patient ${request.patientName} at ${request.hospitalName}.`,
    type: "general",
    createdAt: new Date().toISOString(),
    isRead: false
  });

  // Check if all currently notified donors have declined
  const allNotifiedDeclined = request.notifiedDonors.every(id => request.declinedDonors?.includes(id));
  
  if (allNotifiedDeclined) {
    // Find the next ranked donor in request.matchedDonors who hasn't been notified or declined
    const nextDonorId = request.matchedDonors.find(id => 
      !request.notifiedDonors?.includes(id) && 
      !request.declinedDonors?.includes(id)
    );

    if (nextDonorId) {
      const nextDonor = db.donors.find(d => d.id === nextDonorId);
      if (nextDonor) {
        request.notifiedDonors.push(nextDonorId);
        
        // Dispatch notification
        db.notifications.push({
          id: `notif-auto-next-${Date.now()}-${nextDonorId}`,
          role: "donor",
          targetId: nextDonorId,
          title: "🚨 EMERGENCY Blood Matching Alert (Escalated)",
          message: `You are matched for an urgent blood request of type ${request.bloodGroup} at ${request.hospitalName}. Please review and accept now!`,
          type: "emergency",
          createdAt: new Date().toISOString(),
          isRead: false
        });

        // Notify hospital about the escalation
        db.notifications.push({
          id: `notif-auto-esc-${Date.now()}`,
          role: "hospital",
          targetId: request.hospitalId,
          title: "Escalating Match Notification",
          message: `Prioritized donors declined. Our Master Agent has automatically escalated and notified next ranked donor: ${nextDonor.name}.`,
          type: "match",
          createdAt: new Date().toISOString(),
          isRead: false
        });
      }
    } else {
      // No compatible/eligible donors left
      db.notifications.push({
        id: `notif-no-donors-${Date.now()}`,
        role: "hospital",
        targetId: request.hospitalId,
        title: "⚠️ All Matching Donors Exhausted",
        message: `All matched compatible donors declined the emergency request for patient ${request.patientName}. Please contact admin or broaden blood search.`,
        type: "general",
        createdAt: new Date().toISOString(),
        isRead: false
      });
    }
  }

  res.json({ success: true, request });
});

// Confirm Donor Arrival at Hospital
app.post("/api/requests/arrive", (req, res) => {
  const { requestId, donorId } = req.body;

  const request = db.requests.find((r) => r.id === requestId);
  const donor = db.donors.find((d) => d.id === donorId);

  if (!request || !donor) {
    return res.status(404).json({ success: false, message: "Request or Donor not found" });
  }

  if (!request.acceptances) {
    request.acceptances = {};
  }

  if (!request.acceptances[donorId]) {
    request.acceptances[donorId] = {
      donorName: donor.name,
      bloodGroup: donor.bloodGroup,
      distanceKm: 0,
      etaMinutes: 0,
      acceptedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    };
  }

  request.acceptances[donorId].arrived = true;

  db.notifications.push({
    id: `notif-arr-${Date.now()}`,
    role: "hospital",
    targetId: request.hospitalId,
    title: "📍 Donor Arrived",
    message: `Donor ${donor.name} (${donor.bloodGroup}) has arrived at your facility for patient ${request.patientName}.`,
    type: "confirmation",
    createdAt: new Date().toISOString(),
    isRead: false
  });

  db.notifications.push({
    id: `notif-arr-adm-${Date.now()}`,
    role: "admin",
    targetId: "admin",
    title: "Donor Arrived",
    message: `Donor ${donor.name} has arrived at ${request.hospitalName} for patient ${request.patientName}.`,
    type: "confirmation",
    createdAt: new Date().toISOString(),
    isRead: false
  });

  res.json({ success: true, request });
});

// Complete Donation Drive/Request
app.post("/api/requests/complete", (req, res) => {
  const { requestId } = req.body;

  const request = db.requests.find((r) => r.id === requestId);
  if (!request) {
    return res.status(404).json({ success: false, message: "Request not found" });
  }

  request.status = "Completed";

  // Update donor last donation date to today & make unavailable
  request.confirmedDonors.forEach((donorId) => {
    const donor = db.donors.find((d) => d.id === donorId);
    if (donor) {
      donor.lastDonationDate = new Date().toISOString().split("T")[0];
      donor.availability = false; // Unavailable until safe interval (56 days) complete
      
      // Notify donor
      db.notifications.push({
        id: `notif-comp-dnr-${Date.now()}-${donorId}`,
        role: "donor",
        targetId: donorId,
        title: "❤️ Donation Drive Completed",
        message: `Thank you, ${donor.name}! Your donation of type ${donor.bloodGroup} at ${request.hospitalName} has been successfully registered. You saved a life today!`,
        type: "confirmation",
        createdAt: new Date().toISOString(),
        isRead: false
      });
    }
  });

  // Notify hospital
  db.notifications.push({
    id: `notif-comp-hosp-${Date.now()}`,
    role: "hospital",
    targetId: request.hospitalId,
    title: "Emergency Donation Completed",
    message: `Emergency request for patient ${request.patientName} has been fully completed. Blood inventory updated. Thank you for using AI Blood Donation Coordinator!`,
    type: "confirmation",
    createdAt: new Date().toISOString(),
    isRead: false
  });

  res.json({ success: true, request });
});

// Create Campaigns
app.post("/api/campaigns/create", (req, res) => {
  const { title, description, location, city, date, organizedBy } = req.body;

  const newCampaign: Campaign = {
    id: `camp-${Date.now()}`,
    title,
    description,
    location,
    city: city || "Seattle",
    date,
    organizedBy,
    donorsRegistered: 0
  };

  db.campaigns.unshift(newCampaign);

  // Send campaign broadcast notification to all donors of that city
  db.donors.forEach((donor) => {
    if (donor.city.toLowerCase() === (city || "Seattle").toLowerCase()) {
      db.notifications.push({
        id: `notif-camp-${Date.now()}-${donor.id}`,
        role: "donor",
        targetId: donor.id,
        title: "🎉 New Blood Donation Campaign Near You",
        message: `${title} organized by ${organizedBy} is happening on ${date} at ${location}. Register now to volunteer!`,
        type: "campaign",
        createdAt: new Date().toISOString(),
        isRead: false
      });
    }
  });

  res.json({ success: true, campaign: newCampaign });
});

// Register Donor for Campaign
app.post("/api/campaigns/register", (req, res) => {
  const { campaignId, donorId } = req.body;

  const campaign = db.campaigns.find((c) => c.id === campaignId);
  const donor = db.donors.find((d) => d.id === donorId);

  if (!campaign || !donor) {
    return res.status(404).json({ success: false, message: "Campaign or Donor not found" });
  }

  campaign.donorsRegistered += 1;

  db.notifications.push({
    id: `notif-camp-reg-${Date.now()}`,
    role: "donor",
    targetId: donorId,
    title: "Campaign Registration Confirmed",
    message: `You are registered for "${campaign.title}" on ${campaign.date} at ${campaign.location}. Thank you!`,
    type: "confirmation",
    createdAt: new Date().toISOString(),
    isRead: false
  });

  res.json({ success: true, campaign });
});

// Update Donor Profile & Availability
app.post("/api/donors/update", (req, res) => {
  const { donorId, availability, healthStatus } = req.body;
  const donor = db.donors.find((d) => d.id === donorId);
  if (!donor) {
    return res.status(404).json({ success: false, message: "Donor not found" });
  }

  if (availability !== undefined) donor.availability = availability;
  if (healthStatus !== undefined) donor.healthStatus = healthStatus;

  res.json({ success: true, donor });
});

// Read notifications
app.post("/api/notifications/read", (req, res) => {
  const { targetId, role } = req.body;
  db.notifications.forEach((notif) => {
    if (notif.role === role && (notif.targetId === targetId || notif.targetId === "all" || (role === "admin" && notif.targetId === "admin"))) {
      notif.isRead = true;
    }
  });
  res.json({ success: true });
});

// ==========================================
// AI CHAT ASSISTANT HANDLER
// ==========================================
app.post("/api/agent/chat", async (req, res) => {
  const { role, userId, messages } = req.body;

  const gemini = getGeminiClient();
  const lastUserMessage = messages[messages.length - 1]?.text || "";

  // Prepare DB context string
  const stats = {
    totalDonors: db.donors.length,
    activeRequests: db.requests.filter(r => r.status !== "Completed").length,
    completedDonations: db.requests.filter(r => r.status === "Completed").length,
    totalHospitals: db.hospitals.length,
    availableCamps: db.campaigns.length
  };

  let identityContext = "";
  if (role === "hospital") {
    const hosp = db.hospitals.find(h => h.id === userId);
    identityContext = hosp 
      ? `You are talking to Dr. ${hosp.contactPerson} from "${hosp.hospitalName}" (${hosp.location}).`
      : `You are talking to a Hospital representative.`;
  } else if (role === "donor") {
    const dnr = db.donors.find(d => d.id === userId);
    identityContext = dnr
      ? `You are talking to donor "${dnr.name}" (Blood group: ${dnr.bloodGroup}, Location: ${dnr.location}, Availability: ${dnr.availability ? "Available" : "Offline"}, Last Donation: ${dnr.lastDonationDate}, Health status: ${dnr.healthStatus}).`
      : `You are talking to a Donor registered on our platform.`;
  } else {
    identityContext = "You are talking to the Administrative Coordinator.";
  }

  const systemInstruction = `
    You are the "AI Blood Donation Coordinator Agent" – an intelligent emergency blood matching system coordinator built with Gemini.
    Your mission is to intelligently advise hospitals, donors, and admins, utilizing the actual state of our blood donation database.
    
    Current Database Statistics:
    - Registered Donors: ${stats.totalDonors}
    - Active (Pending/Matched) Emergency Requests: ${stats.activeRequests}
    - Completed Life-Saving Donations: ${stats.completedDonations}
    - Registered Hospitals: ${stats.totalHospitals}
    - Active Donation Campaigns: ${stats.availableCamps}

    Our Registry Details (Ground Truth Context):
    Donors Pool: ${JSON.stringify(db.donors.map(d => ({ name: d.name, bloodGroup: d.bloodGroup, city: d.city, location: d.location, availability: d.availability, eligible: d.healthStatus === "Healthy" && (new Date().getTime() - new Date(d.lastDonationDate).getTime()) / (1000*60*60*24) >= 56 })))}
    Emergency Requests: ${JSON.stringify(db.requests.map(r => ({ hospital: r.hospitalName, patient: r.patientName, blood: r.bloodGroup, status: r.status, level: r.emergencyLevel })))}
    Campaigns: ${JSON.stringify(db.campaigns.map(c => ({ title: c.title, date: c.date, location: c.location })))}

    User Session:
    ${identityContext}

    Guidelines:
    1. Be highly empathetic, professional, clear, and clinical.
    2. Reference actual registered donors, request queues, and blood groups in our database if applicable.
    3. If a donor asks when they can donate again, compute it. Safe waiting interval is 56 days. If their lastDonationDate is less than 56 days ago, explain how many days remain!
    4. If a hospital requests compatible matches, outline which blood groups are compatible (e.g. O- can donate to anyone, A+ can receive A+, A-, O+, O-, etc.) and identify actual matching available donors in Tamil Nadu/Chennai from the list!
    5. Keep answers action-oriented. Avoid flowery preamble, focus strictly on blood logistics and coordination.
  `;

  if (gemini) {
    try {
      let response;
      try {
        // Create Chat session with primary model
        const chat = gemini.chats.create({
          model: "gemini-3.5-flash",
          config: {
            systemInstruction: systemInstruction,
            temperature: 0.7
          }
        });

        // A simple loop works, but for single-turn or simple messaging we can just compile messages
        response = await retryWithBackoff(() =>
          chat.sendMessage({
            message: lastUserMessage
          })
        );
      } catch (firstChatError: any) {
        const chatErrorMsg = firstChatError?.message || String(firstChatError);
        console.log(`[Chat Fallback] Primary chat model was busy (${chatErrorMsg.slice(0, 100)}). Trying fallback (3.1-flash-lite)...`);
        // Create Chat session with secondary high-availability model
        const fallbackChat = gemini.chats.create({
          model: "gemini-3.1-flash-lite",
          config: {
            systemInstruction: systemInstruction,
            temperature: 0.7
          }
        });

        response = await retryWithBackoff(() =>
          fallbackChat.sendMessage({
            message: lastUserMessage
          })
        );
      }

      return res.json({
        success: true,
        text: response.text
      });
    } catch (error: any) {
      const errorMsg = error?.message || String(error);
      console.log(`[Chat Fallback] Chat fell back to programmatic advisor: ${errorMsg.slice(0, 100)}`);
      return res.json({
        success: true,
        text: `I apologize, our advanced coordinator core is under high load. I can programmatically assist you. There are currently ${stats.totalDonors} registered donors and ${stats.activeRequests} pending emergency requests in the system. How else can I help organize your donation needs?`
      });
    }
  }

  // Programmatic fallback response if Gemini not configured
  let fallbackReply = `Hello, as the AI Blood Donation Coordinator, I am operating in local diagnostic mode. `;
  if (role === "donor") {
    fallbackReply += `You are registered as a donor with blood group. There are currently ${stats.activeRequests} active emergency blood requests in Tamil Nadu. Please check your Dashboard's 'Nearby emergency requests' panel and accept to volunteer.`;
  } else if (role === "hospital") {
    fallbackReply += `Apollo Hospital, Fortis Malar, and Madras Medical College Hospital are currently active. There are ${stats.totalDonors} registered donors. To search, create a 'New Blood Request' in your dashboard, and our Multi-Agent matching system will programmatically rank and alert eligible matches instantly.`;
  } else {
    fallbackReply += `The system has ${stats.totalDonors} registered donors, ${stats.totalHospitals} hospitals, and ${stats.activeRequests} active blood requests.`;
  }

  res.json({
    success: true,
    text: fallbackReply
  });
});

// ==========================================
// VITE CLIENT MIDDLEWARE & SERVER BOOT
// ==========================================
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

 app.listen(PORT, "0.0.0.0", () => {
  console.log("🚀 AI Blood Donation Coordinator Server Started Successfully!");
  console.log(`🌐 Open in Browser: http://localhost:${PORT}`);
});
}

startServer();
