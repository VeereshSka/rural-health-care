import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Activity, Waves, Ambulance, ShieldCheck, Satellite, RadioTower } from 'lucide-react';

interface OperationalPulseProps {
  className?: string;
}

interface InsightMetric {
  id: string;
  title: string;
  value: string;
  change: string;
  progress: number;
  accent: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface MissionEvent {
  id: string;
  title: string;
  window: string;
  team: string;
  location: string;
  status: 'En Route' | 'On Site' | 'Queued';
  priority: 'High' | 'Medium' | 'Low';
}

const modePresets: Record<'Day' | 'Night', { insights: InsightMetric[]; missions: MissionEvent[] }> = {
  Day: {
    insights: [
      {
        id: 'telemedicine',
        title: 'Telemedicine Queue',
        value: '12 active consults',
        change: '+4 vs avg',
        progress: 0.68,
        accent: 'from-sky-500 to-cyan-500',
        icon: Activity,
      },
      {
        id: 'field',
        title: 'Field Coverage',
        value: '5 mobile crews',
        change: '92% routes synced',
        progress: 0.92,
        accent: 'from-emerald-500 to-teal-500',
        icon: Satellite,
      },
      {
        id: 'pharmacy',
        title: 'Essential Stock',
        value: '74% analgesics',
        change: 'Resupply in 43 min',
        progress: 0.74,
        accent: 'from-amber-500 to-orange-500',
        icon: ShieldCheck,
      },
    ],
    missions: [
      {
        id: 'mission-1',
        title: 'Maternal care follow-up',
        window: '08:45 • 45 min route',
        team: 'Team Delta',
        location: 'Thirthahalli South',
        status: 'En Route',
        priority: 'High',
      },
      {
        id: 'mission-2',
        title: 'Cold-chain drop',
        window: '10:20 • 22 km',
        team: 'Logistics Node 2',
        location: 'Ripponpet',
        status: 'Queued',
        priority: 'Medium',
      },
      {
        id: 'mission-3',
        title: 'Telemetry install',
        window: '11:05 • 1h slot',
        team: 'BioMed Crew',
        location: 'Sringeri',
        status: 'On Site',
        priority: 'Low',
      },
    ],
  },
  Night: {
    insights: [
      {
        id: 'telemedicine',
        title: 'Telemedicine Queue',
        value: '5 overnight consults',
        change: '-3 vs avg',
        progress: 0.32,
        accent: 'from-indigo-500 to-blue-500',
        icon: Waves,
      },
      {
        id: 'field',
        title: 'Field Coverage',
        value: '2 mobile crews',
        change: '71% readiness',
        progress: 0.71,
        accent: 'from-fuchsia-500 to-rose-500',
        icon: RadioTower,
      },
      {
        id: 'pharmacy',
        title: 'Essential Stock',
        value: '88% critical meds',
        change: 'Auto audit 02:00',
        progress: 0.88,
        accent: 'from-lime-500 to-emerald-500',
        icon: ShieldCheck,
      },
    ],
    missions: [
      {
        id: 'mission-4',
        title: 'Night dialysis convoy',
        window: '21:40 • 18 km',
        team: 'Transit Ridge',
        location: 'Agumbe',
        status: 'En Route',
        priority: 'High',
      },
      {
        id: 'mission-5',
        title: 'Telemetry maintenance',
        window: '23:10 • 35 min',
        team: 'Ops Echo',
        location: 'Koppa',
        status: 'On Site',
        priority: 'Medium',
      },
      {
        id: 'mission-6',
        title: 'Emergency pharmacy relay',
        window: '00:25 • 52 km',
        team: 'Rapid Supply',
        location: 'Jayapura',
        status: 'Queued',
        priority: 'High',
      },
    ],
  },
};

const badgeColors: Record<MissionEvent['status'], string> = {
  'En Route': 'bg-sky-500/10 text-sky-600 dark:text-sky-400',
  'On Site': 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  Queued: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
};

const priorityRing: Record<MissionEvent['priority'], string> = {
  High: 'from-rose-500 to-pink-500',
  Medium: 'from-amber-500 to-orange-500',
  Low: 'from-emerald-500 to-teal-500',
};

const OperationalPulse: React.FC<OperationalPulseProps> = ({ className = '' }) => {
  const [mode, setMode] = useState<'Day' | 'Night'>('Day');
  const { insights, missions } = useMemo(() => modePresets[mode], [mode]);

  return (
    <div className={`relative overflow-hidden rounded-3xl border border-gray-200/60 dark:border-gray-700/50 bg-white/80 dark:bg-gray-900/70 backdrop-blur-xl shadow-xl ${className}`}>
      <div className="absolute inset-0 opacity-60 bg-[radial-gradient(circle_at_top,_rgba(59,130,246,0.25),_transparent_60%)]" />
      <div className="relative p-6 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.3em] text-gray-400">Operations Pulse</p>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white font-display">Command telemetry</h3>
          </div>
          <div className="flex items-center gap-2 bg-gray-100/80 dark:bg-gray-800/80 rounded-2xl p-1">
            {(['Day', 'Night'] as const).map((label) => (
              <button
                key={label}
                onClick={() => setMode(label)}
                className={`px-4 py-1.5 text-xs font-semibold rounded-xl transition-all ${
                  mode === label
                    ? 'bg-gradient-to-r from-sky-500 to-purple-500 text-white shadow-lg shadow-sky-500/30'
                    : 'text-gray-500 dark:text-gray-400'
                }`}
              >
                {label} Ops
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {insights.map((metric) => {
            const Icon = metric.icon;
            return (
              <motion.div
                key={metric.id}
                whileHover={{ y: -6 }}
                className="relative rounded-2xl border border-white/60 dark:border-gray-700/60 bg-white/80 dark:bg-gray-900/80 p-4 shadow-lg"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className={`rounded-2xl bg-gradient-to-br ${metric.accent} p-3 shadow-md shadow-sky-500/30`}>
                    <Icon className="h-4 w-4 text-white" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-gray-400">{metric.title}</p>
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">{metric.value}</p>
                  </div>
                </div>
                <div className="h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${metric.accent}`}
                    style={{ width: `${metric.progress * 100}%` }}
                  />
                </div>
                <p className="mt-3 text-xs font-semibold text-gray-500 dark:text-gray-400">{metric.change}</p>
              </motion.div>
            );
          })}
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-gray-500 uppercase tracking-[0.4em]">Mission timeline</h4>
            <span className="text-xs font-semibold text-gray-400">{mode} window</span>
          </div>
          <div className="space-y-4">
            {missions.map((mission) => (
              <motion.div
                key={mission.id}
                whileHover={{ x: 4 }}
                className="relative flex items-start gap-4 rounded-2xl border border-white/60 dark:border-gray-700/60 bg-white/90 dark:bg-gray-900/80 p-4"
              >
                <div className="relative">
                  <div className="h-14 w-14 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                    <div className={`h-10 w-10 rounded-2xl bg-gradient-to-br ${priorityRing[mission.priority]} flex items-center justify-center text-white text-xs font-bold`}>{mission.priority}</div>
                  </div>
                  <div className="absolute left-1/2 top-14 -ml-0.5 h-full w-0.5 bg-gradient-to-b from-sky-500/50 to-transparent" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-3 flex-wrap">
                    <p className="text-base font-semibold text-gray-900 dark:text-white">{mission.title}</p>
                    <span className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest rounded-full ${badgeColors[mission.status]}`}>
                      {mission.status}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{mission.window} • {mission.team}</p>
                  <p className="text-sm font-semibold text-gray-700 dark:text-gray-200 mt-1">{mission.location}</p>
                </div>
                <Ambulance className="h-5 w-5 text-gray-300" />
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default OperationalPulse;
