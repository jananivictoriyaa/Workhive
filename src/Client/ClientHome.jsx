import React from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";

import ClientHeader from "./ClientHeader";
import Footer from "../Admin/Footer";

import {
  Briefcase,
  PlusCircle,
  FileText,
  Users,
  MessageSquare,
  Wallet,
  Rocket
} from "lucide-react";

export default function ClientHome() {
  const navigate = useNavigate();
  const clientName = "Client"; // dynamic later

  return (
    <div className="min-h-screen bg-gray-50 text-gray-800">

      {/* HEADER */}
      <ClientHeader />

     

      {/* WELCOME + STATS */}
      <section className="py-14 px-6 max-w-7xl mx-auto">
        <div className="bg-white shadow-xl rounded-3xl p-8 border border-gray-200">

          <h2 className="text-3xl font-bold">
            Welcome, <span className="text-blue-600">{clientName}</span> 👋
          </h2>

          <p className="text-gray-500 mt-2 text-lg">
            Here’s your activity overview.
          </p>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-6">

            <motion.div whileHover={{ scale: 1.05 }} className="bg-blue-50 border border-blue-200 rounded-2xl p-6 shadow">
              <Briefcase className="w-10 h-10 text-blue-600" />
              <h3 className="mt-3 text-xl font-semibold">6 Active Projects</h3>
              <p className="text-gray-600 text-sm">Currently posted</p>
            </motion.div>

            <motion.div whileHover={{ scale: 1.05 }} className="bg-green-50 border border-green-200 rounded-2xl p-6 shadow">
              <Users className="w-10 h-10 text-green-600" />
              <h3 className="mt-3 text-xl font-semibold">14 Proposals</h3>
              <p className="text-gray-600 text-sm">Awaiting review</p>
            </motion.div>

            <motion.div whileHover={{ scale: 1.05 }} className="bg-indigo-50 border border-indigo-200 rounded-2xl p-6 shadow">
              <Wallet className="w-10 h-10 text-indigo-600" />
              <h3 className="mt-3 text-xl font-semibold">₹38,000 Spent</h3>
              <p className="text-gray-600 text-sm">This month</p>
            </motion.div>

          </div>
        </div>
      </section>

      {/* FEATURES GRID */}
      <section className="py-20 px-6 max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-12">
        {[
          {
            icon: <PlusCircle className="w-14 h-14 text-blue-600" />,
            title: "Post a Project",
            desc: "Create projects and receive student proposals.",
            link: "/Client/Project"
          },
          {
            icon: <FileText className="w-14 h-14 text-indigo-600" />,
            title: "Review Proposals",
            desc: "Compare bids, skills, and hire students.",
            link: "/ClientReviewProposal"
          },
          {
            icon: <Users className="w-14 h-14 text-green-600" />,
            title: "My Projects",
            desc: "Track ongoing and completed work.",
            link: "/ClientMyProjects"
          },
          {
            icon: <MessageSquare className="w-14 h-14 text-blue-600" />,
            title: "Messages",
            desc: "Chat with students in real time.",
            link: "/client/messages"
          },
          {
            icon: <Rocket className="w-14 h-14 text-purple-600" />,
            title: "Track Progress",
            desc: "Monitor milestones and deadlines.",
            link: "/ClientTaskReview"
          },
          {
            icon: <Wallet className="w-14 h-14 text-green-600" />,
            title: "Payments",
            desc: "Secure payments and invoices.",
            link: "/ClientProjectProgress"
          }
        ].map((item, idx) => (
          <motion.div
            key={idx}
            whileHover={{ scale: 1.05, y: -5 }}
            onClick={() => navigate(item.link)}
            className="rounded-3xl bg-white shadow-xl border border-gray-200 p-6 cursor-pointer"
          >
            {item.icon}
            <h3 className="mt-4 text-2xl font-semibold">{item.title}</h3>
            <p className="text-gray-600 mt-3 text-lg">{item.desc}</p>
          </motion.div>
        ))}
      </section>

      {/* FOOTER */}
      <Footer />

    </div>
  );
}
