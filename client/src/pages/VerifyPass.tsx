import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Search } from "lucide-react";
import VerificationStatus from "@/components/VerificationStatus";

export default function VerifyPass() {
  const [qrCode, setQrCode] = useState("");
  const [isVerified, setIsVerified] = useState(false);
  const [isValid, setIsValid] = useState(false);

  const handleVerify = () => {
    console.log('Verifying QR code:', qrCode);
    setIsVerified(true);
    setIsValid(qrCode.length > 5);
  };

  if (isVerified) {
    return (
      <div>
        <Button
          variant="outline"
          onClick={() => {
            setIsVerified(false);
            setQrCode("");
          }}
          className="mb-4"
          data-testid="button-back"
        >
          Verify Another Pass
        </Button>
        <VerificationStatus
          isValid={isValid}
          carNumber="ABC 1234"
          carBrand="Toyota Camry"
          ownerName="Ivan Petrov"
          vipLodgeNumber="VIP-42"
          passDate="2025-10-25"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold" data-testid="text-page-title">Verify Pass</h1>
        <p className="text-muted-foreground mt-1">Scan or enter QR code to verify vehicle pass</p>
      </div>

      <div className="max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle>Enter QR Code</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex gap-2">
                <Input
                  placeholder="Enter QR code or pass ID"
                  value={qrCode}
                  onChange={(e) => setQrCode(e.target.value)}
                  data-testid="input-qr-code"
                  onKeyDown={(e) => e.key === 'Enter' && handleVerify()}
                />
                <Button onClick={handleVerify} data-testid="button-verify">
                  <Search className="w-4 h-4 mr-2" />
                  Verify
                </Button>
              </div>
              <p className="text-sm text-muted-foreground">
                Enter the QR code value or scan using your device camera
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
