import React, { useState } from "react";
import {
  Heart,
  Calendar,
  Compass,
  AlertCircle,
  ToggleLeft,
  ToggleRight,
  User,
  CheckCircle2,
  MapPin,
  Sparkles,
  Award,
  BellRing,
  Smile,
  ShieldCheck,
  BrainCircuit,
  Zap
} from "lucide-react";
import { Donor, BloodRequest, Campaign, Hospital, Notification } from "../types";

interface DonorDashboardProps {
  donorUser: any;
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

export default function DonorDashboard({
  donorUser,
  dbState,
  onRefreshDb,
  onLogout,
  onOpenAssistant
}: DonorDashboardProps) {
  const [activeTab, setActiveTab] = useState<"dashboard" | "profile">("dashboard");
  const [isUpdatingAvailability, setIsUpdatingAvailability] = useState(false);

  // Get current donor from dbState to have live fields (availability, healthStatus, etc.)
  const currentDonor = dbState.donors.find((d) => d.id === donorUser.id) || donorUser;

  const handleToggleAvailability = async () => {
    setIsUpdatingAvailability(true);
    try {
      const response = await fetch("/api/donors/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          donorId: currentDonor.id,
          availability: !currentDonor.availability
        })
      });
      if (response.ok) {
        onRefreshDb();
      }
    } catch (err) {
      console.error("Error toggling availability");
    } finally {
      setIsUpdatingAvailability(false);
    }
  };

  const handleAcceptRequest = async (requestId: string) => {
    try {
      const response = await fetch("/api/requests/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId,
          donorId: currentDonor.id
        })
      });
      if (response.ok) {
        onRefreshDb();
        alert("Thank you! Your acceptance has been logged. The hospital has been notified and you are dispatched for emergency donation.");
      }
    } catch (err) {
      alert("Error accepting blood request.");
    }
  };

  const handleDeclineRequest = async (requestId: string) => {
    try {
      const response = await fetch("/api/requests/decline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId,
          donorId: currentDonor.id
        })
      });
      if (response.ok) {
        onRefreshDb();
        alert("Thank you. Your response has been logged. Our Multi-Agent Coordinator will automatically redirect the notification to other eligible donors.");
      }
    } catch (err) {
      alert("Error declining blood request.");
    }
  };

  const handleRegisterCampaign = async (campaignId: string) => {
    try {
      const response = await fetch("/api/campaigns/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaignId,
          donorId: currentDonor.id
        })
      });
      if (response.ok) {
        onRefreshDb();
        alert("Success! You are registered for the campaign. A reminder notification has been added.");
      }
    } catch (err) {
      alert("Error registering for campaign.");
    }
  };

  // 1. Calculate eligibility details
  const today = new Date();
  const lastDonDate = new Date(currentDonor.lastDonationDate);
  const diffTime = Math.abs(today.getTime() - lastDonDate.getTime());
  const daysSince = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  const isEligible = currentDonor.availability && currentDonor.healthStatus.toLowerCase() === "healthy" && daysSince >= 56;
  const daysRemaining = 56 - daysSince;

  // 2. Find matching requests for this donor's blood type (that are active, where donor hasn't accepted yet)
  const nearbyEmergencyRequests = dbState.requests.filter(
    (r) => r.status !== "Completed" && 
           (r.notifiedDonors ? r.notifiedDonors.includes(currentDonor.id) : r.matchedDonors.includes(currentDonor.id)) &&
           !r.confirmedDonors.includes(currentDonor.id) &&
           !r.declinedDonors?.includes(currentDonor.id)
  );

  // 3. Personalized AI Recommendations card content (Ground Truth based on blood type)
  const getAiRecommendation = (bloodGroup: string) => {
    switch (bloodGroup) {
      case "O-":
        return {
          header: "You are a Universal Superhero!",
          bullets: [
            "Your O- blood can be given to patients of any blood group in severe trauma rooms.",
            "Trauma centers and air ambulances keep O- on hand at all times for quick routing.",
            "Recommendation: Stay hydrated and maintain iron levels. O- is always needed.",
            "Ideal diet: Spinach, dark leafy greens, lentils, and vitamin C to enhance iron absorption."
          ]
        };
      case "O+":
        return {
          header: "Critical Tamil Nadu Supply Chain Anchor",
          bullets: [
            "O+ is the most common blood type (38% of patients can receive it).",
            "You can donate blood to O+, A+, B+, AB+ types, anchoring the supply chain.",
            "Ensure you wait a full 56 days between whole-blood donations to rebuild red cell mass.",
            "Tip: Try the 'Double Red Cell' donation if available at local campaigns."
          ]
        };
      case "A+":
      case "A-":
        return {
          header: "Precious Tamil Nadu Antigen Match",
          bullets: [
            "A type blood is vital for orthopedic surgery and critical cancer platelet therapy.",
            "You can safely donate to A+ and AB+ recipients.",
            "Recommendation: Eat healthy lean proteins (poultry, fish) and whole grains leading up to donations.",
            "Tip: Platelet donations are in constant demand for oncology departments."
          ]
        };
      default:
        return {
          header: "Rare Blood Supply Group",
          bullets: [
            "Your blood antigen structure is highly specialized.",
            "AB+ is the 'Universal Recipient' for whole blood, while AB- is a highly sought universal plasma donor.",
            "Tips: Eat citrus fruits, beans, and healthy iron-fortified cereals to optimize donation recovery.",
            "Your presence on the live coordinator grid is highly appreciated."
          ]
        };
    }
  };

  const aiRec = getAiRecommendation(currentDonor.bloodGroup);

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-800 dark:text-zinc-100 transition-colors duration-300">
      {/* Sidebar navigation */}
      <aside className="w-full md:w-64 bg-white dark:bg-zinc-900 border-r border-slate-200/80 dark:border-zinc-800/80 flex flex-col shrink-0">
        <div className="p-6 border-b border-slate-200/50 dark:border-zinc-800/50 flex items-center gap-3">
          <div className="p-2 bg-red-600 rounded-xl text-white">
            <Heart className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <span className="font-display font-black text-slate-900 dark:text-white tracking-wider block">DONOR PORTAL</span>
            <span className="text-[9px] uppercase font-mono tracking-widest text-red-500 font-bold">Volunteer Deck</span>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          <button
            id="donor-nav-dash"
            onClick={() => setActiveTab("dashboard")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold transition-all ${
              activeTab === "dashboard"
                ? "bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400"
                : "hover:bg-slate-100 dark:hover:bg-zinc-800/50 text-slate-600 dark:text-zinc-400"
            }`}
          >
            <Compass className="w-5 h-5" />
            My Dashboard
          </button>
          <button
            id="donor-nav-profile"
            onClick={() => setActiveTab("profile")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold transition-all ${
              activeTab === "profile"
                ? "bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400"
                : "hover:bg-slate-100 dark:hover:bg-zinc-800/50 text-slate-600 dark:text-zinc-400"
            }`}
          >
            <User className="w-5 h-5" />
            My Donor Profile
          </button>
        </nav>

        <div className="p-4 border-t border-slate-200/50 dark:border-zinc-800/50 space-y-3">
          <button
            id="donor-ai-button"
            onClick={onOpenAssistant}
            className="w-full py-2.5 px-3 bg-gradient-to-r from-red-600 to-rose-600 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-md shadow-red-500/10 active:scale-98 transition-all hover:brightness-110"
          >
            <Sparkles className="w-4 h-4 animate-spin-slow" />
            Ask AI Coordinator
          </button>
          <div className="flex items-center gap-3 px-3 py-2 bg-slate-50 dark:bg-zinc-950 rounded-2xl border border-slate-200/50 dark:border-zinc-800/50">
            <div className="w-8 h-8 rounded-full bg-red-100 text-red-600 dark:bg-red-950/30 dark:text-red-400 flex items-center justify-center font-bold text-xs shrink-0">
              {currentDonor.bloodGroup}
            </div>
            <div className="overflow-hidden">
              <span className="text-xs font-bold block text-slate-900 dark:text-white truncate">{currentDonor.name}</span>
              <span className="text-[10px] text-slate-400 truncate block">{currentDonor.email}</span>
            </div>
          </div>
          <button
            id="donor-logout-btn"
            onClick={onLogout}
            className="w-full py-2 px-3 hover:bg-red-50 dark:hover:bg-red-950/20 text-red-600 rounded-xl text-xs font-semibold border border-red-200/50 dark:border-red-900/50 transition-all"
          >
            Logout Session
          </button>
        </div>
      </aside>

      {/* Main workspace */}
      <main className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Donor top toolbar stats */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 bg-white dark:bg-zinc-900 border border-slate-200/50 dark:border-zinc-800/50 p-4 rounded-3xl shadow-sm">
          <div className="p-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Blood Group</span>
            <span className="text-2xl font-display font-black text-red-600 block mt-1">Type {currentDonor.bloodGroup}</span>
          </div>
          <div className="p-2 sm:border-l border-slate-100 dark:border-zinc-800/50">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Availability Status</span>
            <button
              onClick={handleToggleAvailability}
              disabled={isUpdatingAvailability}
              className={`flex items-center gap-1.5 mt-2 transition-all ${
                currentDonor.availability ? "text-green-500" : "text-slate-400"
              }`}
            >
              {currentDonor.availability ? (
                <>
                  <ToggleRight className="w-7 h-7 text-green-500" />
                  <span className="text-xs font-bold">Online & Active</span>
                </>
              ) : (
                <>
                  <ToggleLeft className="w-7 h-7" />
                  <span className="text-xs font-bold">Offline (Hidden)</span>
                </>
              )}
            </button>
          </div>
          <div className="p-2 sm:border-l border-slate-100 dark:border-zinc-800/50">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Eligibility Schedule</span>
            <span className={`text-sm font-bold block mt-2 ${isEligible ? "text-green-500" : "text-yellow-600 dark:text-yellow-400"}`}>
              {isEligible ? "Verified ELIGIBLE To Donate!" : `Eligible in ${daysRemaining} days`}
            </span>
          </div>
          <div className="p-2 sm:border-l border-slate-100 dark:border-zinc-800/50">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Last Donation Date</span>
            <span className="text-sm font-bold text-slate-800 dark:text-zinc-200 block mt-2">{currentDonor.lastDonationDate}</span>
          </div>
        </div>

        {/* DASHBOARD TAB */}
        {activeTab === "dashboard" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: Alerts, Nearby Requests, Camps */}
            <div className="lg:col-span-7 space-y-6">
              {/* Nearby emergency requests matched by AI */}
              <div className="bg-white dark:bg-zinc-900 border border-slate-200/50 dark:border-zinc-800/50 p-5 rounded-3xl shadow-sm space-y-4">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="font-display font-bold text-sm text-slate-950 dark:text-white flex items-center gap-1.5">
                      <BellRing className="w-4 h-4 text-red-600 animate-bounce" />
                      Urgent Emergency Matches Near You
                    </h3>
                    <p className="text-[11px] text-slate-400">Matched via Multi-Agent geodistance coordinates in Tamil Nadu</p>
                  </div>
                  <span className="px-2 py-1 bg-red-100 dark:bg-red-950/30 text-red-600 text-[10px] font-extrabold rounded-lg">
                    {nearbyEmergencyRequests.length} MATCHES
                  </span>
                </div>

                <div className="space-y-3">
                  {nearbyEmergencyRequests.length === 0 ? (
                    <div className="text-center py-10 bg-slate-50/50 dark:bg-zinc-950/20 rounded-2xl border border-slate-100 dark:border-zinc-800/50">
                      <Smile className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                      <p className="text-xs text-slate-500 dark:text-zinc-400 font-semibold">No pending matches at this moment.</p>
                      <p className="text-[10px] text-slate-400 mt-1">We will alert you instantly when a hospital files a matching case.</p>
                    </div>
                  ) : (
                    nearbyEmergencyRequests.map((req) => (
                      <div
                        key={req.id}
                        className="p-4 bg-red-50/30 dark:bg-red-950/5 border border-red-100 dark:border-red-950/50 rounded-2xl flex flex-col justify-between gap-4"
                      >
                        <div className="flex justify-between items-start gap-4">
                          <div>
                            <span className="text-[10px] text-red-500 font-bold uppercase tracking-wider block">🚨 IMMEDIATE DISPATCH REQUEST</span>
                            <h4 className="font-bold text-sm text-slate-900 dark:text-white mt-1">Location: {req.hospitalName}</h4>
                            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">Patient requiring whole {req.bloodGroup} blood support. Immediate trauma window.</p>
                          </div>
                          <span className="px-2 py-0.5 bg-red-600 text-white text-[9px] font-bold rounded">
                            {req.emergencyLevel}
                          </span>
                        </div>

                        <div className="flex items-center justify-between border-t border-slate-200/50 dark:border-zinc-800/40 pt-3 mt-1">
                          <span className="text-[10px] text-slate-500 dark:text-zinc-400 font-mono flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-red-500" />
                            {req.city || "Chennai"}, {req.location}
                          </span>
                          <div className="flex gap-2">
                            <button
                              id={`decline-btn-${req.id}`}
                              onClick={() => handleDeclineRequest(req.id)}
                              className="px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-xl text-xs text-slate-500 font-semibold transition-all"
                            >
                              Decline
                            </button>
                            <button
                              id={`accept-btn-${req.id}`}
                              onClick={() => handleAcceptRequest(req.id)}
                              className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-md shadow-red-500/10 active:scale-98 transition-all"
                            >
                              Accept & Dispatch
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Upcoming campaigns / drives */}
              <div className="bg-white dark:bg-zinc-900 border border-slate-200/50 dark:border-zinc-800/50 p-5 rounded-3xl shadow-sm space-y-4">
                <div>
                  <h3 className="font-display font-bold text-sm text-slate-950 dark:text-white">Regional Donation Campaigns</h3>
                  <p className="text-[11px] text-slate-400">Schedule your whole blood or platelet donation at local centers</p>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  {dbState.campaigns.map((camp) => (
                    <div
                      key={camp.id}
                      className="p-4 bg-slate-50/50 dark:bg-zinc-950/20 border border-slate-200/50 dark:border-zinc-800/50 rounded-2xl flex flex-col sm:flex-row justify-between sm:items-center gap-4"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 bg-red-100 dark:bg-red-950/20 text-red-600 dark:text-red-400 font-extrabold text-[9px] rounded">
                            {camp.date}
                          </span>
                          <h4 className="font-bold text-xs text-slate-900 dark:text-white">{camp.title}</h4>
                        </div>
                        <p className="text-[10px] text-slate-500 dark:text-zinc-400 mt-1 leading-relaxed max-w-sm">
                          {camp.description}
                        </p>
                        <span className="text-[10px] text-slate-400 block mt-2 font-semibold">Organized by: {camp.organizedBy}</span>
                      </div>

                      <button
                        id={`register-camp-btn-${camp.id}`}
                        onClick={() => handleRegisterCampaign(camp.id)}
                        className="px-3.5 py-1.5 bg-slate-100 dark:bg-zinc-800 hover:bg-red-600 hover:text-white dark:hover:bg-red-600 rounded-xl text-xs font-bold transition-all whitespace-nowrap shrink-0"
                      >
                        Register
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column: AI health recommendation center */}
            <div className="lg:col-span-5 bg-gradient-to-br from-red-600 to-rose-700 text-white rounded-3xl p-6 shadow-xl space-y-6 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-2">
                    <BrainCircuit className="w-5 h-5 text-red-100 animate-pulse" />
                    <span className="text-xs font-bold uppercase tracking-wider text-red-100 font-mono">Personalized AI Health Insights</span>
                  </div>
                  <Award className="w-6 h-6 text-yellow-300" />
                </div>

                <div className="pt-2">
                  <h3 className="font-display font-black text-white text-lg leading-tight">
                    {aiRec.header}
                  </h3>
                  <div className="w-12 h-1 bg-white/30 rounded-full mt-3"></div>
                </div>

                <ul className="space-y-3.5 text-xs text-red-50/95 leading-relaxed font-medium">
                  {aiRec.bullets.map((bullet, index) => (
                    <li key={index} className="flex gap-2.5 items-start">
                      <Zap className="w-4 h-4 text-yellow-300 shrink-0 mt-0.5" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-4 bg-white/10 border border-white/10 rounded-2xl text-xs space-y-2 leading-relaxed font-medium mt-6">
                <span className="font-bold flex items-center gap-1.5 text-white">
                  <ShieldCheck className="w-4 h-4 text-green-300" />
                  Tamil Nadu Donor Shield Active
                </span>
                <p className="text-red-100 text-[11px]">
                  All matching activities follow safe intervals and regional clinical requirements. Feel safe, feel proud.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* PROFILE TAB */}
        {activeTab === "profile" && (
          <div className="bg-white dark:bg-zinc-900 border border-slate-200/50 dark:border-zinc-800/50 rounded-3xl p-6 shadow-sm max-w-xl">
            <h3 className="font-display font-bold text-base text-slate-950 dark:text-white flex items-center gap-2 mb-6">
              <User className="w-5 h-5 text-red-600" />
              Verified Volunteer profile Details
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-xs leading-relaxed">
              <div className="p-3 bg-slate-50 dark:bg-zinc-950/20 rounded-2xl border border-slate-100 dark:border-zinc-800/50">
                <span className="text-slate-400 font-medium block">Full Name</span>
                <span className="text-sm font-bold text-slate-900 dark:text-white mt-0.5 block">{currentDonor.name}</span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-zinc-950/20 rounded-2xl border border-slate-100 dark:border-zinc-800/50">
                <span className="text-slate-400 font-medium block">Age & Gender</span>
                <span className="text-sm font-bold text-slate-900 dark:text-white mt-0.5 block">{currentDonor.age} years old • {currentDonor.gender}</span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-zinc-950/20 rounded-2xl border border-slate-100 dark:border-zinc-800/50">
                <span className="text-slate-400 font-medium block">Email Address</span>
                <span className="text-sm font-bold text-slate-900 dark:text-white mt-0.5 block">{currentDonor.email}</span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-zinc-950/20 rounded-2xl border border-slate-100 dark:border-zinc-800/50">
                <span className="text-slate-400 font-medium block">Phone Number</span>
                <span className="text-sm font-bold text-slate-900 dark:text-white mt-0.5 block">{currentDonor.phone}</span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-zinc-950/20 rounded-2xl border border-slate-100 dark:border-zinc-800/50">
                <span className="text-slate-400 font-medium block">City & Sector Location</span>
                <span className="text-sm font-bold text-slate-900 dark:text-white mt-0.5 block">{currentDonor.city}, {currentDonor.location}</span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-zinc-950/20 rounded-2xl border border-slate-100 dark:border-zinc-800/50">
                <span className="text-slate-400 font-medium block">Current Health Alert</span>
                <span className="text-sm font-bold text-green-500 mt-0.5 block">{currentDonor.healthStatus}</span>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-100 dark:border-zinc-800/50 flex flex-col gap-2">
              <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400">System Credentials Security</span>
              <p className="text-[11px] text-slate-400">
                Your credentials are encrypted and stored in the local regional Coordinator Hub database. Profile matching utilizes coordinate Haversine formula mapping and only transmits data to verified hospitals during active critical trauma requests.
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
