import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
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
import { api } from "@/lib/api";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function PassRequests() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { toast } = useToast();

  const { data: passes = [] } = useQuery({
    queryKey: ["/api/passes"],
    queryFn: () => api.passes.getAll(),
  });

  const { data: users = [] } = useQuery({
    queryKey: ["/api/users"],
    queryFn: () => api.users.getAll(),
  });

  const createPassMutation = useMutation({
    mutationFn: api.passes.create,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/passes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      setIsDialogOpen(false);
      toast({
        title: "Пропуск создан успешно",
        description: `Пропуск для ${data.carNumber} создан. QR-код готов к скачиванию.`,
      });
      if (data.qrCodeDataUrl) {
        window.open(api.passes.downloadPDF(data.id), '_blank');
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Ошибка создания пропуска",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deletePassMutation = useMutation({
    mutationFn: api.passes.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/passes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({
        title: "Пропуск удален",
        description: "Пропуск успешно удален из базы данных.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Ошибка удаления пропуска",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (data: any) => {
    const userId = users[0]?.id || 'default-user-id';
    createPassMutation.mutate({
      ...data,
      userId,
    });
  };

  const handleExport = () => {
    window.open(api.passes.exportCSV(), '_blank');
  };

  const handleDownload = (id: string) => {
    window.open(api.passes.downloadPDF(id), '_blank');
  };

  const handleDelete = (id: string) => {
    console.log('🔥 PARENT handleDelete called with id:', id);
    console.log('About to call mutate...');
    try {
      deletePassMutation.mutate(id);
      console.log('Mutate called successfully');
    } catch (error) {
      console.error('Error calling mutate:', error);
    }
  };

  console.log('🔥 PassRequests rendered, handleDelete exists:', !!handleDelete);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold" data-testid="text-page-title">Пропуска [v2]</h1>
          <p className="text-muted-foreground mt-1">Управление всеми пропусками</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleExport} data-testid="button-export-csv">
            <Download className="w-4 h-4 mr-2" />
            Экспорт CSV
          </Button>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-new-pass">
                <Plus className="w-4 h-4 mr-2" />
                Новый пропуск
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Создать новый пропуск</DialogTitle>
              </DialogHeader>
              <PassRequestForm
                userId={users[0]?.id || ''}
                onSubmit={handleSubmit}
              />
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <PassRequestTable
        passes={passes}
        onViewDetails={(id) => console.log('View details:', id)}
        onDownload={handleDownload}
        onDelete={(id) => {
          console.log('🔥🔥🔥 INLINE DELETE CALLED with id:', id);
          handleDelete(id);
        }}
      />
    </div>
  );
}
