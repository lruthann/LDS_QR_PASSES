import { useState } from "react";
import PassRequestTable from "@/components/PassRequestTable";
import PassRequestForm from "@/components/PassRequestForm";
import { Button } from "@/components/ui/button";
import { Plus, Download } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export default function PassRequests() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);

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
    {
      id: '4',
      fullName: 'Olga Volkova',
      carNumber: 'GHI 3456',
      carBrand: 'Audi A4',
      passDate: '2025-10-27',
      status: 'approved',
      createdAt: '2025-10-24T13:00:00Z',
    },
  ];

  const handleSubmit = (data: any) => {
    console.log('New pass request:', data);
    setIsDialogOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold" data-testid="text-page-title">Pass Requests</h1>
          <p className="text-muted-foreground mt-1">Manage all vehicle pass requests</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" data-testid="button-export-csv">
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </Button>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-new-pass">
                <Plus className="w-4 h-4 mr-2" />
                New Pass
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Create New Pass</DialogTitle>
              </DialogHeader>
              <PassRequestForm userId="admin-user" onSubmit={handleSubmit} />
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <PassRequestTable
        passes={mockPasses}
        onViewDetails={(id) => console.log('View details:', id)}
        onDownload={(id) => console.log('Download pass:', id)}
      />
    </div>
  );
}
