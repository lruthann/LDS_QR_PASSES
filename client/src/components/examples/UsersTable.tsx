import UsersTable from '../UsersTable';

export default function UsersTableExample() {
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
      fullName: 'Admin User',
      telegramId: '@admin',
      vipLodgeNumber: 'VIP-01',
      role: 'admin',
      passesCount: 0,
    },
  ];

  return (
    <UsersTable
      users={mockUsers}
      onViewDetails={(id) => console.log('View user:', id)}
      onDelete={(id) => console.log('Delete user:', id)}
    />
  );
}
