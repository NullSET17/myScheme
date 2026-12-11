export interface DemoSample {
  id: string;
  label: string;
  profile: {
    region: string;
    gender: "Female" | "Male" | "Other";
    age: number;
    maritalStatus?: "Single" | "Married" | "Widowed";
    isStudent: boolean;
    educationLevel?: "High School" | "Undergraduate" | "Postgraduate" | "Vocational";
    incomeBracket: "Under ₹2.5L" | "₹2.5L – ₹5L" | "₹5L – ₹8L" | "Above ₹8L";
  };
  verifiedMatches: {
    schemeId: string;
    title: string;
    benefitValue: string;
    deadline: string;
    closingSoon: boolean;
    documents: string[];
    applyUrl: string;
  }[];
}

export const DEMO_SAMPLES: DemoSample[] = [
  {
    id: "demo-female-student",
    label: "Female • 21 • Undergraduate • Under ₹2.5L",
    profile: {
      region: "Maharashtra",
      gender: "Female",
      age: 21,
      maritalStatus: "Single",
      isStudent: true,
      educationLevel: "Undergraduate",
      incomeBracket: "Under ₹2.5L",
    },
    verifiedMatches: [
      {
        schemeId: "pragati-scholarship",
        title: "AICTE Pragati Scholarship for Girls",
        benefitValue: "₹50,000 / year",
        deadline: "2026-12-31",
        closingSoon: true,
        documents: ["Aadhaar Card", "Income Certificate", "College Bonafide", "Previous Marksheet"],
        applyUrl: "https://scholarships.gov.in/",
      },
      {
        schemeId: "post-matric-mh",
        title: "Maharashtra Post-Matric Scholarship",
        benefitValue: "100% Tuition + Maintenance",
        deadline: "2027-01-31",
        closingSoon: false,
        documents: ["Domicile Certificate", "Income Certificate", "Fee Receipt"],
        applyUrl: "https://mahadbt.maharashtra.gov.in/",
      },
    ],
  },
  {
    id: "demo-female-homemaker",
    label: "Female • 34 • Married • Under ₹2.5L",
    profile: {
      region: "All India (Central)",
      gender: "Female",
      age: 34,
      maritalStatus: "Married",
      isStudent: false,
      incomeBracket: "Under ₹2.5L",
    },
    verifiedMatches: [
      {
        schemeId: "pm-ujjwala",
        title: "Pradhan Mantri Ujjwala Yojana 2.0",
        benefitValue: "Free LPG Connection + ₹1,600",
        deadline: "2027-03-31",
        closingSoon: false,
        documents: ["Aadhaar Card", "Ration Card", "Bank Passbook"],
        applyUrl: "https://www.pmuy.gov.in/",
      },
      {
        schemeId: "lakhpati-didi",
        title: "Lakhpati Didi SHG Micro-Enterprise Grant",
        benefitValue: "Interest-Free Loan up to ₹5L",
        deadline: "2026-12-28",
        closingSoon: true,
        documents: ["Aadhaar Card", "SHG Membership ID", "Bank Account"],
        applyUrl: "https://nrlm.gov.in/",
      },
    ],
  },
  {
    id: "demo-male-vocational",
    label: "Male • 19 • Vocational Student • ₹2.5L – ₹5L",
    profile: {
      region: "Karnataka",
      gender: "Male",
      age: 19,
      isStudent: true,
      educationLevel: "Vocational",
      incomeBracket: "₹2.5L – ₹5L",
    },
    verifiedMatches: [
      {
        schemeId: "pmkvy-4",
        title: "Pradhan Mantri Kaushal Vikas Yojana 4.0",
        benefitValue: "Free Skill Certification + ₹8,000 Stipend",
        deadline: "2027-02-15",
        closingSoon: false,
        documents: ["Aadhaar Card", "10th/12th Marksheet", "Bank Passbook"],
        applyUrl: "https://www.skillindiadigital.gov.in/",
      },
    ],
  },
];
