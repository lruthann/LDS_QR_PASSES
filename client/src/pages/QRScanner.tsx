import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { Html5Qrcode } from "html5-qrcode";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle2, XCircle, Camera, LogOut, RotateCw } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

interface ScanResult {
  success: boolean;
  carNumber?: string;
  carBrand?: string;
  fullName?: string;
  passDate?: string;
  message?: string;
}

export default function QRScanner() {
  const [, setLocation] = useLocation();
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [diagnosticInfo, setDiagnosticInfo] = useState<string>("");
  const html5QrCodeRef = useRef<Html5Qrcode | null>(null);
  const lastScanTimeRef = useRef<number>(0);
  const scannerReadyRef = useRef<boolean>(false);
  const { toast } = useToast();

  // Check authentication
  const { data: authStatus, isLoading: authLoading } = useQuery<{ isAuthenticated: boolean; controller?: { id: string; fullName: string } }>({
    queryKey: ["/api/controller/status"],
    retry: 3,
    refetchOnMount: true,
  });

  useEffect(() => {
    // Only redirect if we're sure the user is not authenticated (not just loading)
    if (!authLoading && authStatus && !authStatus.isAuthenticated) {
      setLocation("/controller-login");
    }
  }, [authStatus, authLoading, setLocation]);

  const startScanning = async () => {
    try {
      // Check if browser supports camera access
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("Ваш браузер не поддерживает доступ к камере. Попробуйте использовать Chrome или обновите браузер.");
      }

      // First, set isScanning to true to render the qr-reader div
      setIsScanning(true);

      // Wait for React to render the element and verify it exists
      let retries = 0;
      while (retries < 20) {
        await new Promise(resolve => setTimeout(resolve, 100));
        const element = document.getElementById("qr-reader");
        if (element) {
          console.log("QR reader element found after", retries * 100, "ms");
          break;
        }
        retries++;
      }

      // Verify element exists
      const qrReaderElement = document.getElementById("qr-reader");
      if (!qrReaderElement) {
        throw new Error("Не удалось создать элемент для камеры. Попробуйте перезагрузить страницу.");
      }

      // Now initialize the scanner
      const html5QrCode = new Html5Qrcode("qr-reader");
      html5QrCodeRef.current = html5QrCode;

      // Configuration for scanning
      const config = {
        fps: 10,
        qrbox: { width: 250, height: 250 },
      };

      const onScanSuccess = async (decodedText: string) => {
        // Ignore if already processing
        if (isProcessing) {
          console.log("Already processing, ignoring scan");
          return;
        }
        
        // Ignore scans in the first 1.5 seconds after camera starts (warmup period)
        if (!scannerReadyRef.current) {
          console.log("Scanner warming up, ignoring scan");
          return;
        }
        
        // Enforce minimum 2-second interval between scans
        const now = Date.now();
        const timeSinceLastScan = now - lastScanTimeRef.current;
        if (timeSinceLastScan < 2000) {
          console.log(`Scan too fast (${timeSinceLastScan}ms), ignoring`);
          return;
        }
        
        // Ignore empty or very short decoded texts
        if (!decodedText || decodedText.trim().length < 10) {
          console.log("Decoded text too short or empty, ignoring:", decodedText);
          return;
        }
        
        lastScanTimeRef.current = now;
        setIsProcessing(true);
        
        console.log("=== QR CODE SCANNED ===");
        console.log("Decoded text:", decodedText);
        console.log("Length:", decodedText.length);
        
        // Extract UUID from the text (it might be a URL or have extra text)
        // Look for UUID after /verify/ in the URL
        // Format: https://domain.com/verify/xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
        let qrCode: string | null = null;
        
        // Try to find /verify/ pattern first (most reliable)
        const verifyMatch = decodedText.match(/\/verify\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i);
        if (verifyMatch) {
          qrCode = verifyMatch[1];
        } else {
          // Fallback: try to find the LAST UUID in the string (more likely to be the actual QR code)
          const allUUIDs = decodedText.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi);
          if (allUUIDs && allUUIDs.length > 0) {
            qrCode = allUUIDs[allUUIDs.length - 1];
          }
        }
        
        if (!qrCode) {
          console.log("No valid UUID found in QR code:", decodedText);
          toast({
            title: "Неверный формат",
            description: "QR-код не содержит идентификатор пропуска.",
            variant: "destructive",
          });
          setIsProcessing(false);
          return;
        }

        console.log("Valid UUID extracted:", qrCode);
        
        // Show toast to user
        toast({
          title: "QR-код распознан",
          description: `Проверяю пропуск...`,
        });

        // Stop the camera only after validating it's a proper QR code
        await html5QrCode.stop();
        setIsScanning(false);

        // Process the QR code using the extracted UUID
        await processQRCode(qrCode);
      };

      const onScanFailure = (errorMessage: string) => {
        // Log failures for debugging but don't show to user (too noisy)
        if (errorMessage && !errorMessage.includes("NotFoundException")) {
          console.debug("Scan failure:", errorMessage);
        }
      };

      // Reset scanner ready flag
      scannerReadyRef.current = false;
      lastScanTimeRef.current = 0;

      // Try method 1: Use facingMode (simpler and more compatible)
      try {
        await html5QrCode.start(
          { facingMode: "environment" },
          config,
          onScanSuccess,
          onScanFailure
        );
        
        // Wait 1.5 seconds before allowing scans (warmup period)
        setTimeout(() => {
          scannerReadyRef.current = true;
          console.log("Scanner ready for scanning");
        }, 1500);
        
        return;
      } catch (firstError) {
        console.log("Method 1 (facingMode) failed, trying method 2...", firstError);
      }

      // Try method 2: Get cameras and select one
      try {
        const cameras = await Html5Qrcode.getCameras();
        
        if (!cameras || cameras.length === 0) {
          throw new Error("No cameras found");
        }

        // Use back camera if available, otherwise use first camera
        const cameraId = cameras.length > 1 ? cameras[cameras.length - 1].id : cameras[0].id;

        await html5QrCode.start(
          cameraId,
          config,
          onScanSuccess,
          onScanFailure
        );
        
        // Wait 1.5 seconds before allowing scans (warmup period)
        setTimeout(() => {
          scannerReadyRef.current = true;
          console.log("Scanner ready for scanning");
        }, 1500);
        
        return;
      } catch (secondError) {
        console.log("Method 2 (camera selection) failed", secondError);
        throw secondError;
      }
    } catch (error: any) {
      // Reset scanning state on error
      setIsScanning(false);
      
      console.error("Camera error details:", error);
      console.error("Error name:", error?.name);
      console.error("Error message:", error?.message);
      console.error("Error stack:", error?.stack);
      console.error("Full error object:", JSON.stringify(error, null, 2));
      
      // Set diagnostic info for display
      const errorString = typeof error === 'string' ? error : (error?.toString() || 'Unknown');
      const diagnosticText = `
Тип ошибки: ${error?.name || 'Unknown'}
Сообщение: ${error?.message || errorString}
Полная ошибка: ${JSON.stringify(error, Object.getOwnPropertyNames(error))}
Браузер: ${navigator.userAgent}
HTTPS: ${window.location.protocol === 'https:' ? 'Да' : 'Нет'}
MediaDevices доступен: ${navigator.mediaDevices ? 'Да' : 'Нет'}
      `.trim();
      
      setDiagnosticInfo(diagnosticText);
      
      let errorMessage = "Не удалось запустить камеру.";
      
      if (error.name === "NotAllowedError" || error.name === "PermissionDeniedError") {
        errorMessage = "Доступ к камере запрещен. Разрешите доступ в настройках браузера.";
      } else if (error.name === "NotFoundError" || error.name === "DevicesNotFoundError") {
        errorMessage = "Камера не найдена на устройстве.";
      } else if (error.name === "NotReadableError" || error.name === "TrackStartError") {
        errorMessage = "Камера используется другим приложением.";
      } else if (error.name === "OverconstrainedError") {
        errorMessage = "Камера не поддерживает запрошенные параметры.";
      } else if (error.name === "TypeError") {
        errorMessage = "Браузер не поддерживает доступ к камере. Используйте современный браузер.";
      } else if (error.message) {
        // Show actual error message for debugging
        errorMessage = `Ошибка: ${error.message}`;
      }
      
      toast({
        title: "Ошибка камеры",
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  const stopScanning = async () => {
    if (html5QrCodeRef.current && isScanning) {
      try {
        await html5QrCodeRef.current.stop();
        setIsScanning(false);
        scannerReadyRef.current = false;
        lastScanTimeRef.current = 0;
      } catch (error) {
        console.error("Error stopping scanner:", error);
      }
    }
  };

  const processQRCode = async (qrCode: string) => {
    try {
      // Verify pass
      const verifyResponse = await fetch(`/api/verify/${qrCode}`);
      if (!verifyResponse.ok) {
        throw new Error("Пропуск не найден или недействителен");
      }
      const passData = await verifyResponse.json();

      // Mark as used
      const useResponse = await fetch(`/api/verify/${qrCode}/use`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          verifiedBy: authStatus?.controller?.fullName || "Контролер",
        }),
      });
      
      if (!useResponse.ok) {
        const error = await useResponse.json();
        throw new Error(error.error || "Не удалось отметить пропуск как использованный");
      }

      // Show success
      setScanResult({
        success: true,
        carNumber: passData.pass.carNumber,
        carBrand: passData.pass.carBrand,
        fullName: passData.pass.fullName,
        passDate: passData.pass.passDate,
      });

      // Play success sound (optional)
      playSuccessSound();
    } catch (error: any) {
      // Show error
      setScanResult({
        success: false,
        message: error.message || "Пропуск недействителен или уже использован",
      });

      // Play error sound (optional)
      playErrorSound();
    } finally {
      setIsProcessing(false);

      // Auto-reset after 5 seconds
      setTimeout(() => {
        setScanResult(null);
      }, 5000);
    }
  };

  const playSuccessSound = () => {
    const audio = new Audio("data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBzV+0fPTgjMGHm7A7+OZSA0PVajm7q1aFw1Kn+HyvGsgBzF6zfLZhTMGH23A7uaXRw0PVajm7axaFw1Kn+HyvGsgBzF6zfLZhTMGH23A7uaXRw0PVajm7axaFw1Kn+HyvGsgBzF6zfLZhTMGH23A7uaXRw0PVajm7axaFw1Kn+HyvGsgBzF6zfLZhTMGH23A7uaXRw0PVajm7axaFw1Kn+HyvGsgBzF6zfLZhTMGH23A7uaXRw0PVajm7axaFw1Kn+HyvGsgBzF6zfLZhTMGH23A7uaXRw0PVajm7axaFw1Kn+HyvGsgBzF6zfLZhTMGH23A7uaXRw0PVajm7axaFw1Kn+HyvGsgBzF6zfLZhTMGH23A7uaXRw0PVajm7axaFw1Kn+HyvGsgBzF6zfLZhTMGH23A7uaXRw0PVajm7axaFw1Kn+HyvGsgBzF6zfLZhTMGH23A7uaXRw==");
    audio.play().catch(() => {});
  };

  const playErrorSound = () => {
    const audio = new Audio("data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACAgYSEhYaGh4eIiYmKiouLjI2Njo+PkJCRkpKTlJSVlZaXl5iYmZqam5ucnZ2en5+goaGio6OkpaWmp6eoqKmqqayrrK2trq+vsbGysrO0tLW1t7e4ubq6u7y8vb6+v8DBwcPDxMXFxsfHyMnJysrLzM3Nzs/P0NDR0tLT1NTV1dbX19jY2dra29zd3d7f3+Dh4uLj4+Tk5ebm5+jp6err7Ozt7u7v8PDx8vLz9PX19vf3+Pj5+fr6+/z8/f39/v7///////8AAP///////v79/f38+/v6+vn5+Pj39vb19PTz8vLx8O/v7u3s7Ovq6ujn5ubk5OPi4uHg4N/e3t3c29vZ2djX19bV1NPT0tHQ0M/Ozc3My8rJycjHx8bFxMPDwsHAv769vLy7urm5uLa2tbS0srGxr6+urayrq6qop6enpqSko6KioKCfnp6dnJuamZmYlpaVlJOTkpCPjY2MjIqJh4aGhIODgYCA/////P38/Pr5+Pf29fTz8fDv7uzs6+nm5+bl5OPi4N/e3dza2djX1tXU0tHQz83My8nIx8bEw8K/vry7ubm2tbSzsK+urKqpqKakop+dnJqYl5WTkY+NjIqHhoSCgH5+fHp6eHV0c3Bva2lmZGNhXVxbWFZVUlBOTElGREJAQD0=" );
    audio.play().catch(() => {});
  };

  const handleLogout = async () => {
    try {
      await stopScanning();
      await fetch("/api/controller/logout", { method: "POST" });
      setLocation("/controller-login");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const resetScanner = async () => {
    setScanResult(null);
    setIsProcessing(false);
    setDiagnosticInfo("");
    scannerReadyRef.current = false;
    lastScanTimeRef.current = 0;
    // Restart scanning automatically
    await startScanning();
  };

  // Show loading while checking authentication
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Загрузка...</p>
        </div>
      </div>
    );
  }

  if (!authStatus?.isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-primary/5 to-background flex flex-col">
      {/* Header */}
      <div className="bg-card border-b p-4 flex justify-between items-center">
        <div>
          <h1 className="text-xl font-bold">Сканер пропусков</h1>
          <p className="text-sm text-muted-foreground">{authStatus.controller?.fullName}</p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={handleLogout}
          data-testid="button-logout"
        >
          <LogOut className="w-5 h-5" />
        </Button>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col items-center justify-center p-4">
        {!scanResult && !isScanning && (
          <Card className="w-full max-w-md p-8 text-center space-y-6">
            <div className="mx-auto w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center">
              <Camera className="w-10 h-10 text-primary" />
            </div>
            <div>
              <h2 className="text-2xl font-bold mb-2">Готов к сканированию</h2>
              <p className="text-muted-foreground mb-4">
                Нажмите кнопку для запуска камеры и сканирования QR-кода
              </p>
              <div className="bg-muted/50 p-4 rounded-lg text-sm text-left">
                <p className="font-semibold mb-2">📱 Важно:</p>
                <ul className="space-y-1 text-muted-foreground">
                  <li>• При первом запуске браузер запросит разрешение на камеру</li>
                  <li>• Нажмите "Разрешить" для доступа к камере</li>
                  <li>• Для работы требуется HTTPS соединение</li>
                </ul>
              </div>
            </div>
            <Button
              size="lg"
              className="w-full"
              onClick={startScanning}
              data-testid="button-start-scan"
            >
              <Camera className="w-5 h-5 mr-2" />
              Начать сканирование
            </Button>
            
            {diagnosticInfo && (
              <Card className="mt-4 p-4 bg-yellow-50 dark:bg-yellow-950/20 border-yellow-500">
                <h3 className="font-semibold mb-2 text-yellow-800 dark:text-yellow-200">Диагностическая информация:</h3>
                <pre className="text-xs whitespace-pre-wrap text-yellow-700 dark:text-yellow-300 font-mono">
                  {diagnosticInfo}
                </pre>
                <p className="text-xs mt-2 text-yellow-600 dark:text-yellow-400">
                  Пожалуйста, отправьте эту информацию администратору
                </p>
              </Card>
            )}
          </Card>
        )}

        {isScanning && !scanResult && (
          <div className="w-full max-w-md space-y-4">
            <Card className="p-4">
              <div id="qr-reader" className="w-full"></div>
            </Card>
            <Button
              variant="outline"
              className="w-full"
              onClick={stopScanning}
              data-testid="button-stop-scan"
            >
              Остановить сканирование
            </Button>
          </div>
        )}

        {scanResult && (
          <div className="w-full max-w-md space-y-6 animate-in fade-in zoom-in duration-300">
            {scanResult.success ? (
              <Card className="p-8 text-center space-y-6 border-green-500 bg-green-50 dark:bg-green-950/20">
                <div className="mx-auto w-32 h-32 rounded-full bg-green-500 flex items-center justify-center animate-in zoom-in duration-500">
                  <CheckCircle2 className="w-20 h-20 text-white" data-testid="icon-success" />
                </div>
                <div>
                  <h2 className="text-3xl font-bold text-green-700 dark:text-green-400 mb-4">
                    Пропуск действителен
                  </h2>
                  <div className="space-y-2 text-left bg-white dark:bg-background p-4 rounded-lg">
                    <div>
                      <p className="text-sm text-muted-foreground">Гос. номер</p>
                      <p className="text-2xl font-bold font-mono" data-testid="text-car-number">
                        {scanResult.carNumber}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Автомобиль</p>
                      <p className="text-lg font-semibold" data-testid="text-car-brand">
                        {scanResult.carBrand}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Владелец</p>
                      <p className="text-lg" data-testid="text-owner">
                        {scanResult.fullName}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Дата</p>
                      <p className="text-lg" data-testid="text-date">
                        {scanResult.passDate}
                      </p>
                    </div>
                  </div>
                </div>
              </Card>
            ) : (
              <Card className="p-8 text-center space-y-6 border-red-500 bg-red-50 dark:bg-red-950/20">
                <div className="mx-auto w-32 h-32 rounded-full bg-red-500 flex items-center justify-center animate-in zoom-in duration-500">
                  <XCircle className="w-20 h-20 text-white" data-testid="icon-error" />
                </div>
                <div>
                  <h2 className="text-3xl font-bold text-red-700 dark:text-red-400 mb-4">
                    Пропуск недействителен
                  </h2>
                  <p className="text-lg text-red-600 dark:text-red-300" data-testid="text-error-message">
                    {scanResult.message}
                  </p>
                </div>
              </Card>
            )}
            
            <Button
              size="lg"
              className="w-full"
              onClick={resetScanner}
              data-testid="button-scan-again"
            >
              <RotateCw className="w-5 h-5 mr-2" />
              Сканировать снова
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
