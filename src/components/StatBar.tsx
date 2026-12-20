import { motion } from "framer-motion";

interface Props {
  label: string;
  icon: string;
  value: number;
  color: string;
}

export function StatBar({ label, icon, value, color }: Props) {
  return (
    <div className="stat">
      <div className="stat-head">
        <span>
          {icon} {label}
        </span>
        <span className="stat-num">{Math.round(value)}</span>
      </div>
      <div className="stat-track">
        <motion.div
          className="stat-fill"
          style={{ background: color }}
          animate={{ width: `${value}%` }}
          transition={{ type: "spring", stiffness: 120, damping: 20 }}
        />
      </div>
    </div>
  );
}
