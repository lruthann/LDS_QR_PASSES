import { Eye, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

interface PassRequest {
  id: string;
  fullName: string;
  carNumber: string;
  carBrand: string;
  passDate: string;
  status: string;
  createdAt: string;
}

interface PassRequestTableProps {
  passes: PassRequest[];
  onViewDetails?: (id: string) => void;
  onDownload?: (id: string) => void;
}

export default function PassRequestTable({
  passes,
  onViewDetails,
  onDownload,
}: PassRequestTableProps) {
  return (
    <div className="border rounded-md overflow-hidden">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="sticky top-0 bg-muted">Date</TableHead>
              <TableHead className="sticky top-0 bg-muted">Owner</TableHead>
              <TableHead className="sticky top-0 bg-muted">License Plate</TableHead>
              <TableHead className="sticky top-0 bg-muted">Car Brand</TableHead>
              <TableHead className="sticky top-0 bg-muted">Status</TableHead>
              <TableHead className="sticky top-0 bg-muted text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {passes.map((pass) => (
              <TableRow key={pass.id} className="hover-elevate" data-testid={`row-pass-${pass.id}`}>
                <TableCell data-testid="text-pass-date">{pass.passDate}</TableCell>
                <TableCell data-testid="text-full-name">{pass.fullName}</TableCell>
                <TableCell>
                  <span className="font-mono font-bold" data-testid="text-car-number">
                    {pass.carNumber}
                  </span>
                </TableCell>
                <TableCell data-testid="text-car-brand">{pass.carBrand}</TableCell>
                <TableCell>
                  <Badge
                    variant={pass.status === "approved" ? "default" : "secondary"}
                    data-testid="badge-status"
                  >
                    {pass.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => onViewDetails?.(pass.id)}
                      data-testid={`button-view-${pass.id}`}
                    >
                      <Eye className="w-4 h-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => onDownload?.(pass.id)}
                      data-testid={`button-download-${pass.id}`}
                    >
                      <Download className="w-4 h-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
