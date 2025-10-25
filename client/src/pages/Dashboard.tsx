import { useQuery } from "@tanstack/react-query";
import { FileText, CheckCircle, Users, Clock } from "lucide-react";
import StatsCard from "@/components/StatsCard";
import PassRequestTable from "@/components/PassRequestTable";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";

export default function Dashboard() {
  const { data: stats } = useQuery({
    queryKey: ["/api/stats"],
    queryFn: () => api.stats.get(),
  });

  const { data: passes = [] } = useQuery({
    queryKey: ["/api/passes"],
    queryFn: () => api.passes.getAll(),
  });

  const recentPasses = passes.slice(0, 5);

  const handleDownload = (id: string) => {
    window.open(api.passes.downloadPDF(id), '_blank');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold" data-testid="text-page-title">Dashboard</h1>
        <p className="text-muted-foreground mt-1">Overview of pass management system</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Total Passes"
          value={stats?.totalPasses || 0}
          icon={FileText}
          description="All time"
        />
        <StatsCard
          title="Active Today"
          value={stats?.activeToday || 0}
          icon={CheckCircle}
          description="Valid for today"
        />
        <StatsCard
          title="Used Passes"
          value={stats?.usedPasses || 0}
          icon={Clock}
          description="Already verified"
        />
        <StatsCard
          title="Total Users"
          value={stats?.totalUsers || 0}
          icon={Users}
          description="VIP lodge members"
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Pass Requests</CardTitle>
        </CardHeader>
        <CardContent>
          <PassRequestTable
            passes={recentPasses}
            onViewDetails={(id) => console.log('View details:', id)}
            onDownload={handleDownload}
          />
        </CardContent>
      </Card>
    </div>
  );
}
