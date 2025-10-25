import { CheckCircle2, XCircle } from "lucide-react";
import { Card } from "@/components/ui/card";

interface VerificationStatusProps {
  isValid: boolean;
  carNumber?: string;
  carBrand?: string;
  ownerName?: string;
  vipLodgeNumber?: string;
  passDate?: string;
}

export default function VerificationStatus({
  isValid,
  carNumber,
  carBrand,
  ownerName,
  vipLodgeNumber,
  passDate,
}: VerificationStatusProps) {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      <Card className="max-w-md w-full p-8">
        <div className="flex flex-col items-center text-center">
          {isValid ? (
            <>
              <CheckCircle2 className="w-24 h-24 text-green-600 mb-6" data-testid="icon-success" />
              <h1 className="text-4xl font-bold mb-4 text-foreground" data-testid="text-status">
                Access Granted
              </h1>
              
              <Card className="w-full p-6 border rounded-md mt-4 bg-card" data-testid="card-vehicle-details">
                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">License Plate</p>
                    <p className="text-2xl font-mono font-bold tracking-wider uppercase" data-testid="text-license-plate">
                      {carNumber}
                    </p>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">Owner</p>
                      <p className="font-medium" data-testid="text-owner">{ownerName}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">Car Brand</p>
                      <p className="font-medium" data-testid="text-brand">{carBrand}</p>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">VIP Lodge</p>
                      <p className="font-medium" data-testid="text-vip-lodge">{vipLodgeNumber}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">Pass Date</p>
                      <p className="font-medium" data-testid="text-pass-date">{passDate}</p>
                    </div>
                  </div>
                </div>
              </Card>

              <div className="mt-8 pt-6 border-t w-full">
                <p className="text-sm text-muted-foreground" data-testid="text-timestamp">
                  Verified: {new Date().toLocaleString()}
                </p>
              </div>
            </>
          ) : (
            <>
              <XCircle className="w-24 h-24 text-red-600 mb-6" data-testid="icon-error" />
              <h1 className="text-4xl font-bold text-red-600" data-testid="text-access-denied">
                Access Denied
              </h1>
              <p className="text-muted-foreground mt-4" data-testid="text-invalid-message">
                This pass has already been used or is invalid
              </p>
            </>
          )}
        </div>
      </Card>
    </div>
  );
}
