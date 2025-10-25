import StatsCard from '../StatsCard';
import { FileText, CheckCircle, Users } from 'lucide-react';

export default function StatsCardExample() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <StatsCard
        title="Total Passes"
        value="156"
        icon={FileText}
        description="All time"
      />
      <StatsCard
        title="Active Today"
        value="24"
        icon={CheckCircle}
        description="Valid for today"
      />
      <StatsCard
        title="Total Users"
        value="48"
        icon={Users}
        description="VIP lodge members"
      />
    </div>
  );
}
