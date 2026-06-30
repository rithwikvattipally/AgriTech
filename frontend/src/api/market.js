const CROPS = [
  { crop:"Rice",      basePrice:2400,  market:"APMC Delhi" },
  { crop:"Wheat",     basePrice:2200,  market:"APMC Jaipur" },
  { crop:"Cotton",    basePrice:5200,  market:"APMC Mumbai" },
  { crop:"Corn",      basePrice:1800,  market:"APMC Chennai" },
  { crop:"Sugarcane", basePrice:320,   market:"APMC Pune" },
  { crop:"Onion",     basePrice:1400,  market:"APMC Nashik" },
  { crop:"Tomato",    basePrice:1100,  market:"APMC Bangalore" },
  { crop:"Potato",    basePrice:1200,  market:"APMC Indore" },
  { crop:"Soybean",   basePrice:4100,  market:"APMC Indore" },
  { crop:"Arhar",     basePrice:6200,  market:"APMC Delhi" },
  { crop:"Gram",      basePrice:5100,  market:"APMC Jaipur" },
  { crop:"Mustard",   basePrice:5800,  market:"APMC Jaipur" },
  { crop:"Groundnut", basePrice:5400,  market:"APMC Bangalore" },
  { crop:"Chilli",    basePrice:14000, market:"APMC Telangana" },
  { crop:"Turmeric",  basePrice:7200,  market:"APMC Telangana" },
  { crop:"Pepper",    basePrice:32000, market:"APMC Kerala" },
  { crop:"Cardamom",  basePrice:85000, market:"APMC Kerala" },
  { crop:"Maize",     basePrice:1800,  market:"APMC Hyderabad" },
  { crop:"Jowar",     basePrice:2600,  market:"APMC Hyderabad" },
  { crop:"Bajra",     basePrice:2300,  market:"APMC Rajasthan" },
];

let cachedPrices = null;
let cacheTime = null;

export function getCropPrices() {
  const now = Date.now();
  if (cachedPrices && cacheTime && now - cacheTime < 30000) return cachedPrices;

  const hrs = new Date().getHours();
  cachedPrices = CROPS.map(c => {
    const fluct = 0.98 + Math.random() * 0.04;
    const price = Math.round(c.basePrice * fluct);
    const change = Number((-2 + Math.random() * 4).toFixed(2));
    return { ...c, price, change, updated: `${hrs}:${String(new Date().getMinutes()).padStart(2,"0")}` };
  });
  cacheTime = now;
  return cachedPrices;
}

export const subsidiesData = [
  { name:"PM-KISAN", icon:"🌾", amount:"₹6,000/yr", category:"Agriculture",
    description:"Direct income support of ₹6,000 per year in three installments to all landholding farmer families.",
    eligibility:["All landholder farmer families","Must have cultivable land records","Aadhaar card mandatory"],
    url:"https://pmkisan.gov.in" },
  { name:"PMFBY", icon:"🛡️", amount:"Variable", category:"Insurance",
    description:"Pradhan Mantri Fasal Bima Yojana provides crop insurance coverage against natural calamities.",
    eligibility:["Farmers growing notified crops","Must register before season cutoff","Both loanee and non-loanee farmers"],
    url:"https://pmfby.gov.in" },
  { name:"PKVY", icon:"🌿", amount:"₹50,000/ha", category:"Organic",
    description:"Paramparagat Krishi Vikas Yojana promotes organic farming with financial assistance.",
    eligibility:["Farmers in groups of 50+","Transitioning to organic","3-year commitment required"],
    url:"https://pgsindia-ncof.gov.in" },
  { name:"KCC", icon:"💳", amount:"Up to ₹3L", category:"Finance",
    description:"Kisan Credit Card provides short-term credit for farming at subsidized interest rates.",
    eligibility:["Landholding farmers","Tenant farmers with agreements","Share croppers"],
    url:"https://www.nabard.org" },
  { name:"SMAM", icon:"🚜", amount:"40-50% subsidy", category:"Equipment",
    description:"Sub-Mission on Agricultural Mechanization provides subsidies on farm machinery and equipment.",
    eligibility:["Individual farmers","Farmer Producer Organizations","Custom Hiring Centers"],
    url:"https://agrimachinery.nic.in" },
  { name:"MIDH", icon:"🍎", amount:"50-75% subsidy", category:"Horticulture",
    description:"Mission for Integrated Development of Horticulture supports fruit, vegetable, and spice cultivation.",
    eligibility:["Horticulture farmers","Area expansion applicants","Post-harvest infrastructure builders"],
    url:"https://midh.gov.in" },
];
