import React from "react";

const DashboardSummaryCard = ({ icon, label, value, bgColor, color }) => {
  return <div className="surface-card flex min-h-36 flex-col justify-between p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <div className={`flex h-10 w-10 items-center justify-center ${color} ${bgColor} rounded-xl`}>
        {icon}
        </div>
      </div>

      <p className="text-3xl font-bold tracking-tight text-slate-950">{value}</p>
    </div>
};

export default DashboardSummaryCard;
