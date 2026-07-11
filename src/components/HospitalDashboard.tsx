import React, { useState } from "react";
import {
  Heart,
  PlusCircle,
  Clock,
  Compass,
  AlertTriangle,
  Users,
  Building,
  CheckCircle2,
  Sparkles,
  MapPin,
  Bot,
  Terminal,
  Activity,
  HeartPulse,
  BrainCircuit,
  BellRing,
  Phone,
  Mail,
  User,
  Navigation,
  Calendar
} from "lucide-react";
import { BloodRequest, Donor, AgentLog, BloodGroup, Hospital, Campaign, Notification } from "../types";

interface HospitalDashboardProps {
  hospitalUser: any;
  dbState: {
    donors: Donor[];
    hospitals: Hospital[];
    requests: BloodRequest[];
    campaigns: Campaign[];
    notifications: Notification[];
  };
  onRefreshDb: () => void;
  onLogout: () => void;
  onOpenAssistant: () => void;
}

export default function HospitalDashboard({
  hospitalUser,
  dbState,
  onRefreshDb,
  onLogout,
  onOpenAssistant
}: HospitalDashboardProps) {
  const [activeTab, setActiveTab] = useState<"board" | "request">("board");
  const [selectedRequest, setSelectedRequest] = useState<BloodRequest | null>(() => {
    try {
      const saved = localStorage.getItem("hospital_selected_request");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [coordinationLogs, setCoordinationLogs] = useState<AgentLog[]>(() => {
    try {
      const saved = localStorage.getItem("hospital_coordination_logs");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [rankedMatches, setRankedMatches] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem("hospital_ranked_matches");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [loadingMatch, setLoadingMatch] = useState(false);
  const [isConfirmingArrival, setIsConfirmingArrival] = useState(false);
  const [contactedDonorId, setContactedDonorId] = useState<string | null>(null);

  // Synchronize state with localStorage
  React.useEffect(() => {
    if (selectedRequest) {
      localStorage.setItem("hospital_selected_request", JSON.stringify(selectedRequest));
    } else {
      localStorage.removeItem("hospital_selected_request");
    }
  }, [selectedRequest]);

  React.useEffect(() => {
    if (coordinationLogs && coordinationLogs.length > 0) {
      localStorage.setItem("hospital_coordination_logs", JSON.stringify(coordinationLogs));
    } else {
      localStorage.removeItem("hospital_coordination_logs");
    }
  }, [coordinationLogs]);

  React.useEffect(() => {
    if (rankedMatches && rankedMatches.length > 0) {
      localStorage.setItem("hospital_ranked_matches", JSON.stringify(rankedMatches));
    } else {
      localStorage.removeItem("hospital_ranked_matches");
    }
  }, [rankedMatches]);

  // Synchronize selectedRequest with polled database state
  const currentSelectedRequest = selectedRequest 
    ? (dbState.requests.find((r) => r.id === selectedRequest.id) || selectedRequest)
    : null;

  // Blood Request form state
  const [requestForm, setRequestForm] = useState({
    patientName: "",
    bloodGroup: BloodGroup.O_POS,
    unitsRequired: "2",
    emergencyLevel: "Critical",
    requiredBefore: "",
    location: hospitalUser.location
  });

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingMatch(true);
    setActiveTab("board");

    try {
      const response = await fetch("/api/requests/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...requestForm,
          hospitalId: hospitalUser.id
        })
      });

      const data = await response.json();
      if (response.ok && data.success) {
        onRefreshDb();
        setSelectedRequest(data.request);
        setCoordinationLogs(data.coordination.logs);
        setRankedMatches(data.coordination.matches);
        // Reset form
        setRequestForm({
          patientName: "",
          bloodGroup: BloodGroup.O_POS,
          unitsRequired: "2",
          emergencyLevel: "Critical",
          requiredBefore: "",
          location: hospitalUser.location
        });
      } else {
        alert("Error filing blood request: " + data.message);
      }
    } catch (err) {
      alert("Error filing blood request.");
    } finally {
      setLoadingMatch(false);
    }
  };

  const handleOpenCoordinationConsole = async (req: BloodRequest) => {
    setSelectedRequest(req);
    setLoadingMatch(true);
    try {
      const response = await fetch("/api/requests/coordinate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId: req.id })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setCoordinationLogs(data.coordination.logs);
        setRankedMatches(data.coordination.matches);
      }
    } catch (err) {
      console.error("Error retrieving agent logs");
    } finally {
      setLoadingMatch(false);
    }
  };

  const handleCompleteDonation = async (requestId: string) => {
    if (!window.confirm("Verify that the patient received the blood donation and complete the cycle? This updates the donor's eligibility schedule.")) return;

    try {
      const response = await fetch("/api/requests/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId })
      });
      if (response.ok) {
        onRefreshDb();
        setSelectedRequest(null);
        alert("Life-saving donation cycle logged successfully!");
      }
    } catch (err) {
      alert("Error completing donation.");
    }
  };

  const handleConfirmArrival = async (requestId: string, donorId: string) => {
    setIsConfirmingArrival(true);
    try {
      const response = await fetch("/api/requests/arrive", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId, donorId })
      });
      if (response.ok) {
        onRefreshDb();
        alert("Donor arrival confirmed successfully!");
      } else {
        alert("Error confirming donor arrival.");
      }
    } catch (err) {
      alert("Error confirming donor arrival.");
    } finally {
      setIsConfirmingArrival(false);
    }
  };

  const handleContactDonor = (donor: Donor) => {
    setContactedDonorId(contactedDonorId === donor.id ? null : donor.id);
  };

  // Filter requests for this specific hospital
  const hospitalRequests = dbState.requests.filter((r) => r.hospitalId === hospitalUser.id);

  // Status counters
  const pendingRequestsCount = hospitalRequests.filter((r) => r.status === "Pending").length;
  const matchedDonorsCount = hospitalRequests.filter((r) => r.status === "Matched").length;
  const completedCount = hospitalRequests.filter((r) => r.status === "Completed").length;

  // Robust lookup of active matched request and donor
  const activeMatchedRequest = (currentSelectedRequest && currentSelectedRequest.status !== "Completed" && currentSelectedRequest.confirmedDonors?.some(id => !currentSelectedRequest.declinedDonors?.includes(id)))
    ? currentSelectedRequest
    : (hospitalRequests.find(r => 
        r.status !== "Completed" &&
        r.confirmedDonors?.some(id => !r.declinedDonors?.includes(id))
      ) || null);

  const activeAcceptedDonorId = activeMatchedRequest
    ? (activeMatchedRequest.matchedDonors?.find(
        (id) =>
          activeMatchedRequest.confirmedDonors?.includes(id) &&
          !activeMatchedRequest.declinedDonors?.includes(id)
      ) ||
      activeMatchedRequest.confirmedDonors?.find(
        (id) => !activeMatchedRequest.declinedDonors?.includes(id)
      ))
    : null;

  const activeAcceptedDonor = activeAcceptedDonorId
    ? dbState.donors.find((d) => d.id === activeAcceptedDonorId)
    : null;

  const acceptanceDetail = (activeMatchedRequest && activeAcceptedDonorId)
    ? activeMatchedRequest.acceptances?.[activeAcceptedDonorId]
    : null;

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-800 dark:text-zinc-100 transition-colors duration-300">
      {/* Sidebar navigation */}
      <aside className="w-full md:w-64 bg-white dark:bg-zinc-900 border-r border-slate-200/80 dark:border-zinc-800/80 flex flex-col shrink-0">
        <div className="p-6 border-b border-slate-200/50 dark:border-zinc-800/50 flex items-center gap-3">
          <div className="p-2 bg-red-600 rounded-xl text-white">
            <Building className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <span className="font-display font-black text-slate-900 dark:text-white tracking-wider block">CLINICAL DECK</span>
            <span className="text-[9px] uppercase font-mono tracking-widest text-red-500 font-bold">Hospital Terminal</span>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          <button
            id="hosp-nav-board"
            onClick={() => setActiveTab("board")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold transition-all ${
              activeTab === "board"
                ? "bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400"
                : "hover:bg-slate-100 dark:hover:bg-zinc-800/50 text-slate-600 dark:text-zinc-400"
            }`}
          >
            <Compass className="w-5 h-5" />
            Emergencies Board
          </button>
          <button
            id="hosp-nav-request"
            onClick={() => {
              setActiveTab("request");
              setSelectedRequest(null);
            }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold transition-all ${
              activeTab === "request"
                ? "bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400"
                : "hover:bg-slate-100 dark:hover:bg-zinc-800/50 text-slate-600 dark:text-zinc-400"
            }`}
          >
            <PlusCircle className="w-5 h-5" />
            File Blood Request
          </button>
        </nav>

        <div className="p-4 border-t border-slate-200/50 dark:border-zinc-800/50 space-y-3">
          <button
            id="hosp-ai-button"
            onClick={onOpenAssistant}
            className="w-full py-2.5 px-3 bg-gradient-to-r from-red-600 to-rose-600 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-md shadow-red-500/10 active:scale-98 transition-all hover:brightness-110"
          >
            <Sparkles className="w-4 h-4 animate-spin-slow" />
            Consult Coordinator AI
          </button>
          <div className="flex items-center gap-3 px-3 py-2 bg-slate-50 dark:bg-zinc-950 rounded-2xl border border-slate-200/50 dark:border-zinc-800/50">
            <div className="w-8 h-8 rounded-full bg-red-100 text-red-600 dark:bg-red-950/30 dark:text-red-400 flex items-center justify-center font-bold text-xs shrink-0">
              H
            </div>
            <div className="overflow-hidden">
              <span className="text-xs font-bold block text-slate-900 dark:text-white truncate">{hospitalUser.hospitalName}</span>
              <span className="text-[10px] text-slate-400 truncate block">{hospitalUser.email}</span>
            </div>
          </div>
          <button
            id="hosp-logout-btn"
            onClick={onLogout}
            className="w-full py-2 px-3 hover:bg-red-50 dark:hover:bg-red-950/20 text-red-600 rounded-xl text-xs font-semibold border border-red-200/50 dark:border-red-900/50 transition-all"
          >
            Logout Session
          </button>
        </div>
      </aside>

      {/* Main workspace */}
      <main className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Hospital stats bar */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 bg-white dark:bg-zinc-900 border border-slate-200/50 dark:border-zinc-800/50 p-4 rounded-3xl shadow-sm">
          <div className="p-2 text-center sm:text-left">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">My Registered Requests</span>
            <span className="text-2xl font-display font-black text-slate-950 dark:text-white block mt-1">{hospitalRequests.length}</span>
          </div>
          <div className="p-2 text-center sm:text-left sm:border-l border-slate-100 dark:border-zinc-800/50">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Pending Match Scan</span>
            <span className="text-2xl font-display font-black text-orange-500 block mt-1">{pendingRequestsCount}</span>
          </div>
          <div className="p-2 text-center sm:text-left sm:border-l border-slate-100 dark:border-zinc-800/50">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Matched & Confirmed</span>
            <span className="text-2xl font-display font-black text-green-500 block mt-1">{matchedDonorsCount}</span>
          </div>
          <div className="p-2 text-center sm:text-left sm:border-l border-slate-100 dark:border-zinc-800/50">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Life-Saving Completed</span>
            <span className="text-2xl font-display font-black text-blue-500 block mt-1">{completedCount}</span>
          </div>
        </div>

        {/* EMERGENCIES BOARD TAB */}
        {activeTab === "board" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left side: List of Hospital's Blood Requests */}
            <div className="bg-white dark:bg-zinc-900 border border-slate-200/50 dark:border-zinc-800/50 p-5 rounded-3xl shadow-sm lg:col-span-5 space-y-4">
              <div>
                <h3 className="font-display font-bold text-sm text-slate-950 dark:text-white">Emergency Request Logs</h3>
                <p className="text-[11px] text-slate-400">Click any request to visualize the Multi-Agent AI Matching Console</p>
              </div>

              <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
                {hospitalRequests.length === 0 ? (
                  <div className="text-center py-12 border-2 border-dashed border-slate-200 dark:border-zinc-800 rounded-2xl">
                    <Heart className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="text-xs text-slate-400">No emergency requests logged.</p>
                    <button
                      onClick={() => setActiveTab("request")}
                      className="mt-3 text-xs text-red-600 dark:text-red-400 hover:underline font-bold"
                    >
                      File Blood Request Now
                    </button>
                  </div>
                ) : (
                  hospitalRequests.map((req) => (
                    <button
                      key={req.id}
                      onClick={() => handleOpenCoordinationConsole(req)}
                      className={`w-full text-left p-4 rounded-2xl border transition-all flex flex-col justify-between ${
                        currentSelectedRequest?.id === req.id
                          ? "bg-red-50/50 dark:bg-red-950/10 border-red-500/50"
                          : "bg-slate-50/50 dark:bg-zinc-950/20 border-slate-200/50 dark:border-zinc-800/50 hover:bg-slate-100/50 dark:hover:bg-zinc-900/30"
                      }`}
                    >
                      <div className="flex justify-between items-start gap-4 w-full">
                        <div>
                          <span className="text-[10px] font-mono text-slate-400 block">{req.id}</span>
                          <h4 className="font-bold text-sm text-slate-900 dark:text-white mt-0.5">Patient: {req.patientName}</h4>
                        </div>
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold ${
                          req.emergencyLevel === "Emergency"
                            ? "bg-red-100 text-red-600 dark:bg-red-950/30"
                            : req.emergencyLevel === "Critical"
                            ? "bg-orange-100 text-orange-600 dark:bg-orange-950/30"
                            : "bg-slate-100 text-slate-500 dark:bg-zinc-800"
                        }`}>
                          {req.emergencyLevel}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-3 text-xs w-full pt-3 border-t border-slate-200/40 dark:border-zinc-800/40">
                        <span className="text-red-600 dark:text-red-400 font-black">
                          {req.bloodGroup} Antigen
                        </span>
                        <span className="text-slate-500 dark:text-zinc-400 font-semibold">
                          {req.unitsRequired} Units
                        </span>
                        <span className={`px-2 py-0.5 rounded-md text-[9px] font-bold ${
                          req.status === "Completed"
                            ? "bg-green-100 text-green-700 dark:bg-green-950/20 dark:text-green-400"
                            : req.status === "Matched"
                            ? "bg-blue-100 text-blue-700 dark:bg-blue-950/20 dark:text-blue-400"
                            : "bg-orange-100 text-orange-700 dark:bg-orange-950/20 dark:text-orange-400"
                        }`}>
                          {req.status}
                        </span>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>

            {/* Right side: Multi-Agent AI Matching Console with Matched Donor Info Wrapper */}
            <div className="lg:col-span-7 flex flex-col gap-6">
              <div className="bg-slate-950 text-zinc-300 border border-zinc-800 rounded-3xl p-6 shadow-xl flex flex-col justify-between min-h-[500px]">
                {currentSelectedRequest ? (
                  <div className="space-y-6 flex-1 flex flex-col justify-between">
                    {/* Console Header */}
                    <div className="flex justify-between items-start border-b border-zinc-800 pb-4">
                      <div>
                        <span className="text-[10px] uppercase font-mono tracking-widest text-red-500 font-bold flex items-center gap-1">
                          <Terminal className="w-3.5 h-3.5" />
                          Multi-Agent Coordination Deck
                        </span>
                        <h3 className="font-display font-bold text-white text-base mt-1">
                          Case: {currentSelectedRequest.patientName} ({currentSelectedRequest.bloodGroup})
                        </h3>
                      </div>
                      <div className="p-2 bg-zinc-900 border border-zinc-800 rounded-xl">
                        <BrainCircuit className="w-5 h-5 text-red-500 animate-pulse" />
                      </div>
                    </div>

                    {/* Core Diagnostic Logs */}
                    <div className="space-y-3 font-mono text-xs max-h-[300px] overflow-y-auto pr-1">
                      {loadingMatch ? (
                        <div className="flex flex-col items-center justify-center py-12 gap-3">
                          <Activity className="w-8 h-8 text-red-500 animate-spin" />
                          <span className="text-zinc-400">Master AI orchestrating specialized sub-agents...</span>
                        </div>
                      ) : (
                        coordinationLogs.map((log, index) => (
                          <div key={index} className="flex gap-2.5 items-start">
                            <span className="text-zinc-600 shrink-0 select-none">[{new Date(log.timestamp).toLocaleTimeString()}]</span>
                            <span className={`font-bold shrink-0 ${
                              log.agentName === "Master Agent" ? "text-cyan-400" :
                              log.agentName === "Blood Matching Agent" ? "text-red-400" :
                              log.agentName === "Availability Agent" ? "text-yellow-400" :
                              log.agentName === "Distance Agent" ? "text-green-400" :
                              log.agentName === "Priority Agent" ? "text-purple-400" :
                              "text-pink-400"
                            }`}>
                              {log.agentName}:
                            </span>
                            <span className={`flex-1 ${
                              log.status === "success" ? "text-green-300" :
                              log.status === "warning" ? "text-yellow-300" :
                              log.status === "error" ? "text-red-400" :
                              "text-zinc-300"
                            }`}>
                              {log.message}
                            </span>
                          </div>
                        ))
                      )}
                    </div>

                    {/* Dispatched Donors En Route (Accepted) Section */}
                    {currentSelectedRequest.confirmedDonors && currentSelectedRequest.confirmedDonors.length > 0 && (
                      <div className="border-t border-zinc-800 pt-4 mt-4 space-y-3">
                        <span className="text-[10px] uppercase font-mono tracking-wider text-green-400 font-bold flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-green-400" />
                          Dispatched Donors En-Route (Matched & Accepted)
                        </span>
                        <div className="grid grid-cols-1 gap-2.5">
                          {currentSelectedRequest.confirmedDonors.map((donorId) => {
                            const acceptance = currentSelectedRequest.acceptances?.[donorId];
                            const dbDonor = dbState.donors.find((d) => d.id === donorId);
                            const name = acceptance?.donorName || dbDonor?.name || "Volunteer Donor";
                            const bg = acceptance?.bloodGroup || dbDonor?.bloodGroup || "";
                            const dist = acceptance?.distanceKm !== undefined ? `${acceptance.distanceKm} km` : "Proximity matching";
                            const eta = acceptance?.etaMinutes !== undefined ? `${acceptance.etaMinutes} mins` : "Heading to hospital";
                            const time = acceptance?.acceptedAt || "Just now";

                            return (
                              <div key={donorId} className="bg-zinc-900 border border-green-950 p-3 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs font-bold text-white">{name}</span>
                                    <span className="px-2 py-0.5 bg-green-950/80 text-green-400 text-[9px] font-bold border border-green-900/40 rounded">
                                      Type {bg}
                                    </span>
                                  </div>
                                  <div className="text-[10px] text-zinc-500 mt-1 flex gap-4 font-mono">
                                    <span>Distance: <strong className="text-zinc-300">{dist}</strong></span>
                                    <span>ETA: <strong className="text-zinc-300">{eta}</strong></span>
                                  </div>
                                </div>
                                <div className="text-right">
                                  <span className="text-[9px] text-zinc-500 block uppercase tracking-wider">Accepted At</span>
                                  <span className="text-xs font-bold text-green-400 font-mono block mt-0.5">{time}</span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Top Matched Donors Recommendation from AI */}
                    {!loadingMatch && rankedMatches.length > 0 && (
                      <div className="border-t border-zinc-800 pt-4 mt-4 space-y-3">
                        <span className="text-[10px] uppercase font-mono tracking-wider text-red-400 font-bold block">
                          Verified Eligible Donors (Top Recommended)
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {rankedMatches.slice(0, 2).map((match, idx) => {
                            const isConfirmed = currentSelectedRequest.confirmedDonors.includes(match.donorId);
                            return (
                              <div key={idx} className="bg-zinc-900/50 border border-zinc-800 p-3 rounded-2xl flex flex-col justify-between">
                                <div>
                                  <div className="flex justify-between items-start">
                                    <span className="text-xs font-bold text-white block">{match.donorName}</span>
                                    <span className="text-[10px] font-black text-red-500 font-mono bg-red-950/40 px-2 py-0.5 border border-red-900/50 rounded">
                                      Score: {match.compatibilityScore}%
                                    </span>
                                  </div>
                                  <span className="text-[10px] text-zinc-500 mt-0.5 block">Rank #{match.rank} • {match.distanceKm} km away</span>
                                  <p className="text-[10px] text-zinc-400 mt-2 leading-relaxed">{match.reasoning}</p>
                                </div>

                                <div className="mt-4 pt-3 border-t border-zinc-800 flex justify-between items-center text-[10px]">
                                  <span className="text-zinc-500">Antigen: <strong className="text-zinc-300">{match.bloodGroup}</strong></span>
                                  {isConfirmed ? (
                                    <span className="text-green-400 font-bold flex items-center gap-1">
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                      Donor En-Route
                                    </span>
                                  ) : (
                                    <span className="text-yellow-500 font-bold flex items-center gap-1 animate-pulse">
                                      <BellRing className="w-3.5 h-3.5" />
                                      Alert Sent
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Complete request triggers */}
                    {currentSelectedRequest.status !== "Completed" && (
                      <div className="pt-3 border-t border-zinc-800/80 flex justify-between items-center gap-4">
                        <span className="text-[10px] text-zinc-500">Is blood received and patient stabilized?</span>
                        <button
                          id="complete-donation-btn"
                          onClick={() => handleCompleteDonation(currentSelectedRequest.id)}
                          className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-md shadow-red-500/10 active:scale-98 transition-all shrink-0"
                        >
                          Mark Donation as Completed
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-center p-6 border-2 border-dashed border-zinc-800 rounded-3xl">
                    <Bot className="w-12 h-12 text-zinc-700 animate-bounce-subtle mb-4" />
                    <h3 className="text-sm font-bold text-white">System Idle</h3>
                    <p className="text-xs text-zinc-500 mt-1 max-w-xs leading-relaxed">
                      Select an emergency request to activate the real-time Multi-Agent matching loop.
                    </p>
                  </div>
                )}
              </div>

              {/* Requirement 2 & 3: Matched Donor Information section */}
              {activeMatchedRequest && activeMatchedRequest.status !== "Completed" && activeAcceptedDonor && (
                <div
                  id="matched-donor-info-section"
                  className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800/80 rounded-3xl p-6 shadow-sm space-y-5"
                >
                  <div className="flex justify-between items-center border-b border-slate-100 dark:border-zinc-800 pb-3">
                    <div>
                      <h3 className="font-display font-bold text-sm text-slate-950 dark:text-white flex items-center gap-2">
                        <Users className="w-4 h-4 text-green-500" />
                        Matched Donor Information
                      </h3>
                      <p className="text-[11px] text-slate-400 mt-0.5">Real-time status of matched eligible emergency donor</p>
                    </div>
                    <span className="px-2.5 py-1 bg-green-100 dark:bg-green-950/40 text-green-700 dark:text-green-400 text-[10px] font-extrabold rounded-lg flex items-center gap-1">
                      <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-ping" />
                      {acceptanceDetail?.arrived ? "ARRIVED" : "MATCHED"}
                    </span>
                  </div>

                  {/* Donor details grid - Displays all 9 required details */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                    {/* 1. Donor Name */}
                    <div className="flex items-start gap-2.5 p-3 bg-slate-50/50 dark:bg-zinc-950/20 border border-slate-100 dark:border-zinc-800 rounded-2xl">
                      <div className="p-1.5 bg-slate-100 dark:bg-zinc-800 rounded-xl text-slate-600 dark:text-zinc-400 shrink-0">
                        <User className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block">Donor Name</span>
                        <span className="text-xs font-bold text-slate-900 dark:text-white truncate block">{activeAcceptedDonor.name}</span>
                      </div>
                    </div>

                    {/* 2. Blood Group */}
                    <div className="flex items-start gap-2.5 p-3 bg-slate-50/50 dark:bg-zinc-950/20 border border-slate-100 dark:border-zinc-800 rounded-2xl">
                      <div className="p-1.5 bg-red-100 dark:bg-red-950/30 rounded-xl text-red-600 shrink-0">
                        <HeartPulse className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block">Blood Group</span>
                        <span className="text-xs font-black text-red-600 dark:text-red-400 block">{activeAcceptedDonor.bloodGroup}</span>
                      </div>
                    </div>

                    {/* 3. Phone Number */}
                    <div className="flex items-start gap-2.5 p-3 bg-slate-50/50 dark:bg-zinc-950/20 border border-slate-100 dark:border-zinc-800 rounded-2xl">
                      <div className="p-1.5 bg-slate-100 dark:bg-zinc-800 rounded-xl text-slate-600 dark:text-zinc-400 shrink-0">
                        <Phone className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block">Phone Number</span>
                        <span className="text-xs font-bold text-slate-900 dark:text-white block">{activeAcceptedDonor.phone}</span>
                      </div>
                    </div>

                    {/* 4. Email Address */}
                    <div className="flex items-start gap-2.5 p-3 bg-slate-50/50 dark:bg-zinc-950/20 border border-slate-100 dark:border-zinc-800 rounded-2xl">
                      <div className="p-1.5 bg-slate-100 dark:bg-zinc-800 rounded-xl text-slate-600 dark:text-zinc-400 shrink-0">
                        <Mail className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block">Email Address</span>
                        <span className="text-xs font-semibold text-slate-900 dark:text-white truncate block">{activeAcceptedDonor.email}</span>
                      </div>
                    </div>

                    {/* 5. City */}
                    <div className="flex items-start gap-2.5 p-3 bg-slate-50/50 dark:bg-zinc-950/20 border border-slate-100 dark:border-zinc-800 rounded-2xl">
                      <div className="p-1.5 bg-slate-100 dark:bg-zinc-800 rounded-xl text-slate-600 dark:text-zinc-400 shrink-0">
                        <MapPin className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block">City</span>
                        <span className="text-xs font-bold text-slate-900 dark:text-white truncate block">{activeAcceptedDonor.city || "Chennai"}</span>
                      </div>
                    </div>

                    {/* 6. Distance from Hospital */}
                    <div className="flex items-start gap-2.5 p-3 bg-slate-50/50 dark:bg-zinc-950/20 border border-slate-100 dark:border-zinc-800 rounded-2xl">
                      <div className="p-1.5 bg-slate-100 dark:bg-zinc-800 rounded-xl text-slate-600 dark:text-zinc-400 shrink-0">
                        <Navigation className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block">Distance from Hospital</span>
                        <span className="text-xs font-bold text-slate-900 dark:text-white block">
                          {acceptanceDetail?.distanceKm !== undefined ? `${acceptanceDetail.distanceKm} km` : "Proximity matched"}
                        </span>
                      </div>
                    </div>

                    {/* 7. Estimated Arrival Time (ETA) */}
                    <div className="flex items-start gap-2.5 p-3 bg-slate-50/50 dark:bg-zinc-950/20 border border-slate-100 dark:border-zinc-800 rounded-2xl">
                      <div className="p-1.5 bg-slate-100 dark:bg-zinc-800 rounded-xl text-slate-600 dark:text-zinc-400 shrink-0">
                        <Clock className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block">Estimated Arrival Time (ETA)</span>
                        <span className="text-xs font-bold text-slate-900 dark:text-white block">
                          {acceptanceDetail?.etaMinutes !== undefined ? `${acceptanceDetail.etaMinutes} mins` : "En Route"}
                        </span>
                      </div>
                    </div>

                    {/* 8. Acceptance Time */}
                    <div className="flex items-start gap-2.5 p-3 bg-slate-50/50 dark:bg-zinc-950/20 border border-slate-100 dark:border-zinc-800 rounded-2xl">
                      <div className="p-1.5 bg-slate-100 dark:bg-zinc-800 rounded-xl text-slate-600 dark:text-zinc-400 shrink-0">
                        <Calendar className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block">Acceptance Time</span>
                        <span className="text-xs font-bold text-slate-900 dark:text-white block">
                          {acceptanceDetail?.acceptedAt || "Just now"}
                        </span>
                      </div>
                    </div>

                    {/* 9. Current Status */}
                    <div className="flex items-start gap-2.5 p-3 bg-slate-50/50 dark:bg-zinc-950/20 border border-slate-100 dark:border-zinc-800 rounded-2xl">
                      <div className="p-1.5 bg-slate-100 dark:bg-zinc-800 rounded-xl text-slate-600 dark:text-zinc-400 shrink-0">
                        <Activity className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block">Current Status</span>
                        <span className={`text-xs font-black uppercase ${
                          acceptanceDetail?.arrived 
                            ? "text-green-600 dark:text-green-400" 
                            : "text-amber-500 dark:text-amber-400 animate-pulse"
                        }`}>
                          {acceptanceDetail?.arrived ? "Arrived" : "En Route"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* SMS / Call Panel */}
                  {contactedDonorId === activeAcceptedDonor.id && (
                    <div className="p-4 bg-slate-50 dark:bg-zinc-950/30 border border-dashed border-slate-200 dark:border-zinc-800 rounded-2xl space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] font-mono uppercase tracking-wider text-red-500 font-bold">Secure Contact Gateway</span>
                        <span className="text-[10px] text-slate-400 font-mono">Carrier: SMS Gateway Alpha</span>
                      </div>
                      <div className="space-y-1 bg-white dark:bg-zinc-900 p-3 rounded-xl border border-slate-200/60 dark:border-zinc-800/60 shadow-sm">
                        <span className="text-[9px] text-slate-400 font-bold block">Draft SMS Template:</span>
                        <p className="text-[11px] text-slate-700 dark:text-zinc-300 font-mono italic leading-relaxed">
                          "Urgent! {hospitalUser.hospitalName} is expecting you for Patient {activeMatchedRequest.patientName}. Let us know if your arrival timeline changes. Contact: {hospitalUser.phone || '911'}."
                        </p>
                      </div>
                      {/* Buttons removed per user request */}
                    </div>
                  )}

                  {/* Actions Bar */}
                  <div className="flex flex-wrap justify-between items-center gap-3 pt-4 border-t border-slate-100 dark:border-zinc-800">
                    <span className="text-[10px] text-slate-400 font-medium">Verify actions in physical trauma room</span>
                    <div className="flex flex-wrap gap-2">
                      <button
                        id="contact-donor-btn"
                        onClick={() => handleContactDonor(activeAcceptedDonor)}
                        className={`px-4 py-2 border rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                          contactedDonorId === activeAcceptedDonor.id
                            ? "bg-slate-100 dark:bg-zinc-800 border-slate-300 dark:border-zinc-700 text-slate-700 dark:text-zinc-300"
                            : "bg-white hover:bg-slate-50 dark:bg-zinc-900 dark:hover:bg-zinc-850 border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300"
                        }`}
                      >
                        <Phone className="w-3.5 h-3.5" />
                        Contact Donor
                      </button>

                      <button
                        id="confirm-arrival-btn"
                        onClick={() => handleConfirmArrival(activeMatchedRequest.id, activeAcceptedDonor.id)}
                        disabled={acceptanceDetail?.arrived || isConfirmingArrival}
                        className={`px-4 py-2 border rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                          acceptanceDetail?.arrived
                            ? "bg-green-50 border-green-200 dark:bg-green-950/20 dark:border-green-900/50 text-green-600 cursor-not-allowed"
                            : "bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 border-transparent text-white dark:text-slate-950 active:scale-98"
                        }`}
                      >
                        {isConfirmingArrival ? (
                          <div className="w-3.5 h-3.5 border-2 border-slate-400 border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        {acceptanceDetail?.arrived ? "Arrival Confirmed" : "Confirm Donor Arrival"}
                      </button>

                      <button
                        id="mark-donation-completed-btn"
                        onClick={() => handleCompleteDonation(activeMatchedRequest.id)}
                        className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-md shadow-red-500/10 active:scale-98 transition-all flex items-center gap-1.5"
                      >
                        <Heart className="w-3.5 h-3.5 fill-current" />
                        Mark Donation as Completed
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* FILE BLOOD REQUEST TAB */}
        {activeTab === "request" && (
          <div className="bg-white dark:bg-zinc-900 border border-slate-200/50 dark:border-zinc-800/50 rounded-3xl p-6 shadow-sm max-w-2xl">
            <h3 className="font-display font-bold text-base text-slate-950 dark:text-white flex items-center gap-2 mb-4">
              <HeartPulse className="w-5 h-5 text-red-600" />
              File Emergency Blood Request
            </h3>
            <p className="text-xs text-slate-400 mb-6">
              Filing coordinates the priority matching cycle automatically. Our Master AI Agent will instantly wake up, evaluate patient parameters, trigger compatible antigen donor scan, calculate logistics, and dispatch mobile alert SMS to top targets.
            </p>

            <form onSubmit={handleCreateRequest} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400">Patient Full Name / ID</label>
                  <input
                    id="req-patientName"
                    type="text"
                    required
                    placeholder="e.g. John Doe / Patient #901"
                    value={requestForm.patientName}
                    onChange={(e) => setRequestForm({ ...requestForm, patientName: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl text-xs text-slate-900 dark:text-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400">Units Required (Bags)</label>
                  <input
                    id="req-unitsRequired"
                    type="number"
                    required
                    min="1"
                    max="10"
                    placeholder="e.g. 2"
                    value={requestForm.unitsRequired}
                    onChange={(e) => setRequestForm({ ...requestForm, unitsRequired: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl text-xs text-slate-900 dark:text-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400">Required Blood Group</label>
                  <select
                    id="req-bloodGroup"
                    value={requestForm.bloodGroup}
                    onChange={(e) => setRequestForm({ ...requestForm, bloodGroup: e.target.value as BloodGroup })}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl text-xs font-semibold text-red-600 dark:text-red-400"
                  >
                    {Object.values(BloodGroup).map((bg) => (
                      <option key={bg} value={bg}>{bg}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400">Emergency Intensity</label>
                  <select
                    id="req-emergencyLevel"
                    value={requestForm.emergencyLevel}
                    onChange={(e) => setRequestForm({ ...requestForm, emergencyLevel: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl text-xs font-bold text-slate-900 dark:text-white"
                  >
                    <option value="Normal">Normal Urgency (Within 24 hours)</option>
                    <option value="Critical">Critical (Stabilized but urgent 4-6 hours)</option>
                    <option value="Emergency">Immediate Emergency (Life-threatening &lt; 1 hour)</option>
                  </select>
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400">Required Before (Timeline/Limit)</label>
                  <input
                    id="req-requiredBefore"
                    type="datetime-local"
                    required
                    value={requestForm.requiredBefore}
                    onChange={(e) => setRequestForm({ ...requestForm, requiredBefore: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <button
                id="req-submit-btn"
                type="submit"
                disabled={loadingMatch}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-red-600 hover:bg-red-700 text-white rounded-2xl font-semibold shadow-lg shadow-red-500/15 active:scale-98 transition-all disabled:opacity-50"
              >
                <Bot className="w-4 h-4" />
                {loadingMatch ? "Master Agent Coordinating Match..." : "Initialize Multi-Agent Blood Match"}
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
