import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import UsersTable from "@/components/UsersTable";
import { Button } from "@/components/ui/button";
import { Plus, Download } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function Users() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [telegramId, setTelegramId] = useState("");
  const [vipLodgeNumber, setVipLodgeNumber] = useState("");
  const { toast } = useToast();

  const { data: users = [] } = useQuery({
    queryKey: ["/api/users"],
    queryFn: () => api.users.getAll(),
  });

  const createUserMutation = useMutation({
    mutationFn: api.users.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      setIsDialogOpen(false);
      setFullName("");
      setTelegramId("");
      setVipLodgeNumber("");
      toast({
        title: "User created successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to create user",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: api.users.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({
        title: "User deleted successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to delete user",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    createUserMutation.mutate({
      fullName,
      telegramId,
      vipLodgeNumber,
      role: "user",
    });
  };

  const handleExport = () => {
    window.open(api.users.exportCSV(), '_blank');
  };

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this user?")) {
      deleteUserMutation.mutate(id);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold" data-testid="text-page-title">Users</h1>
          <p className="text-muted-foreground mt-1">Manage VIP lodge members</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleExport} data-testid="button-export-users">
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </Button>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-add-user">
                <Plus className="w-4 h-4 mr-2" />
                Add User
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New User</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreateUser} className="space-y-4">
                <div>
                  <Label htmlFor="fullName">Full Name</Label>
                  <Input
                    id="fullName"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                    data-testid="input-user-full-name"
                  />
                </div>
                <div>
                  <Label htmlFor="telegramId">Telegram ID</Label>
                  <Input
                    id="telegramId"
                    value={telegramId}
                    onChange={(e) => setTelegramId(e.target.value)}
                    placeholder="@username"
                    required
                    data-testid="input-user-telegram"
                  />
                </div>
                <div>
                  <Label htmlFor="vipLodgeNumber">VIP Lodge Number</Label>
                  <Input
                    id="vipLodgeNumber"
                    value={vipLodgeNumber}
                    onChange={(e) => setVipLodgeNumber(e.target.value)}
                    placeholder="VIP-XX"
                    required
                    data-testid="input-user-vip-lodge"
                  />
                </div>
                <Button type="submit" className="w-full" data-testid="button-submit-user">
                  Create User
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <UsersTable
        users={users}
        onViewDetails={(id) => console.log('View user:', id)}
        onDelete={handleDelete}
      />
    </div>
  );
}
