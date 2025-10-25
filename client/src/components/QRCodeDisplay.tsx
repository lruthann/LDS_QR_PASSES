import { Card } from "@/components/ui/card";
import { Download, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

interface QRCodeDisplayProps {
  qrCodeUrl: string;
  carNumber: string;
  carBrand: string;
  ownerName: string;
  vipLodgeNumber: string;
  passDate: string;
  onDownload?: () => void;
  onPrint?: () => void;
}

export default function QRCodeDisplay({
  qrCodeUrl,
  carNumber,
  carBrand,
  ownerName,
  vipLodgeNumber,
  passDate,
  onDownload,
  onPrint,
}: QRCodeDisplayProps) {
  return (
    <Card className="max-w-md mx-auto p-8" data-testid="card-qr-display">
      <div className="text-center space-y-6">
        <div>
          <h2 className="text-2xl font-bold mb-2">Vehicle Pass</h2>
          <p className="text-sm text-muted-foreground">VIP Lodge Access</p>
        </div>

        <div className="bg-white p-4 rounded-md inline-block">
          <img
            src={qrCodeUrl}
            alt="QR Code"
            className="w-48 h-48"
            data-testid="img-qr-code"
          />
        </div>

        <div className="space-y-4 text-left">
          <div className="border-t pt-4">
            <p className="text-sm text-muted-foreground mb-1">License Plate</p>
            <p className="text-xl font-mono font-bold tracking-wider uppercase" data-testid="text-qr-car-number">
              {carNumber}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-muted-foreground mb-1">Owner</p>
              <p className="font-medium" data-testid="text-qr-owner">{ownerName}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-1">Car Brand</p>
              <p className="font-medium" data-testid="text-qr-brand">{carBrand}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-muted-foreground mb-1">VIP Lodge</p>
              <p className="font-medium" data-testid="text-qr-vip">{vipLodgeNumber}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground mb-1">Valid Date</p>
              <p className="font-medium" data-testid="text-qr-date">{passDate}</p>
            </div>
          </div>
        </div>

        <div className="flex gap-2 pt-4 border-t">
          <Button
            variant="outline"
            className="flex-1"
            onClick={onDownload}
            data-testid="button-download-qr"
          >
            <Download className="w-4 h-4 mr-2" />
            Download
          </Button>
          <Button
            variant="outline"
            className="flex-1"
            onClick={onPrint}
            data-testid="button-print-qr"
          >
            <Printer className="w-4 h-4 mr-2" />
            Print
          </Button>
        </div>
      </div>
    </Card>
  );
}
