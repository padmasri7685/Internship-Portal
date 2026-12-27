require("dotenv").config();
const path = require("node:path");
const { openDatabase } = require("../backend/db");

const databasePath = process.env.DB_PATH || path.join(__dirname, "internships.sqlite");
const db = openDatabase(databasePath);
const internships = [
  {
    title: "Frontend Engineering Intern",
    company: "Northstar Labs",
    location: "Bengaluru, India",
    category: "Engineering",
    stipend: "₹25,000 / month",
    duration: "6 months",
    description: "Build polished, accessible product experiences with our design and engineering teams. You'll work on real customer-facing features using modern JavaScript and collaborate through code reviews.",
    deadline: "2027-02-28",
    applicationUrl: null,
  },
  {
    title: "Product Design Intern",
    company: "Morrow Studio",
    location: "Remote",
    category: "Design",
    stipend: "₹18,000 / month",
    duration: "4 months",
    description: "Help make complex workflows feel simple. Partner with product managers and engineers to research user needs, prototype thoughtful solutions, and contribute to our design system.",
    deadline: "2027-03-15",
    applicationUrl: null,
  },
  {
    title: "Data Analytics Intern",
    company: "Brightfield",
    location: "Mumbai, India",
    category: "Data & Analytics",
    stipend: "₹20,000 / month",
    duration: "3 months",
    description: "Turn product and operations data into insights that guide better decisions. You'll help maintain dashboards, investigate trends, and communicate findings to cross-functional teams.",
    deadline: "2027-03-01",
    applicationUrl: null,
  },
  {
    title: "Content & Community Intern",
    company: "Common Ground",
    location: "Remote",
    category: "Marketing",
    stipend: "₹15,000 / month",
    duration: "3 months",
    description: "Shape the voice of a growing community. Draft useful content, support social channels, and help us understand what makes our audience feel seen and supported.",
    deadline: "2027-03-10",
    applicationUrl: null,
  },
  {
    title: "People Operations Intern",
    company: "Kindred Health",
    location: "Pune, India",
    category: "People & Culture",
    stipend: "₹16,000 / month",
    duration: "6 months",
    description: "Support a welcoming employee experience from onboarding to team programs. Bring curiosity, strong organization, and care for the details that help people do their best work.",
    deadline: "2027-03-20",
    applicationUrl: null,
  },
  {
    title: "Business Strategy Intern",
    company: "Atlas Works",
    location: "Delhi, India",
    category: "Business",
    stipend: "₹22,000 / month",
    duration: "4 months",
    description: "Research new opportunities, build clear analyses, and help teams turn strategic questions into practical next steps. This role is a great fit for a curious, analytical thinker.",
    deadline: "2027-03-05",
    applicationUrl: null,
  },
];

const insert = db.prepare(
  `INSERT INTO internships (title, company, location, category, stipend, duration, description, deadline, application_url)
   VALUES (@title, @company, @location, @category, @stipend, @duration, @description, @deadline, @applicationUrl)`,
);
const seed = db.transaction(() => {
  if (db.prepare("SELECT COUNT(*) AS count FROM internships").get().count > 0) {
    return false;
  }
  for (const internship of internships) insert.run(internship);
  return true;
});

try {
  console.info(seed() ? `Added ${internships.length} sample internships.` : "Database already contains internships; no seed data added.");
} finally {
  db.close();
}
