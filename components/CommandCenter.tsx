import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Sparkles, Stethoscope, Pill, MapPin, Activity, AlertTriangle } from 'lucide-react';

export type CommandCenterAction = 'doctors' | 'appointments' | 'pharmacy' | 'location' | 'dashboard';

interface CommandCenterProps {
  onAction: (action: CommandCenterAction) => void;
  className?: string;
}

interface CommandActionConfig {
  id: CommandCenterAction;
  title: string;
  blurb: string;
  badge: string;
  accent: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ACTIONS: CommandActionConfig[] = [
  {
    id: 'doctors',
    title: 'Field Specialists',
    blurb: 'View availability & dispatch',
    badge: '7 online',
    accent: 'from-purple-500 to-fuchsia-500',
    icon: Stethoscope,
  },
  {
    id: 'appointments',
    title: 'Tele-Consult Slots',
    blurb: 'Book or re-route consults',
    badge: 'Live',
    accent: 'from-emerald-500 to-teal-500',
    icon: Activity,
  },
  {
    id: 'pharmacy',
    title: 'Pharmacy Hub',
    blurb: 'Check inventory & fulfill orders',
    badge: 'Sync',
    accent: 'from-amber-500 to-orange-500',
    icon: Pill,
  },
  {
    id: 'location',
    title: 'Outreach Map',
    blurb: 'Deploy mobile units with GPS',
    badge: 'Live GPS',
    accent: 'from-cyan-500 to-sky-500',
    icon: MapPin,
  },
  {
    id: 'dashboard',
    title: 'Command Feed',
    blurb: 'Return to the mission overview',
    badge: 'HQ',
    accent: 'from-rose-500 to-pink-500',
    icon: AlertTriangle,
  },
];

const CommandCenter: React.FC<CommandCenterProps> = ({ onAction, className = '' }) => {
  const [isOpen, setIsOpen] = useState(false);

  const handleAction = (action: CommandCenterAction) => {
    onAction(action);
    setIsOpen(false);
  };

  return (
    <div className={`fixed bottom-6 right-6 z-40 ${className}`}>
      <div className="relative">
        <button
          onClick={() => setIsOpen((prev) => !prev)}
          className="group relative flex items-center gap-3 rounded-full bg-gray-900 text-white px-4 py-3 shadow-2xl shadow-sky-500/20 hover:shadow-sky-500/30 transition-all"
        >
          <div className="relative h-11 w-11 rounded-2xl bg-gradient-to-br from-sky-500 via-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-pink-500/30">
            <Sparkles className="h-5 w-5" />
            <span className="absolute inset-0 rounded-2xl bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
          <div className="text-left">
            <p className="text-xs uppercase tracking-widest text-white/70">Command Center</p>
            <p className="text-base font-semibold">{isOpen ? 'Hide Actions' : 'Launch Actions'}</p>
          </div>
        </button>

        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 16 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="absolute bottom-20 right-0 w-[360px] sm:w-[420px] bg-white/95 dark:bg-gray-900/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 dark:border-gray-700/50 p-6"
            >
              <div className="flex items-center justify-between mb-6">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-gray-400">Mission Ready</p>
                  <h4 className="text-xl font-bold text-gray-900 dark:text-white">Instant action palette</h4>
                </div>
                <span className="px-3 py-1 text-xs font-semibold rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">Live</span>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {ACTIONS.map((action) => {
                  const Icon = action.icon;
                  return (
                    <motion.button
                      key={action.id}
                      onClick={() => handleAction(action.id)}
                      whileHover={{ y: -4 }}
                      whileTap={{ scale: 0.98 }}
                      className="group relative flex items-center gap-4 rounded-2xl border border-gray-100 dark:border-gray-700/70 bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl p-4 text-left overflow-hidden"
                    >
                      <div className={`relative rounded-2xl bg-gradient-to-br ${action.accent} p-3 shadow-lg shadow-sky-500/20`}>
                        <Icon className="h-5 w-5 text-white" />
                        <div className="absolute inset-0 rounded-2xl bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-bold text-gray-900 dark:text-white">{action.title}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{action.blurb}</p>
                      </div>
                      <span className="px-3 py-1 text-[10px] font-bold uppercase tracking-widest rounded-full bg-gray-900/5 dark:bg-white/5 text-gray-600 dark:text-gray-300">{action.badge}</span>
                      <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-white/0 via-white/0 to-white/30 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default CommandCenter;
