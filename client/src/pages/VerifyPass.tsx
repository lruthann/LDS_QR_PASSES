import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Search } from "lucide-react";
import VerificationStatus from "@/components/VerificationStatus";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

export default function VerifyPass() {
  const [qrCode, setQrCode] = useState("");
  const [verificationResult, setVerificationResult] = useState<any>(null);
  const { toast } = useToast();

  const verifyMutation = useMutation({
    mutationFn: api.verification.check,
    onSuccess: (data) => {
      setVerificationResult(data);
      if (data.isValid && data.pass) {
        markAsUsedMutation.mutate(qrCode);
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Verification failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const markAsUsedMutation = useMutation({
    mutationFn: (code: string) => api.verification.markAsUsed(code),
  });

  const handleVerify = () => {
    if (!qrCode.trim()) {
      toast({
        title: "Please enter a QR code",
        variant: "destructive",
      });
      return;
    }
    verifyMutation.mutate(qrCode);
  };

  const handleReset = () => {
    setVerificationResult(null);
    setQrCode("");
  };

  if (verificationResult) {
    return (
      <div>
        <Button
          variant="outline"
          onClick={handleReset}
          className="mb-4"
          data-testid="button-back"
        >
          Verify Another Pass
        </Button>
        <VerificationStatus
          isValid={verificationResult.isValid}
          carNumber={verificationResult.pass?.carNumber}
          carBrand={verificationResult.pass?.carBrand}
          ownerName={verificationResult.pass?.fullName}
          vipLodgeNumber="VIP-XX"
          passDate={verificationResult.pass?.passDate}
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
                <Button
                  onClick={handleVerify}
                  disabled={verifyMutation.isPending}
                  data-testid="button-verify"
                >
                  <Search className="w-4 h-4 mr-2" />
                  {verifyMutation.isPending ? 'Verifying...' : 'Verify'}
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
