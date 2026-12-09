import React from 'react';
import {
  FileText,
  Clock,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  History,
  Scale,
} from 'lucide-react';

export default function DashStats({ stats, statusFilter, setStatusFilter, labels }) {
  const cards = [
    {
      key: 'all',
      title: labels.all,
      count: stats.total,
      icon: FileText,
      iconColor: 'text-[#C8A24A]',
      countColor: 'text-[#0F172A]',
      activeBorder: 'border-[#0F172A] ring-2 ring-[#0F172A]/20',
    },
    {
      key: 'in_progress',
      title: labels.inProgress,
      count: stats.inProgress,
      icon: Clock,
      iconColor: 'text-sky-600',
      countColor: 'text-sky-800',
      activeBorder: 'border-sky-600 ring-2 ring-sky-500/20',
    },
    {
      key: 'due_soon',
      title: labels.dueSoon,
      count: stats.dueSoon,
      icon: AlertCircle,
      iconColor: 'text-amber-600',
      countColor: 'text-amber-700',
      activeBorder: 'border-amber-600 ring-2 ring-amber-500/20',
    },
    {
      key: 'overdue',
      title: labels.overdue,
      count: stats.overdue,
      icon: AlertTriangle,
      iconColor: 'text-red-600',
      countColor: 'text-red-700',
      activeBorder: 'border-red-600 ring-2 ring-red-500/20',
    },
    {
      key: 'completed_ontime',
      title: labels.completedOnTime,
      count: stats.completedOnTime,
      icon: CheckCircle2,
      iconColor: 'text-emerald-600',
      countColor: 'text-emerald-700',
      activeBorder: 'border-emerald-600 ring-2 ring-emerald-500/20',
    },
    {
      key: 'completed_delayed',
      title: labels.completedDelayed,
      count: stats.completedDelayed,
      icon: History,
      iconColor: 'text-teal-600',
      countColor: 'text-teal-700',
      activeBorder: 'border-teal-600 ring-2 ring-teal-500/20',
    },
    {
      key: 'suspended',
      title: labels.suspended,
      count: stats.suspended,
      icon: Scale,
      iconColor: 'text-purple-600',
      countColor: 'text-purple-700',
      activeBorder: 'border-purple-600 ring-2 ring-purple-500/20',
    },
  ];

  return (
    <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
      {cards.map((card) => {
        const Icon = card.icon;
        const isActive = statusFilter === card.key;
        return (
          <button
            key={card.key}
            type="button"
            onClick={() => setStatusFilter(card.key)}
            className={`cursor-pointer rounded-2xl border bg-white p-3.5 text-start shadow-sm transition hover:bg-[#FFFDF8] ${
              isActive ? card.activeBorder : 'border-[#C8A24A]/40'
            }`}
          >
            <div className="flex items-start justify-between gap-1 text-xs font-bold text-[#475569]">
              <span className="leading-snug">{card.title}</span>
              <Icon size={16} className={`${card.iconColor} shrink-0`} />
            </div>
            <div className={`mt-2 text-2xl font-extrabold ${card.countColor}`}>
              {card.count}
            </div>
          </button>
        );
      })}
    </div>
  );
}
