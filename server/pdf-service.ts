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

    const qrBuffer = await qrService.generateQRCodeBuffer(pass.id, pass.qrCode);
    const qrDataUrl = `data:image/png;base64,${qrBuffer.toString('base64')}`;

    doc.setFontSize(24);
    doc.setFont('helvetica', 'bold');
    doc.text('PROPUSK NA AVTOMOBIL', 105, 20, { align: 'center' });

    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.text('Dostup k VIP-lozhe', 105, 30, { align: 'center' });

    doc.addImage(qrDataUrl, 'PNG', 55, 40, 100, 100);

    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text('GOS. NOMER', 20, 155);
    doc.setFontSize(16);
    doc.setTextColor(0, 0, 0);
    doc.setFont('courier', 'bold');
    doc.text(pass.carNumber.toUpperCase(), 20, 165);

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 100, 100);
    
    doc.text('VLADELETC', 20, 180);
    doc.setFontSize(12);
    doc.setTextColor(0, 0, 0);
    doc.text(pass.fullName, 20, 188);

    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text('MARKA AVTO', 110, 180);
    doc.setFontSize(12);
    doc.setTextColor(0, 0, 0);
    doc.text(pass.carBrand, 110, 188);

    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text('DATA DEISTVIYA', 20, 203);
    doc.setFontSize(12);
    doc.setTextColor(0, 0, 0);
    doc.text(pass.passDate, 20, 211);

    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text('TELEFON', 110, 203);
    doc.setFontSize(12);
    doc.setTextColor(0, 0, 0);
    doc.text(pass.ownerPhone, 110, 211);

    doc.setLineWidth(0.5);
    doc.line(20, 225, 190, 225);

    doc.setFontSize(9);
    doc.setTextColor(100, 100, 100);
    doc.setFont('helvetica', 'normal');
    doc.text('Predyavite etot propusk na vhode. Otskaniruite QR-kod dlya proverki.', 105, 235, { align: 'center' });
    doc.text(`ID propuska: ${pass.id}`, 105, 242, { align: 'center' });

    return Buffer.from(doc.output('arraybuffer'));
  }
}

export const pdfService = new PDFService();
