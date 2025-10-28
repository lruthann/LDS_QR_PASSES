import type { PassRequest } from "@shared/schema";

export class CSVService {
  async generatePassCSV(pass: PassRequest): Promise<Buffer> {
    const csv = [
      'Поле,Значение',
      `"Пропуск на автомобиль","Доступ к VIP-ложе"`,
      `"Гос. номер","${pass.carNumber}"`,
      `"Владелец","${pass.fullName}"`,
      `"Марка авто","${pass.carBrand}"`,
      `"Дата действия","${pass.passDate}"`,
      `"Телефон","${pass.ownerPhone}"`,
      `"QR-код","${pass.qrCode}"`,
      `"ID пропуска","${pass.id}"`,
      `"Инструкция","Предъявите этот пропуск на входе. Отсканируйте QR-код для проверки."`
    ].join('\n');

    return Buffer.from('\ufeff' + csv, 'utf-8');
  }
}

export const csvService = new CSVService();
