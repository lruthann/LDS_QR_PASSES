import { FileText, CheckCircle, Users, Clock } from "lucide-react";
import StatsCard from "@/components/StatsCard";
import PassRequestTable from "@/components/PassRequestTable";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Dashboard() {
  const mockPasses = [
    {
      id: '1',
      fullName: 'Ivan Petrov',
      carNumber: 'ABC 1234',
      carBrand: 'Toyota Camry',
      passDate: '2025-10-25',
      status: 'approved',
      createdAt: '2025-10-24T10:00:00Z',
    },
    {
      id: '2',
      fullName: 'Maria Sidorova',
      carNumber: 'XYZ 5678',
      carBrand: 'BMW X5',
      passDate: '2025-10-26',
      status: 'approved',
      createdAt: '2025-10-24T11:00:00Z',
    },
    {
      id: '3',
      fullName: 'Alexey Ivanov',
      carNumber: 'DEF 9012',
      carBrand: 'Mercedes-Benz',
      passDate: '2025-10-25',
      status: 'approved',
      createdAt: '2025-10-24T12:00:00Z',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold" data-testid="text-page-title">Dashboard</h1>
        <p className="text-muted-foreground mt-1">Overview of pass management system</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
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
          title="Used Passes"
          value="12"
          icon={Clock}
          description="Already verified"
        />
        <StatsCard
          title="Total Users"
          value="48"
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
            passes={mockPasses}
            onViewDetails={(id) => console.log('View details:', id)}
            onDownload={(id) => console.log('Download pass:', id)}
          />
        </CardContent>
      </Card>
    </div>
  );
}
