"use client";
import { motion } from "framer-motion";
import { useAgentStore } from "@/stores/agentStore";
import NeuralCore from "@/components/three/NeuralCore";
import ParticleField from "@/components/ui/ParticleField";
import { fadeInUp, staggerContainer, springTransition } from "@/lib/motion";
import { Mail, FileText, Phone, Zap, RefreshCw, BarChart3 } from "lucide-react";
import { useState } from "react";
import { useUser, UserButton, SignInButton } from "@clerk/nextjs"; // ✅ Fixed imports
import Link from "next/link";

export default function Dashboard() {
  const { setActiveAgent, addLog, logs, isProcessing, setProcessing, activeAgent, clearLogs } = useAgentStore();
  const { user } = useUser();
  const userId = user?.id || "anonymous";
  
  const [emailContent, setEmailContent] = useState(
    "Subject: Q4 Projections\n\nHi Team,\n\nWe need the final Q4 projections by end of day. Please send me the updated spreadsheets with the latest numbers.\n\nThanks!"
  );
  const [draft, setDraft] = useState<string | null>(null);
  const [feedbackSent, setFeedbackSent] = useState(false);

  const agents = [
    { id: "email", name: "Email Sentinel", icon: Mail, color: "#4DF0FF", desc: "NVIDIA Llama-3" },
    { id: "invoice", name: "Invoice Wizard", icon: FileText, color: "#FFB020", desc: "NVIDIA Mistral" },
    { id: "calls", name: "Call Analyst", icon: Phone, color: "#8B5CF6", desc: "NVIDIA Nemotron" },
  ];

  const triggerAgent = async (agent: typeof agents[0]) => {
    setActiveAgent(agent.name, agent.color);
    setProcessing(true);
    setDraft(null);
    setFeedbackSent(false);
    addLog(`⏳ Sending to NVIDIA NIM...`);

    try {
      const response = await fetch("/api/agents/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: userId,
          emailContent: emailContent,
        }),
      });

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let fullDraft = "";
      while (reader) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value);
        const lines = chunk.split("\n");
        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const data = JSON.parse(line.replace("data: ", ""));
            if (data.type === "status") {
              addLog(data.message);
            } else if (data.type === "draft") {
              fullDraft = data.content;
              setDraft(data.content);
              addLog(`✉️ Draft: "${data.content.substring(0, 70)}..."`);
              setProcessing(false);
            } else if (data.type === "error") {
              addLog(`❌ ${data.message}`);
              setProcessing(false);
            } else if (data.type === "cached") {
              addLog(`⚡ ${data.message}`);
            }
          }
        }
      }
    } catch (e) {
      addLog("❌ Network error.");
      setProcessing(false);
    }
  };

  const sendFeedback = async (feedback: "good" | "bad") => {
    if (!draft || feedbackSent) return;
    setFeedbackSent(true);
    try {
      await fetch("/api/interactions/feedback", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: userId,
          input: emailContent,
          output: draft,
          feedback: feedback === "good" ? "SEND" : "EDIT",
        }),
      });
      addLog(`✅ Feedback: ${feedback === "good" ? "👍 Good draft" : "👎 Will learn from edits"}`);
    } catch (e) {
      addLog("❌ Failed to send feedback.");
    }
  };

  const triggerReflection = async () => {
    addLog("🧠 Running reflection engine...");
    try {
      const res = await fetch("/api/reflection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: userId }),
      });
      const data = await res.json();
      addLog(`✅ ${data.message}`);
    } catch (e) {
      addLog("❌ Reflection failed.");
    }
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#0A0B0F] text-white">
      <ParticleField />
      <div className="fixed inset-0 grid-bg opacity-40 z-0" />

      <div className="relative z-10 p-6 md:p-12 max-w-7xl mx-auto">
        {/* Top Navigation */}
        <div className="absolute top-4 right-4 flex items-center gap-4 z-50">
          <Link
            href="/analytics"
            className="text-xs bg-white/5 hover:bg-white/10 px-3 py-2 rounded-xl border border-white/10 hover:border-[#4DF0FF]/30 transition-all flex items-center gap-2 text-gray-400 hover:text-[#4DF0FF]"
          >
            <BarChart3 size={14} />
            Analytics
          </Link>
          
          {/* ✅ Replaced SignedIn/SignedOut with conditional rendering */}
          {user ? (
            <UserButton afterSignOutUrl="/" />
          ) : (
            <SignInButton mode="modal">
              <button className="px-4 py-2 bg-[#4DF0FF]/20 hover:bg-[#4DF0FF]/30 border border-[#4DF0FF]/30 rounded-xl text-sm font-mono text-[#4DF0FF] transition-all">
                Sign In
              </button>
            </SignInButton>
          )}
        </div>

        {/* User greeting */}
        <div className="mb-4 text-right">
          {user && (
            <p className="text-xs text-gray-500 font-mono">
              👤 {user.emailAddresses[0]?.emailAddress || "User"}
            </p>
          )}
        </div>

        {/* Hero Section */}
        <motion.section
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1 }}
          className="relative mb-16 rounded-3xl overflow-hidden glass-panel border border-white/5"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-[#4DF0FF]/10 to-[#8B5CF6]/10 z-0" />
          <div className="relative z-10 flex flex-col lg:flex-row items-center p-6 lg:p-12 gap-10">
            <div className="flex-1">
              <motion.div
                initial={{ x: -50, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: 0.3 }}
              >
                <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#4DF0FF]/10 border border-[#4DF0FF]/20 text-[#4DF0FF] text-xs font-mono mb-4">
                  ⚡ POWERED BY NVIDIA NIM
                </span>
                <h1 className="text-5xl md:text-7xl font-bold tracking-tight bg-gradient-to-r from-white via-[#4DF0FF] to-[#8B5CF6] bg-clip-text text-transparent">
                  Neural Agents
                </h1>
                <p className="text-gray-400 text-lg mt-4 max-w-xl">
                  Your {isProcessing ? "🧠 thinking..." : "personal AI workforce"} running on{" "}
                  <span className="text-[#4DF0FF] font-mono">Llama-3.1</span>.
                </p>
                <div className="mt-6 flex gap-4">
                  <span className="text-xs bg-white/5 px-3 py-1 rounded-full border border-white/10">
                    {isProcessing ? "⚡ Processing..." : "⚡ Idle"}
                  </span>
                  <span className="text-xs bg-white/5 px-3 py-1 rounded-full border border-white/10 font-mono">
                    {logs.length} interactions
                  </span>
                  <button
                    onClick={clearLogs}
                    className="text-xs bg-white/5 px-3 py-1 rounded-full border border-white/10 hover:border-red-500/50 hover:text-red-400 transition-all"
                  >
                    Clear Logs
                  </button>
                </div>
              </motion.div>
            </div>
            <div className="w-full lg:w-1/2 h-[300px] md:h-[400px]">
              <NeuralCore />
            </div>
          </div>
        </motion.section>

        {/* Email Input */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mb-12"
        >
          <div className="glass-panel p-6 rounded-2xl border border-white/5">
            <h3 className="text-sm font-mono text-[#4DF0FF] mb-3 flex items-center gap-2">
              ✏️ COMPOSE EMAIL
              <span className="text-xs text-gray-500 font-normal">(edit this to test different scenarios)</span>
            </h3>
            <textarea
              rows={4}
              className="w-full bg-black/30 border border-white/10 rounded-xl p-4 text-white text-sm placeholder-gray-500 focus:outline-none focus:border-[#4DF0FF] transition-colors font-mono"
              placeholder="Paste the email you want to reply to..."
              value={emailContent}
              onChange={(e) => setEmailContent(e.target.value)}
            />
            <div className="mt-3 flex flex-wrap gap-3 justify-between items-center">
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setEmailContent(
                      "Subject: Urgent – Server Down\n\nOur production server has been down for 2 hours. Please investigate immediately."
                    );
                  }}
                  className="px-3 py-1 bg-white/5 hover:bg-white/10 rounded-lg text-xs text-gray-400 border border-white/5 transition-all"
                >
                  📧 Urgent
                </button>
                <button
                  onClick={() => {
                    setEmailContent(
                      "Subject: Meeting Reschedule\n\nCan we move our 3pm call to 4pm? I have a conflict. Let me know if that works."
                    );
                  }}
                  className="px-3 py-1 bg-white/5 hover:bg-white/10 rounded-lg text-xs text-gray-400 border border-white/5 transition-all"
                >
                  📅 Meeting
                </button>
                <button
                  onClick={() => {
                    setEmailContent(
                      "Subject: Invoice #INV-2024-001\n\nAttached is the invoice for last month's services. Please process payment by the 15th."
                    );
                  }}
                  className="px-3 py-1 bg-white/5 hover:bg-white/10 rounded-lg text-xs text-gray-400 border border-white/5 transition-all"
                >
                  💰 Invoice
                </button>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={triggerReflection}
                  className="px-4 py-2 bg-[#8B5CF6]/20 hover:bg-[#8B5CF6]/30 border border-[#8B5CF6]/30 rounded-xl text-sm font-mono text-[#8B5CF6] transition-all flex items-center gap-2"
                >
                  <RefreshCw size={14} /> Evolve Agent
                </button>
                <Link
                  href="/analytics"
                  className="px-4 py-2 bg-[#4DF0FF]/10 hover:bg-[#4DF0FF]/20 border border-[#4DF0FF]/20 rounded-xl text-sm font-mono text-[#4DF0FF] transition-all flex items-center gap-2"
                >
                  <BarChart3 size={14} /> Analytics
                </Link>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Agent Cards */}
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 md:grid-cols-3 gap-8"
        >
          {agents.map((agent) => (
            <motion.div
              key={agent.id}
              variants={fadeInUp}
              whileHover={{ scale: 1.02, transition: springTransition }}
              onClick={() => triggerAgent(agent)}
              className="group relative glass-panel rounded-2xl p-8 cursor-pointer magnetic-glow"
            >
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[#4DF0FF] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              <div className="flex items-start justify-between">
                <div className="p-3 rounded-xl bg-white/5 border border-white/5 group-hover:border-[#4DF0FF]/30 transition-all">
                  <agent.icon className="w-6 h-6 text-[#4DF0FF]" />
                </div>
                <div
                  className={`w-2 h-2 rounded-full ${
                    activeAgent === agent.name
                      ? "bg-green-400 shadow-[0_0_20px_#4ADE80]"
                      : "bg-gray-600"
                  }`}
                />
              </div>
              <h3 className="text-xl font-bold mt-4">{agent.name}</h3>
              <p className="text-xs text-gray-500 font-mono mt-1">{agent.desc}</p>
              <p className="text-xs text-gray-600 mt-4 flex items-center gap-1">
                <Zap size={12} className="text-[#4DF0FF]" />
                {activeAgent === agent.name ? "Active Now" : "Click to activate"}
              </p>
            </motion.div>
          ))}
        </motion.div>

        {/* Evolution Feed + Draft Display */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="mt-12 glass-panel rounded-2xl border border-white/5 overflow-hidden"
        >
          <div className="p-6 border-b border-white/5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-[#4DF0FF] animate-pulse" />
              <h4 className="text-sm font-mono text-[#4DF0FF] tracking-widest">NVIDIA EVOLUTION FEED</h4>
              <span className="text-[10px] text-gray-600">live</span>
            </div>
            {draft && !feedbackSent && (
              <div className="flex gap-2">
                <button
                  onClick={() => sendFeedback("good")}
                  className="px-3 py-1 bg-green-500/20 hover:bg-green-500/30 border border-green-500/30 rounded-lg text-xs text-green-400 transition-all"
                >
                  👍 Good
                </button>
                <button
                  onClick={() => sendFeedback("bad")}
                  className="px-3 py-1 bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 rounded-lg text-xs text-red-400 transition-all"
                >
                  👎 Needs Edit
                </button>
              </div>
            )}
          </div>
          <div className="p-6 space-y-2 max-h-72 overflow-y-auto">
            {draft && (
              <div className="bg-[#4DF0FF]/5 border border-[#4DF0FF]/20 rounded-xl p-4 mb-4">
                <p className="text-xs text-[#4DF0FF] font-mono mb-2">📝 GENERATED DRAFT</p>
                <p className="text-sm text-gray-300 whitespace-pre-wrap font-mono">{draft}</p>
              </div>
            )}
            {logs.map((log, i) => (
              <motion.p
                key={i}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.02 }}
                className="text-xs font-mono text-gray-400 border-b border-white/5 pb-1 last:border-0 flex gap-2"
              >
                <span className="text-[#4DF0FF]/50">▸</span>
                {log}
              </motion.p>
            ))}
            {isProcessing && (
              <span className="typewriter-cursor text-[#4DF0FF] text-xs font-mono inline-block">_</span>
            )}
          </div>
        </motion.div>
      </div>
    </main>
  );
}