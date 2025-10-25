import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LucideIcon } from "lucide-react";

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  description?: string;
}

export default function StatsCard({ title, value, icon: Icon, description }: StatsCardProps) {
  return (
    <Card data-testid="card-stat">
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
        <CardTitle className="text-sm font-medium" data-testid="text-stat-title">
          {title}
        </CardTitle>
        <Icon className="w-4 h-4 text-muted-foreground" data-testid="icon-stat" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold" data-testid="text-stat-value">{value}</div>
        {description && (
          <p className="text-xs text-muted-foreground mt-1" data-testid="text-stat-description">
            {description}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
