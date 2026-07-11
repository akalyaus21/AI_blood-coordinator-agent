import { Donor, Hospital, BloodRequest, Campaign, Notification, BloodGroup } from "./src/types";

export interface DBState {
  donors: Donor[];
  hospitals: Hospital[];
  requests: BloodRequest[];
  campaigns: Campaign[];
  notifications: Notification[];
}

export const db: DBState = {
  donors: [
    {
      id: "donor-1",
      name: "Aakash Sharma",
      age: 28,
      gender: "Male",
      bloodGroup: BloodGroup.O_POS,
      phone: "+91 98401 23456",
      email: "aakash@example.com",
      city: "Chennai",
      location: "T. Nagar",
      lastDonationDate: "2026-04-10", // > 56 days ago, eligible!
      healthStatus: "Healthy",
      availability: true,
      latitude: 13.0405,
      longitude: 80.2337
    },
    {
      id: "donor-2",
      name: "Janani Iyer",
      age: 34,
      gender: "Female",
      bloodGroup: BloodGroup.A_POS,
      phone: "+91 94440 12345",
      email: "janani@example.com",
      city: "Chennai",
      location: "Adyar",
      lastDonationDate: "2026-06-25", // < 56 days ago, not eligible yet!
      healthStatus: "Healthy",
      availability: true,
      latitude: 13.0012,
      longitude: 80.2562
    },
    {
      id: "donor-3",
      name: "Manoj Kumar",
      age: 42,
      gender: "Male",
      bloodGroup: BloodGroup.O_NEG, // Universal Donor
      phone: "+91 98840 56789",
      email: "manoj@example.com",
      city: "Chennai",
      location: "Velachery",
      lastDonationDate: "2026-03-15", // Eligible
      healthStatus: "Healthy",
      availability: true,
      latitude: 12.9796,
      longitude: 80.2189
    },
    {
      id: "donor-4",
      name: "Elango Selvam",
      age: 25,
      gender: "Male",
      bloodGroup: BloodGroup.B_POS,
      phone: "+91 97909 87654",
      email: "elango@example.com",
      city: "Chennai",
      location: "Guindy",
      lastDonationDate: "2025-12-01", // Eligible
      healthStatus: "Healthy",
      availability: true,
      latitude: 13.0067,
      longitude: 80.2206
    },
    {
      id: "donor-5",
      name: "Divya Ramaswamy",
      age: 31,
      gender: "Female",
      bloodGroup: BloodGroup.AB_POS, // Universal Recipient, can donate AB+
      phone: "+91 95000 11223",
      email: "divya@example.com",
      city: "Chennai",
      location: "Mylapore",
      lastDonationDate: "2026-05-20", // Eligible soon, but currently < 56 days
      healthStatus: "Healthy",
      availability: true,
      latitude: 13.0330,
      longitude: 80.2690
    },
    {
      id: "donor-6",
      name: "Santhosh Raj",
      age: 29,
      gender: "Male",
      bloodGroup: BloodGroup.O_POS,
      phone: "+91 91760 44332",
      email: "santhosh@example.com",
      city: "Chennai",
      location: "Nungambakkam",
      lastDonationDate: "2026-02-10",
      healthStatus: "Recovering from Cold", // Temporarily unhealthy
      availability: true,
      latitude: 13.0569,
      longitude: 80.2425
    },
    {
      id: "donor-7",
      name: "Karthik Raja",
      age: 38,
      gender: "Male",
      bloodGroup: BloodGroup.B_NEG,
      phone: "+91 98410 99887",
      email: "karthik@example.com",
      city: "Chennai",
      location: "Anna Nagar",
      lastDonationDate: "2026-01-20",
      healthStatus: "Healthy",
      availability: false, // Currently Unavailable
      latitude: 13.0850,
      longitude: 80.2101
    },
    {
      id: "donor-8",
      name: "Chitra Devi",
      age: 17, // Too young (standard minimum is 18)
      gender: "Female",
      bloodGroup: BloodGroup.A_NEG,
      phone: "+91 96000 55443",
      email: "chitra@example.com",
      city: "Chennai",
      location: "Tambaram",
      lastDonationDate: "2026-04-05",
      healthStatus: "Healthy",
      availability: true,
      latitude: 12.9229,
      longitude: 80.1275
    },
    {
      id: "donor-9",
      name: "Balaji Naidu",
      age: 45,
      gender: "Male",
      bloodGroup: BloodGroup.A_POS,
      phone: "+91 98844 22331",
      email: "balaji@example.com",
      city: "Chennai",
      location: "T. Nagar",
      lastDonationDate: "2026-03-01",
      healthStatus: "Healthy",
      availability: true,
      latitude: 13.0415,
      longitude: 80.2345
    },
    {
      id: "donor-10",
      name: "Abirami Sundar",
      age: 26,
      gender: "Female",
      bloodGroup: BloodGroup.O_NEG, // Universal
      phone: "+91 99404 66778",
      email: "abirami@example.com",
      city: "Chennai",
      location: "Mylapore",
      lastDonationDate: "2026-04-18",
      healthStatus: "Healthy",
      availability: true,
      latitude: 13.0322,
      longitude: 80.2681
    }
  ],
  hospitals: [
    {
      id: "hosp-1",
      hospitalName: "Apollo Hospital Chennai",
      address: "21 Greams Lane, Off Greams Road",
      city: "Chennai",
      location: "Nungambakkam",
      contactPerson: "Dr. Elizabeth Vance",
      email: "apollo@example.com",
      phone: "+91 44 2829 0200",
      latitude: 13.0601,
      longitude: 80.2515
    },
    {
      id: "hosp-2",
      hospitalName: "Fortis Malar Hospital",
      address: "52, 1st Main Rd, Gandhi Nagar",
      city: "Chennai",
      location: "Adyar",
      contactPerson: "Dr. Robert Chen",
      email: "fortis@example.com",
      phone: "+91 44 4289 2222",
      latitude: 13.0012,
      longitude: 80.2562
    },
    {
      id: "hosp-3",
      hospitalName: "Madras Medical College Hospital",
      address: "E.V.R. Periyar Salai, Park Town",
      city: "Chennai",
      location: "Park Town",
      contactPerson: "Dr. Sarah Jenkins",
      email: "mmc@example.com",
      phone: "+91 44 2530 1111",
      latitude: 13.0811,
      longitude: 80.2726
    }
  ],
  requests: [
    {
      id: "req-1",
      hospitalId: "hosp-1",
      hospitalName: "Apollo Hospital Chennai",
      patientName: "Vijay Kumar",
      bloodGroup: BloodGroup.O_POS,
      unitsRequired: 3,
      emergencyLevel: "Critical",
      location: "Nungambakkam",
      requiredBefore: "2026-07-09T04:00:00Z",
      status: "Matched",
      createdAt: "2026-07-08T18:00:00Z",
      matchedDonors: ["donor-1"],
      confirmedDonors: ["donor-1"]
    },
    {
      id: "req-2",
      hospitalId: "hosp-2",
      hospitalName: "Fortis Malar Hospital",
      patientName: "Priya Dharshini",
      bloodGroup: BloodGroup.A_POS,
      unitsRequired: 2,
      emergencyLevel: "Emergency",
      location: "Adyar",
      requiredBefore: "2026-07-08T23:50:00Z",
      status: "Pending",
      createdAt: "2026-07-08T21:00:00Z",
      matchedDonors: [],
      confirmedDonors: []
    },
    {
      id: "req-3",
      hospitalId: "hosp-3",
      hospitalName: "Madras Medical College Hospital",
      patientName: "Rajesh Sekar",
      bloodGroup: BloodGroup.O_NEG,
      unitsRequired: 4,
      emergencyLevel: "Emergency",
      location: "Park Town",
      requiredBefore: "2026-07-08T22:30:00Z",
      status: "Completed",
      createdAt: "2026-07-08T15:00:00Z",
      matchedDonors: ["donor-3", "donor-10"],
      confirmedDonors: ["donor-3", "donor-10"]
    }
  ],
  campaigns: [
    {
      id: "camp-1",
      title: "Chennai Monsoon Blood Donation Drive",
      description: "Join Apollo Hospital Chennai for our annual monsoon blood donation drive. Help us prepare for peak seasonal health emergencies and support critical surgery trauma units.",
      location: "Apollo Hospital Main Plaza, Greams Road",
      city: "Chennai",
      date: "2026-07-15",
      organizedBy: "Apollo Hospital Chennai",
      donorsRegistered: 4
    },
    {
      id: "camp-2",
      title: "Adyar Youth Blood Campaign",
      description: "A special blood drive focusing on college students in Adyar and Thiruvanmiyur. Healthy young donors make the most sustainable long-term blood supply!",
      location: "Fortis Malar Adyar Campus",
      city: "Chennai",
      date: "2026-07-22",
      organizedBy: "Fortis Malar Hospital",
      donorsRegistered: 12
    }
  ],
  notifications: [
    {
      id: "notif-1",
      role: "donor",
      targetId: "donor-1",
      title: "Emergency Match Invitation",
      message: "Apollo Hospital Chennai has matched you for an urgent O+ blood request. Your donation is critical.",
      type: "match",
      createdAt: "2026-07-08T18:05:00Z",
      isRead: false
    },
    {
      id: "notif-2",
      role: "hospital",
      targetId: "hosp-1",
      title: "Donor Confirmed",
      message: "Donor Aakash Sharma has accepted your emergency request and is heading to the hospital.",
      type: "acceptance",
      createdAt: "2026-07-08T18:15:00Z",
      isRead: false
    },
    {
      id: "notif-3",
      role: "admin",
      targetId: "admin",
      title: "Critical Blood Shortage Resolved",
      message: "Emergency Request for O- Blood completed with universal O- donors Manoj and Abirami.",
      type: "general",
      createdAt: "2026-07-08T16:00:00Z",
      isRead: false
    }
  ]
};

// Haversine Distance Calculator
export function getDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Radius of the earth in km
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c; // Distance in km
  return parseFloat(d.toFixed(1));
}

function deg2rad(deg: number): number {
  return deg * (Math.PI / 180);
}

// Blood Group Compatibility Checker
// Returns true if donor blood group can be received by recipient blood group
export function isCompatible(donor: BloodGroup, recipient: BloodGroup): boolean {
  if (donor === recipient) return true;
  if (donor === BloodGroup.O_NEG) return true; // Universal donor
  if (recipient === BloodGroup.AB_POS) return true; // Universal recipient

  switch (recipient) {
    case BloodGroup.A_POS:
      return [BloodGroup.A_POS, BloodGroup.A_NEG, BloodGroup.O_POS, BloodGroup.O_NEG].includes(donor);
    case BloodGroup.A_NEG:
      return [BloodGroup.A_NEG, BloodGroup.O_NEG].includes(donor);
    case BloodGroup.B_POS:
      return [BloodGroup.B_POS, BloodGroup.B_NEG, BloodGroup.O_POS, BloodGroup.O_NEG].includes(donor);
    case BloodGroup.B_NEG:
      return [BloodGroup.B_NEG, BloodGroup.O_NEG].includes(donor);
    case BloodGroup.AB_NEG:
      return [BloodGroup.A_NEG, BloodGroup.B_NEG, BloodGroup.AB_NEG, BloodGroup.O_NEG].includes(donor);
    case BloodGroup.O_POS:
      return [BloodGroup.O_POS, BloodGroup.O_NEG].includes(donor);
    default:
      return false;
  }
}

// Enrich pre-seeded mock database on initialization
import crypto from "crypto";

const DEFAULT_HASHED_PASSWORD = crypto.createHash("sha256").update("password123").digest("hex");
const INITIAL_DATE = "2026-07-08T12:00:00.000Z";

db.donors.forEach((donor) => {
  if (!donor.password) donor.password = DEFAULT_HASHED_PASSWORD;
  if (!donor.role) donor.role = "donor";
  if (!donor.createdAt) donor.createdAt = INITIAL_DATE;
  if (!donor.updatedAt) donor.updatedAt = INITIAL_DATE;
});

db.hospitals.forEach((hosp) => {
  if (!hosp.password) hosp.password = DEFAULT_HASHED_PASSWORD;
  if (!hosp.role) hosp.role = "hospital";
  if (!hosp.createdAt) hosp.createdAt = INITIAL_DATE;
  if (!hosp.updatedAt) hosp.updatedAt = INITIAL_DATE;
});
