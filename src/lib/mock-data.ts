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

export type LanguageCode = "en" | "kn" | "hi";
export type GenderOption = "female" | "male" | "other";
export type IncomeBracketOption = "<1L" | "1L-2.5L" | "2.5L-5L" | "5L+";

export interface LocalizedString {
  en: string;
  kn: string;
  hi: string;
}

export interface SchemeItem {
  id: string;
  name: LocalizedString;
  authority: "Central" | "State";
  state: string;
  description: LocalizedString;
  benefitAmount: number;
  benefitDisplay: LocalizedString;
  deadlineDate: string | "Ongoing";
  documents: LocalizedString[];
  officialUrl: string;
  eligibility: {
    minAge?: number;
    maxAge?: number;
    genders?: GenderOption[];
    maxIncomeBracket?: IncomeBracketOption;
    studentOnly?: boolean;
    marriedOnly?: boolean;
  };
}

export interface TriageProfile {
  region: string;
  gender: GenderOption;
  age: number;
  conditionalAttributes: {
    isStudent?: boolean;
    isMarried?: boolean;
    educationLevel?: string;
  };
  annualIncome: IncomeBracketOption;
  language?: LanguageCode;
}

const INCOME_RANK: Record<IncomeBracketOption, number> = {
  "<1L": 1,
  "1L-2.5L": 2,
  "2.5L-5L": 3,
  "5L+": 4,
};

export const SCHEMES_CATALOG: SchemeItem[] = [
  {
    id: "gruha-lakshmi",
    name: {
      en: "Gruha Lakshmi Scheme",
      kn: "ಗೃಹ ಲಕ್ಷ್ಮಿ ಯೋಜನೆ",
      hi: "गृह लक्ष्मी योजना",
    },
    authority: "State",
    state: "Karnataka",
    description: {
      en: "Monthly ₹2,000 direct bank transfer for women heads of households in Karnataka.",
      kn: "ಕರ್ನಾಟಕದ ಕುಟುಂಬದ ಯಜಮಾನಿ ಮಹಿಳೆಯರಿಗೆ ತಿಂಗಳಿಗೆ ₹2,000 ನೇರ ಬ್ಯಾಂಕ್ ವರ್ಗಾವಣೆ.",
      hi: "कर्नाटक में परिवार की महिला मुखियाओं को ₹2,000 प्रति माह प्रत्यक्ष बैंक हस्तांतरण।",
    },
    benefitAmount: 24000,
    benefitDisplay: { en: "₹24,000 / year", kn: "₹24,000 / ವರ್ಷ", hi: "₹24,000 / वर्ष" },
    deadlineDate: "2026-12-15",
    documents: [
      { en: "Aadhaar Card", kn: "ಆಧಾರ್ ಕಾರ್ಡ್", hi: "आधार कार्ड" },
      { en: "Ration Card (BPL/APL)", kn: "ಪಡಿತರ ಚೀಟಿ", hi: "राशन कार्ड" },
      { en: "Bank Passbook", kn: "ಬ್ಯಾಂಕ್ ಪಾಸ್‌ಬುಕ್", hi: "बैंक पासबुक" },
    ],
    officialUrl: "https://sevasindhugs.karnataka.gov.in/",
    eligibility: { minAge: 18, genders: ["female"], maxIncomeBracket: "2.5L-5L" },
  },
  {
    id: "nsp-post-matric",
    name: {
      en: "National Scholarship Portal (Post-Matric)",
      kn: "ರಾಷ್ಟ್ರೀಯ ವಿದ್ಯಾರ್ಥಿವೇತನ ಪೋರ್ಟಲ್",
      hi: "राष्ट्रीय छात्रवृत्ति पोर्टल",
    },
    authority: "Central",
    state: "All India",
    description: {
      en: "Tuition fee reimbursement and maintenance allowance for college & ITI students.",
      kn: "ಕಾಲೇಜು ಮತ್ತು ಐಟಿಐ ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ಬೋಧನಾ ಶುಲ್ಕ ಮರುಪಾವತಿ.",
      hi: "कॉलेज और आईटीआई छात्रों के लिए ट्यूशन फीस प्रतिपूर्ति और भत्ता।",
    },
    benefitAmount: 36000,
    benefitDisplay: { en: "Up to ₹36,000 / year", kn: "₹36,000 ವರೆಗೆ", hi: "₹36,000 तक" },
    deadlineDate: "2026-12-16",
    documents: [
      { en: "Aadhaar Card", kn: "ಆಧಾರ್ ಕಾರ್ಡ್", hi: "आधार कार्ड" },
      { en: "Previous Year Marks Card", kn: "ಹಿಂದಿನ ವರ್ಷದ ಅಂಕಪಟ್ಟಿ", hi: "पिछले वर्ष की मार्कशीट" },
      { en: "Income Certificate", kn: "ಆದಾಯ ಪ್ರಮಾಣಪತ್ರ", hi: "आय प्रमाण पत्र" },
    ],
    officialUrl: "https://scholarships.gov.in/",
    eligibility: { minAge: 15, maxAge: 30, studentOnly: true, maxIncomeBracket: "2.5L-5L" },
  },
  {
    id: "yuva-nidhi",
    name: {
      en: "Yuva Nidhi Unemployment Assistance",
      kn: "ಯುವ ನಿಧಿ ನಿರುದ್ಯೋಗ ಭತ್ಯೆ",
      hi: "युवा निधि बेरोजगारी सहायता",
    },
    authority: "State",
    state: "Karnataka",
    description: {
      en: "₹3,000/month for unemployed graduates and ₹1,500/month for diploma holders.",
      kn: "ನಿರುದ್ಯೋಗಿ ಪದವೀಧರರಿಗೆ ತಿಂಗಳಿಗೆ ₹3,000 ಮತ್ತು ಡಿಪ್ಲೊಮಾ ಹೊಂದಿದವರಿಗೆ ₹1,500.",
      hi: "बेरोजगार स्नातकों को ₹3,000/माह और डिप्लोमा धारकों को ₹1,500/माह।",
    },
    benefitAmount: 36000,
    benefitDisplay: { en: "Up to ₹36,000 / year", kn: "₹36,000 ವರೆಗೆ", hi: "₹36,000 तक" },
    deadlineDate: "2026-12-22",
    documents: [
      { en: "Aadhaar Card", kn: "ಆಧಾರ್ ಕಾರ್ಡ್", hi: "आधार कार्ड" },
      { en: "Degree / Diploma Certificate", kn: "ಪದವಿ ಪ್ರಮಾಣಪತ್ರ", hi: "डिग्री प्रमाण पत्र" },
    ],
    officialUrl: "https://sevasindhugs.karnataka.gov.in/",
    eligibility: { minAge: 18, maxAge: 28, maxIncomeBracket: "5L+" },
  },
  {
    id: "pm-matru-vandana",
    name: {
      en: "PM Matru Vandana Yojana",
      kn: "ಪಿಎಂ ಮಾತೃ ವಂದನಾ ಯೋಜನೆ",
      hi: "पीएम मातृ वंदना योजना",
    },
    authority: "Central",
    state: "All India",
    description: {
      en: "Direct maternity benefit of ₹5,000 in installments for pregnant & lactating mothers.",
      kn: "ಗರ್ಭಿಣಿ ಮತ್ತು ಹಾಲುಣಿಸುವ ತಾಯಂದಿರಿಗೆ ₹5,000 ನೇರ ಮಾತೃತ್ವ ನೆರವು.",
      hi: "गर्भवती और स्तनपान कराने वाली माताओं को ₹5,000 का प्रत्यक्ष मातृत्व लाभ।",
    },
    benefitAmount: 5000,
    benefitDisplay: { en: "₹5,000 benefit", kn: "₹5,000 ನೆರವು", hi: "₹5,000 लाभ" },
    deadlineDate: "2026-12-30",
    documents: [
      { en: "Aadhaar Card", kn: "ಆಧಾರ್ ಕಾರ್ಡ್", hi: "आधार कार्ड" },
      { en: "MCP Card", kn: "ತಾಯಿ-ಮಗು ಕಾರ್ಡ್", hi: "एमसीपी कार्ड" },
    ],
    officialUrl: "https://pmmvy.wcd.gov.in/",
    eligibility: { minAge: 19, maxAge: 45, genders: ["female"], marriedOnly: true, maxIncomeBracket: "5L+" },
  },
  {
    id: "ayushman-bharat",
    name: {
      en: "Ayushman Bharat PM-JAY",
      kn: "ಆಯುಷ್ಮಾನ್ ಭಾರತ್ ಪಿಎಂ-ಜೆಎವೈ",
      hi: "आयुष्मान भारत पीएम-जेएवाई",
    },
    authority: "Central",
    state: "All India",
    description: {
      en: "Free cashless hospital treatment up to ₹5 lakh/year for eligible families & seniors 70+.",
      kn: "ಅರ್ಹ ಕುಟುಂಬಗಳಿಗೆ ವರ್ಷಕ್ಕೆ ₹5 ಲಕ್ಷದವರೆಗೆ ಉಚಿತ ನಗದು ರಹಿತ ಚಿಕಿತ್ಸೆ.",
      hi: "पात्र परिवारों के लिए ₹5 लाख/वर्ष तक मुफ्त कैशलेस अस्पताल उपचार।",
    },
    benefitAmount: 500000,
    benefitDisplay: { en: "₹5,00,000 / year cover", kn: "₹5,00,000 ವಿಮೆ", hi: "₹5,00,000 कवर" },
    deadlineDate: "Ongoing",
    documents: [
      { en: "Aadhaar Card", kn: "ಆಧಾರ್ ಕಾರ್ಡ್", hi: "आधार कार्ड" },
      { en: "Ration Card", kn: "ಪಡಿತರ ಚೀಟಿ", hi: "राशन कार्ड" },
    ],
    officialUrl: "https://beneficiary.nha.gov.in/",
    eligibility: { maxIncomeBracket: "2.5L-5L" },
  },
];

export function getDaysRemaining(
  deadlineDate: string | "Ongoing",
  referenceDate = new Date("2026-12-11T00:00:00+05:30")
): number | null {
  if (deadlineDate === "Ongoing") return null;
  const target = new Date(`${deadlineDate}T23:59:59+05:30`);
  const diffMs = target.getTime() - referenceDate.getTime();
  return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}

export function matchSchemesLocal(profile: TriageProfile): Array<SchemeItem & { daysRemaining: number | null }> {
  const userIncomeRank = INCOME_RANK[profile.annualIncome];

  return SCHEMES_CATALOG.filter((scheme) => {
    if (scheme.state !== "All India" && profile.region !== "All India" && scheme.state !== profile.region) {
      return false;
    }
    const { eligibility } = scheme;
    if (eligibility.minAge !== undefined && profile.age < eligibility.minAge) return false;
    if (eligibility.maxAge !== undefined && profile.age > eligibility.maxAge) return false;
    if (eligibility.genders && !eligibility.genders.includes(profile.gender)) return false;
    if (eligibility.maxIncomeBracket && userIncomeRank > INCOME_RANK[eligibility.maxIncomeBracket]) return false;
    if (eligibility.studentOnly && !profile.conditionalAttributes?.isStudent) return false;
    if (eligibility.marriedOnly && !profile.conditionalAttributes?.isMarried) return false;
    return true;
  })
    .map((scheme) => ({
      ...scheme,
      daysRemaining: getDaysRemaining(scheme.deadlineDate),
    }))
    .sort((a, b) => {
      if (a.daysRemaining === null && b.daysRemaining === null) return b.benefitAmount - a.benefitAmount;
      if (a.daysRemaining === null) return 1;
      if (b.daysRemaining === null) return -1;
      return a.daysRemaining - b.daysRemaining;
    });
}
