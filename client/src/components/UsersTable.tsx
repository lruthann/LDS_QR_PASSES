import { Eye, Trash2 } from "lucide-react";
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

interface User {
  id: string;
  fullName: string;
  telegramId: string;
  vipLodgeNumber: string;
  role: string;
  passesCount: number;
}

interface UsersTableProps {
  users: User[];
  onViewDetails?: (id: string) => void;
  onDelete?: (id: string) => void;
}

export default function UsersTable({
  users,
  onViewDetails,
  onDelete,
}: UsersTableProps) {
  return (
    <div className="border rounded-md overflow-hidden">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="sticky top-0 bg-muted">Name</TableHead>
              <TableHead className="sticky top-0 bg-muted">Telegram ID</TableHead>
              <TableHead className="sticky top-0 bg-muted">VIP Lodge</TableHead>
              <TableHead className="sticky top-0 bg-muted">Role</TableHead>
              <TableHead className="sticky top-0 bg-muted">Passes</TableHead>
              <TableHead className="sticky top-0 bg-muted text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((user) => (
              <TableRow key={user.id} className="hover-elevate" data-testid={`row-user-${user.id}`}>
                <TableCell data-testid="text-user-name">{user.fullName}</TableCell>
                <TableCell>
                  <span className="font-mono text-sm" data-testid="text-telegram-id">
                    {user.telegramId}
                  </span>
                </TableCell>
                <TableCell data-testid="text-vip-lodge">{user.vipLodgeNumber}</TableCell>
                <TableCell>
                  <Badge
                    variant={user.role === "admin" ? "default" : "secondary"}
                    data-testid="badge-role"
                  >
                    {user.role}
                  </Badge>
                </TableCell>
                <TableCell data-testid="text-passes-count">{user.passesCount}</TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => onViewDetails?.(user.id)}
                      data-testid={`button-view-user-${user.id}`}
                    >
                      <Eye className="w-4 h-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => onDelete?.(user.id)}
                      data-testid={`button-delete-user-${user.id}`}
                    >
                      <Trash2 className="w-4 h-4" />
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
