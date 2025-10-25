import QRCodeDisplay from '../QRCodeDisplay';

export default function QRCodeDisplayExample() {
  const mockQRUrl = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0iI2ZmZiIvPjxyZWN0IHg9IjIwIiB5PSIyMCIgd2lkdGg9IjE2MCIgaGVpZ2h0PSIxNjAiIGZpbGw9IiMwMDAiLz48cmVjdCB4PSI0MCIgeT0iNDAiIHdpZHRoPSIxMjAiIGhlaWdodD0iMTIwIiBmaWxsPSIjZmZmIi8+PHRleHQgeD0iMTAwIiB5PSIxMTAiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIyNCIgdGV4dC1hbmNob3I9Im1pZGRsZSI+UVI8L3RleHQ+PC9zdmc+';

  return (
    <QRCodeDisplay
      qrCodeUrl={mockQRUrl}
      carNumber="ABC 1234"
      carBrand="Toyota Camry"
      ownerName="Ivan Petrov"
      vipLodgeNumber="VIP-42"
      passDate="2025-10-25"
      onDownload={() => console.log('Download QR')}
      onPrint={() => console.log('Print QR')}
    />
  );
}
