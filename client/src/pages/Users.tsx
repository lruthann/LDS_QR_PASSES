import UsersTable from "@/components/UsersTable";
import { Button } from "@/components/ui/button";
import { Plus, Download } from "lucide-react";

export default function Users() {
  const mockUsers = [
    {
      id: '1',
      fullName: 'Ivan Petrov',
      telegramId: '@ivan_petrov',
      vipLodgeNumber: 'VIP-42',
      role: 'user',
      passesCount: 12,
    },
    {
      id: '2',
      fullName: 'Maria Sidorova',
      telegramId: '@maria_s',
      vipLodgeNumber: 'VIP-15',
      role: 'user',
      passesCount: 8,
    },
    {
      id: '3',
      fullName: 'Alexey Ivanov',
      telegramId: '@alex_i',
      vipLodgeNumber: 'VIP-23',
      role: 'user',
      passesCount: 15,
    },
    {
      id: '4',
      fullName: 'Olga Volkova',
      telegramId: '@olga_v',
      vipLodgeNumber: 'VIP-07',
      role: 'user',
      passesCount: 5,
    },
    {
      id: '5',
      fullName: 'Admin User',
      telegramId: '@admin',
      vipLodgeNumber: 'VIP-01',
      role: 'admin',
      passesCount: 0,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold" data-testid="text-page-title">Users</h1>
          <p className="text-muted-foreground mt-1">Manage VIP lodge members</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" data-testid="button-export-users">
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </Button>
          <Button data-testid="button-add-user">
            <Plus className="w-4 h-4 mr-2" />
            Add User
          </Button>
        </div>
      </div>

      <UsersTable
        users={mockUsers}
        onViewDetails={(id) => console.log('View user:', id)}
        onDelete={(id) => console.log('Delete user:', id)}
      />
    </div>
  );
}
