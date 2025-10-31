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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { api } from "@/lib/api";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function Users() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [telegramId, setTelegramId] = useState("");
  const [vipLodgeNumber, setVipLodgeNumber] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"user" | "controller" | "admin">("user");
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
      setPhoneNumber("");
      setUsername("");
      setPassword("");
      setRole("user");
      toast({
        title: "Пользователь создан",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Ошибка создания пользователя",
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
    
    const userData: any = {
      fullName,
      role,
    };

    if (role === "user") {
      // VIP members require telegram, lodge number, and phone
      if (!telegramId || !vipLodgeNumber || !phoneNumber) {
        toast({
          title: "Ошибка",
          description: "Для пользователя требуется Telegram ID, номер ВИП ложи и телефон",
          variant: "destructive",
        });
        return;
      }
      userData.telegramId = telegramId;
      userData.vipLodgeNumber = vipLodgeNumber;
      userData.phoneNumber = phoneNumber;
    } else {
      // Controllers and admins require username and password
      if (!username || !password) {
        toast({
          title: "Ошибка",
          description: "Для контролера/администратора требуется логин и пароль",
          variant: "destructive",
        });
        return;
      }
      userData.username = username;
      userData.password = password;
    }

    createUserMutation.mutate(userData);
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
                  <Label htmlFor="role">Роль</Label>
                  <Select value={role} onValueChange={(value: any) => setRole(value)}>
                    <SelectTrigger data-testid="select-user-role">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="user">Пользователь (VIP)</SelectItem>
                      <SelectItem value="controller">Контролер</SelectItem>
                      <SelectItem value="admin">Администратор</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="fullName">ФИО</Label>
                  <Input
                    id="fullName"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                    data-testid="input-user-full-name"
                  />
                </div>

                {role === "user" ? (
                  <>
                    <div>
                      <Label htmlFor="telegramId">Telegram ID</Label>
                      <Input
                        id="telegramId"
                        value={telegramId}
                        onChange={(e) => setTelegramId(e.target.value)}
                        placeholder="@username"
                        data-testid="input-user-telegram"
                      />
                    </div>
                    <div>
                      <Label htmlFor="vipLodgeNumber">Номер ВИП ложи</Label>
                      <Input
                        id="vipLodgeNumber"
                        value={vipLodgeNumber}
                        onChange={(e) => setVipLodgeNumber(e.target.value)}
                        placeholder="VIP-XX"
                        data-testid="input-user-vip-lodge"
                      />
                    </div>
                    <div>
                      <Label htmlFor="phoneNumber">Телефон</Label>
                      <Input
                        id="phoneNumber"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        placeholder="+7..."
                        data-testid="input-user-phone"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <Label htmlFor="username">Логин</Label>
                      <Input
                        id="username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="controller1"
                        data-testid="input-user-username"
                      />
                    </div>
                    <div>
                      <Label htmlFor="password">Пароль</Label>
                      <Input
                        id="password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        data-testid="input-user-password"
                      />
                    </div>
                  </>
                )}

                <Button type="submit" className="w-full" data-testid="button-submit-user">
                  Создать пользователя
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
