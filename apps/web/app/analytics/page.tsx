"use client";
import { useEffect, useState } from "react";
import { prisma } from "@/lib/prisma";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

// This is a client component – we'll fetch data via an API
export default function AnalyticsPage() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/analytics/stats")
      .then((res) => res.json())
      .then((data) => {
        setStats(data);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0A0B0F] text-white p-12 flex items-center justify-center">
        <div className="text-[#4DF0FF]">Loading analytics...</div>
      </div>
    );
  }

  const COLORS = ["#4DF0FF", "#FFB020", "#8B5CF6", "#4ADE80", "#F87171"];

  return (
    <div className="min-h-screen bg-[#0A0B0F] text-white p-6 md:p-12">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-4xl font-bold mb-2">📊 Analytics Dashboard</h1>
        <p className="text-gray-400 mb-8">Agent usage, performance, and evolution metrics</p>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="glass-panel rounded-2xl p-6 border border-white/5">
            <p className="text-xs text-gray-500 font-mono">Total Interactions</p>
            <p className="text-3xl font-bold text-white">{stats.totalInteractions}</p>
          </div>
          <div className="glass-panel rounded-2xl p-6 border border-white/5">
            <p className="text-xs text-gray-500 font-mono">Edits (Learning)</p>
            <p className="text-3xl font-bold text-[#FFB020]">{stats.totalEdits}</p>
          </div>
          <div className="glass-panel rounded-2xl p-6 border border-white/5">
            <p className="text-xs text-gray-500 font-mono">Unique Users</p>
            <p className="text-3xl font-bold text-[#8B5CF6]">{stats.uniqueUsers}</p>
          </div>
          <div className="glass-panel rounded-2xl p-6 border border-white/5">
            <p className="text-xs text-gray-500 font-mono">Feedback Ratio</p>
            <p className="text-3xl font-bold text-[#4ADE80]">
              {stats.feedbackRatio ? `${Math.round(stats.feedbackRatio * 100)}%` : "N/A"}
            </p>
          </div>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="glass-panel rounded-2xl p-6 border border-white/5">
            <h3 className="text-sm font-mono text-[#4DF0FF] mb-4">📈 Daily Interactions</h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={stats.dailyData || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                <XAxis dataKey="date" stroke="#888" />
                <YAxis stroke="#888" />
                <Tooltip
                  contentStyle={{ background: "#14161C", border: "1px solid #333" }}
                />
                <Line type="monotone" dataKey="count" stroke="#4DF0FF" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="glass-panel rounded-2xl p-6 border border-white/5">
            <h3 className="text-sm font-mono text-[#FFB020] mb-4">🎯 Agent Distribution</h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={stats.agentDistribution || []}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={(entry) => `${entry.name}: ${entry.value}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {(stats.agentDistribution || []).map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ background: "#14161C", border: "1px solid #333" }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="glass-panel rounded-2xl p-6 border border-white/5 lg:col-span-2">
            <h3 className="text-sm font-mono text-[#8B5CF6] mb-4">📊 Feedback Breakdown</h3>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={stats.feedbackData || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                <XAxis dataKey="name" stroke="#888" />
                <YAxis stroke="#888" />
                <Tooltip
                  contentStyle={{ background: "#14161C", border: "1px solid #333" }}
                />
                <Bar dataKey="value" fill="#4DF0FF" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}