import PassRequestTable from '../PassRequestTable';

export default function PassRequestTableExample() {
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
  ];

  return (
    <PassRequestTable
      passes={mockPasses}
      onViewDetails={(id) => console.log('View details:', id)}
      onDownload={(id) => console.log('Download pass:', id)}
    />
  );
}
