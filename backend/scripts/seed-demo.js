import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";

import Client from "../models/Client.js";
import Student from "../models/Student.js";
import Company from "../models/Company.js";
import Education from "../models/Education.js";
import Skill from "../models/Skill.js";
import StudentSkill from "../models/Student_Skill.js";
import Project from "../models/Project.js";
import ProjectSkill from "../models/Project_Skill.js";
import Proposal from "../models/Proposal.js";
import Task from "../models/Task.js";
import Message from "../models/Message.js";
import Rating from "../models/Rating.js";
import Payment from "../models/Payment.js";
import Team from "../models/Team.js";
import TeamMember from "../models/TeamMember.js";
import ClientSubscription from "../models/ClientSubscription.js";
import StudentSubscription from "../models/StudentSubscription.js";

dotenv.config();

const DEMO_CLIENT_ID = "CLDEMO";
const DEMO_STUDENT_ID = "SDEMO";
const DEMO_TEAM_MEMBER_ID = "SDEMOTEAM";
const DEMO_PASSWORD = "1234";
const DEMO_CLIENT_EMAIL = "demo.client@workhive.com";
const DEMO_STUDENT_EMAIL = "demo.student@workhive.edu";
const DEMO_TEAM_MEMBER_EMAIL = "demo.team.member@workhive.edu";

const now = new Date();
const daysFromNow = (days) => new Date(now.getTime() + days * 86400000);
const daysAgo = (days) => new Date(now.getTime() - days * 86400000);

const projectDefinitions = [
  ["Website Redesign", "Modernize a business website with responsive layouts and improved conversion flows.", 18000, "open"],
  ["Mobile App UX Audit", "Review an existing mobile app and deliver a prioritized usability improvement plan.", 12000, "open"],
  ["E-commerce Catalog", "Build a polished product catalog with search, filters, and responsive product cards.", 22000, "open"],
  ["SaaS Landing Page", "Create a conversion-focused landing page for a new software product.", 15000, "open"],
  ["React Analytics Dashboard", "Develop a dashboard with charts, filters, and reusable data components.", 28000, "open"],
  ["Inventory Management", "Create an inventory workflow for stock tracking, alerts, and reporting.", 32000, "open"],
  ["Customer Support Portal", "Build a support portal with ticket lists, status updates, and customer profiles.", 24000, "assigned"],
  ["Marketing Automation", "Implement campaign workflows, templates, and performance reporting.", 26000, "in_progress"],
  ["Booking Platform", "Create a booking experience with availability, confirmation, and reminders.", 30000, "in_progress"],
  ["Learning Portal", "Develop a course portal with lesson tracking and progress summaries.", 21000, "completed"],
  ["Logistics Tracker", "Build shipment tracking with status timelines and delivery updates.", 34000, "completed"],
  ["Team Collaboration Hub", "Create a collaboration workspace for projects, tasks, and team updates.", 29000, "completed"],
];

const skills = [
  { skill_id: "KDEMO1", skill_name: "React" },
  { skill_id: "KDEMO2", skill_name: "Node.js" },
  { skill_id: "KDEMO3", skill_name: "UI/UX" },
  { skill_id: "KDEMO4", skill_name: "MongoDB" },
];

const projectIds = projectDefinitions.map((_, index) =>
  `PDEMO${String(index + 1).padStart(2, "0")}`
);

const projects = projectDefinitions.map(([title, description, budget, status], index) => {
  const projectId = projectIds[index];
  const isAssigned = status !== "open";
  const isCompleted = status === "completed";
  const isLateProject = index === 9;

  return {
    project_id: projectId,
    requester_id: DEMO_CLIENT_ID,
    title,
    description,
    budget,
    deadline: isLateProject ? daysAgo(15) : daysFromNow(30 + index),
    status,
    assignee_id: isAssigned ? DEMO_STUDENT_ID : null,
    start_date: isAssigned ? daysAgo(20 - index) : null,
    end_date: isCompleted
      ? isLateProject
        ? daysAgo(5)
        : daysAgo(index % 3)
      : null,
    project_type: index < 2 ? "team" : "individual",
    createdAt: daysAgo(45 - index),
    updatedAt: daysAgo(index % 5),
  };
});

const projectSkills = projectIds.flatMap((projectId, index) => {
  const firstSkill = skills[index % skills.length];
  const secondSkill = skills[(index + 1) % skills.length];
  const suffix = String(index + 1).padStart(2, "0");

  return [
    {
      project_skill_id: `PKDEMO${suffix}A`,
      project_id: projectId,
      skill_id: firstSkill.skill_id,
    },
    {
      project_skill_id: `PKDEMO${suffix}B`,
      project_id: projectId,
      skill_id: secondSkill.skill_id,
    },
  ];
});

const proposals = projectIds.map((projectId, index) => ({
  proposal_id: `BDEMO${String(index + 1).padStart(2, "0")}`,
  project_id: projectId,
  student_id: DEMO_STUDENT_ID,
  cover_letter:
    "I can deliver this project with clear milestones, regular progress updates, and polished final documentation. My experience includes responsive interfaces, reliable APIs, and thorough testing.",
  bid_amount: projectDefinitions[index][2] * 0.9,
  proposal_status: index < 6 ? "pending" : "accepted",
  createdAt: daysAgo(40 - index),
  updatedAt: daysAgo(10 - index),
}));

const teams = [
  {
    team_id: "TADEMO01",
    team_name: "Demo Design Squad",
    no_of_members: 2,
    leader_id: DEMO_STUDENT_ID,
    proposal_id: "BDEMO01",
  },
  {
    team_id: "TADEMO02",
    team_name: "Demo Product Crew",
    no_of_members: 2,
    leader_id: DEMO_STUDENT_ID,
    proposal_id: "BDEMO02",
  },
];

const teamMembers = [
  {
    team_member_id: "TMDEMO01",
    team_id: "TADEMO01",
    student_id: DEMO_TEAM_MEMBER_ID,
  },
  {
    team_member_id: "TMDEMO02",
    team_id: "TADEMO02",
    student_id: DEMO_TEAM_MEMBER_ID,
  },
];

const taskDefinitions = [
  [7, "Requirements review", "pending"],
  [7, "UI wireframes", "in_progress"],
  [8, "API setup", "completed"],
  [8, "Data schema", "in_progress"],
  [9, "Availability flow", "completed"],
  [9, "Confirmation emails", "in_progress"],
  [10, "Course listing", "completed"],
  [10, "Progress summary", "completed"],
  [11, "Shipment timeline", "completed"],
  [11, "Delivery alerts", "completed"],
  [12, "Workspace layout", "completed"],
  [12, "Team activity feed", "completed"],
];

const tasks = taskDefinitions.map(([projectNumber, taskName, status], index) => ({
  task_id: `TDEMO${String(index + 1).padStart(2, "0")}`,
  project_id: projectIds[projectNumber - 1],
  student_id: DEMO_STUDENT_ID,
  task_name: taskName,
  status,
  createdAt: daysAgo(20 - index),
  updatedAt: daysAgo(index % 4),
}));

const messages = [];
let messageNumber = 1;

for (let projectIndex = 6; projectIndex < projectIds.length; projectIndex += 1) {
  const projectId = projectIds[projectIndex];
  const messageSuffix = String(messageNumber).padStart(3, "0");
  messages.push({
    message_id: `MDEMO${messageSuffix}`,
    project_id: projectId,
    conversation_type: "project",
    sender_id: DEMO_CLIENT_ID,
    receiver_id: DEMO_STUDENT_ID,
    message: "Hello! Please share the latest update for this project.",
    message_type: "text",
    status: "seen",
    seen_by: [DEMO_CLIENT_ID, DEMO_STUDENT_ID],
    createdAt: daysAgo(8 - (projectIndex - 6)),
    updatedAt: daysAgo(8 - (projectIndex - 6)),
  });

  messageNumber += 1;
  const replySuffix = String(messageNumber).padStart(3, "0");
  messages.push({
    message_id: `MDEMO${replySuffix}`,
    project_id: projectId,
    conversation_type: "project",
    sender_id: DEMO_STUDENT_ID,
    receiver_id: DEMO_CLIENT_ID,
    message: "The latest milestone is ready. I have added the project update and will share the next steps shortly.",
    message_type: "text",
    status: "seen",
    seen_by: [DEMO_CLIENT_ID, DEMO_STUDENT_ID],
    createdAt: daysAgo(7 - (projectIndex - 6)),
    updatedAt: daysAgo(7 - (projectIndex - 6)),
  });
  messageNumber += 1;
}

const completedProjectIndexes = [9, 10, 11];
const ratings = completedProjectIndexes.map((projectIndex, index) => ({
  ratings_id: `RDEMO${String(index + 1).padStart(2, "0")}`,
  project_id: projectIds[projectIndex],
  client_id: DEMO_CLIENT_ID,
  student_id: DEMO_STUDENT_ID,
  ratings: index === 1 ? 4 : 5,
  feedback: "Excellent communication, reliable delivery, and a polished final result.",
  createdAt: daysAgo(2 - index),
  updatedAt: daysAgo(2 - index),
}));

const payments = completedProjectIndexes.map((projectIndex, index) => {
  const budget = projectDefinitions[projectIndex][2];
  return {
    payment_id: `PAYDEMO${String(index + 1).padStart(2, "0")}`,
    project_id: projectIds[projectIndex],
    student_id: DEMO_STUDENT_ID,
    bid_amt: budget * 0.9,
    student_earnings: budget * 0.85,
    payment_method: "card",
    createdAt: daysAgo(2 - index),
    updatedAt: daysAgo(2 - index),
  };
});

const cleanupDemoData = async () => {
  const projectFilter = { project_id: { $regex: /^PDEMO/ } };

  await Promise.all([
    Client.deleteMany({ client_id: DEMO_CLIENT_ID }),
    Student.deleteMany({ student_id: DEMO_STUDENT_ID }),
    Student.deleteMany({ student_id: DEMO_TEAM_MEMBER_ID }),
    Company.deleteMany({ client_id: DEMO_CLIENT_ID }),
    Education.deleteMany({ student_id: DEMO_STUDENT_ID }),
    StudentSkill.deleteMany({ student_id: DEMO_STUDENT_ID }),
    ClientSubscription.deleteMany({ clientId: DEMO_CLIENT_ID }),
    StudentSubscription.deleteMany({ studentId: DEMO_STUDENT_ID }),
    Skill.deleteMany({ skill_id: { $regex: /^KDEMO/ } }),
    Project.deleteMany(projectFilter),
    Team.deleteMany({ proposal_id: { $regex: /^BDEMO/ } }),
    TeamMember.deleteMany({ team_id: { $regex: /^TADEMO/ } }),
    ProjectSkill.deleteMany(projectFilter),
    Proposal.deleteMany(projectFilter),
    Task.deleteMany(projectFilter),
    Message.deleteMany(projectFilter),
    Rating.deleteMany(projectFilter),
    Payment.deleteMany(projectFilter),
  ]);
};

const seedDemoData = async () => {
  const hashedPassword = await bcrypt.hash(DEMO_PASSWORD, 10);

  await Client.insertMany([
    {
      client_id: DEMO_CLIENT_ID,
      name: "Workhive Demo Client",
      email: DEMO_CLIENT_EMAIL,
      password: hashedPassword,
      phone_no: "9000000001",
      client_type: "company",
      subscription_plan: "paid",
      account_status: "active",
    },
  ]);

  await Student.insertMany([
    {
      student_id: DEMO_STUDENT_ID,
      name: "Workhive Demo Student",
      email: DEMO_STUDENT_EMAIL,
      password: hashedPassword,
      phone_no: "9000000002",
      bio: "Full-stack developer focused on React, Node.js, UI/UX, and reliable delivery.",
      account_status: "active",
      hasPaidSubscription: true,
    },
    {
      student_id: DEMO_TEAM_MEMBER_ID,
      name: "Demo Team Member",
      email: DEMO_TEAM_MEMBER_EMAIL,
      password: hashedPassword,
      phone_no: "9000000003",
      bio: "Demo team member for team-project workflows.",
      account_status: "active",
      hasPaidSubscription: true,
    },
  ]);

  await Promise.all([
    Company.insertMany([
      {
        company_id: "CCDEMO01",
        client_id: DEMO_CLIENT_ID,
        company_name: "Workhive Demo Studio",
        industry_type: "Software",
        company_address: "Demo City",
        company_description: "A demo company used to showcase Workhive projects and workflows.",
        company_size: "small",
      },
    ]),
    Education.insertMany([
      {
        education_id: "EDEMO01",
        student_id: DEMO_STUDENT_ID,
        college_name: "Workhive Demo University",
        degree: "B.Tech Computer Science",
        start_year: 2021,
        end_year: 2025,
        graduated: true,
        is_selected: true,
      },
    ]),
    Skill.insertMany(skills),
    ClientSubscription.insertMany([
      {
        subscription_id: "CSBDEMO01",
        clientId: DEMO_CLIENT_ID,
        subscriptionPlan: "Premium",
        price: 1999,
        billingCycle: "yearly",
        startDate: now,
        expiryDate: daysFromNow(365),
        isActive: true,
      },
    ]),
    StudentSubscription.insertMany([
      {
        subscription_id: "SUBDEMO01",
        studentId: DEMO_STUDENT_ID,
        subscriptionPlan: "Premium",
        price: 3000,
        startDate: now,
        expiryDate: daysFromNow(365),
        isActive: true,
      },
    ]),
  ]);

  await StudentSkill.insertMany(
    skills.map((skill, index) => ({
      student_skill_id: `SKDEMO${String(index + 1).padStart(2, "0")}`,
      student_id: DEMO_STUDENT_ID,
      skill_id: skill.skill_id,
    }))
  );

  await Promise.all([
    Project.insertMany(projects),
    ProjectSkill.insertMany(projectSkills),
    Proposal.insertMany(proposals),
    Team.insertMany(teams),
    TeamMember.insertMany(teamMembers),
    Task.insertMany(tasks),
    Message.insertMany(messages),
    Rating.insertMany(ratings),
    Payment.insertMany(payments),
  ]);
};

const run = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is required");
  }

  await mongoose.connect(process.env.MONGO_URI);

  try {
    await cleanupDemoData();
    await seedDemoData();
    console.log("Demo data seeded:");
    console.log(`- Client: ${DEMO_CLIENT_EMAIL} / ${DEMO_PASSWORD}`);
    console.log(`- Student: ${DEMO_STUDENT_EMAIL} / ${DEMO_PASSWORD}`);
    console.log(`- Projects: ${projects.length}`);
    console.log(`- Messages: ${messages.length}`);
  } finally {
    await mongoose.disconnect();
  }
};

run().catch((error) => {
  console.error("Demo seed failed:", error);
  process.exitCode = 1;
});
