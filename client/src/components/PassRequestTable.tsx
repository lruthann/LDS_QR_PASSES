import { useState } from "react";
import { Eye, Download, Trash2 } from "lucide-react";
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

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
  onDelete?: (id: string) => void;
  deletePassMutation?: any;
}

export default function PassRequestTable({
  passes,
  onViewDetails,
  onDownload,
  onDelete,
  deletePassMutation,
}: PassRequestTableProps) {
  console.log('🚀🚀🚀 passesCount:', passes.length);
  console.log('🚀🚀🚀 onViewDetails:', typeof onViewDetails);
  console.log('🚀🚀🚀 onDownload:', typeof onDownload);
  console.log('🚀🚀🚀 onDelete:', typeof onDelete);
  console.log('🚀🚀🚀 onDelete value:', onDelete);
  console.log('🚀🚀🚀 deletePassMutation:', typeof deletePassMutation);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [passToDelete, setPassToDelete] = useState<PassRequest | null>(null);

  const handleDeleteClick = (pass: PassRequest) => {
    console.log('Delete button clicked for pass:', pass.id, pass.carNumber);
    setPassToDelete(pass);
    setDeleteDialogOpen(true);
    console.log('Dialog should be open now, deleteDialogOpen:', true);
  };

  const handleConfirmDelete = async () => {
    console.log('✅ DELETE: Starting deletion process');
    if (!passToDelete) {
      console.log('❌ No pass to delete');
      return;
    }

    try {
      console.log('✅ DELETE: Sending DELETE request to API for pass ID:', passToDelete.id);
      const response = await fetch(`/api/passes/${passToDelete.id}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      console.log('✅ DELETE: Pass deleted successfully from database');
      
      // Reload the page to refresh data
      window.location.reload();
    } catch (error) {
      console.error('❌ DELETE ERROR:', error);
      alert('Ошибка удаления пропуска: ' + (error as Error).message);
    }

    setDeleteDialogOpen(false);
    setPassToDelete(null);
  };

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
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => {
                        console.log('BUTTON CLICKED!!!');
                        handleDeleteClick(pass);
                      }}
                      data-testid={`button-delete-${pass.id}`}
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Удалить пропуск?</AlertDialogTitle>
            <AlertDialogDescription>
              Вы уверены, что хотите удалить пропуск для автомобиля{" "}
              <span className="font-mono font-bold">{passToDelete?.carNumber}</span>?
              Это действие нельзя отменить.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Отмена</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-confirm-delete"
            >
              Удалить
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
