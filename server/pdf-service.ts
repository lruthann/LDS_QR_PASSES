import { jsPDF } from "jspdf";
import { qrService } from "./qr-service";
import type { PassRequest } from "@shared/schema";

export class PDFService {
  async generatePassPDF(pass: PassRequest): Promise<Buffer> {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    // Generate QR code
    const qrBuffer = await qrService.generateQRCodeBuffer(pass.id, pass.qrCode);
    const qrDataUrl = `data:image/png;base64,${qrBuffer.toString('base64')}`;

    // Add only QR code, centered on page
    // A4 dimensions: 210mm x 297mm
    // QR code size: 150mm x 150mm, centered
    const pageWidth = 210;
    const pageHeight = 297;
    const qrSize = 150;
    const x = (pageWidth - qrSize) / 2;
    const y = (pageHeight - qrSize) / 2;

    doc.addImage(qrDataUrl, 'PNG', x, y, qrSize, qrSize);

    return Buffer.from(doc.output('arraybuffer'));
  }
}

export const pdfService = new PDFService();
