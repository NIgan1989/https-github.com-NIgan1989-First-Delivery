
export enum UserRole {
  ADMIN = 'ADMIN',
  PARTNER = 'PARTNER'
}

export enum EquipmentType {
  HEAVY = 'HEAVY', // ГПМ (Грузоподъемные машины)
  LIGHT = 'LIGHT', // Спецтехника
  CARS = 'CARS'    // Машины (Пикапы, Газели)
}

export enum RequestStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED'
}

export interface User {
  id: string;
  name: string;
  role: UserRole;
  companyName?: string;
  avatarUrl?: string;
  phone?: string;
  email?: string;
  jobTitle?: string;
}

export interface MaintenanceRecord {
  date: string;       // ISO String
  description: string; // Что было сделано
  cost?: number;      // Опционально: стоимость работ
}

export interface Equipment {
  id: string;
  name: string;
  type: EquipmentType;
  description: string;
  pricePerHour: number; // Changed from pricePerDay to Hourly rate
  imageUrl: string;
  isAvailable: boolean;
  aiSummary?: string;
  lastMaintenanceDate?: string; // ISO Date string
  maintenanceHistory?: MaintenanceRecord[]; // История ТО
}

export interface WaybillData {
  driverName: string;
  licenseNumber: string;
  mechanicName: string;
  dispatcherName: string;
}

export interface RentRequest {
  id: string;
  equipmentId: string;
  userId: string;
  userName: string;
  startDate: string;
  endDate: string;
  status: RequestStatus;
  totalPrice: number;
  equipmentName: string;
  equipmentType: EquipmentType;
  rentDetails: string; // e.g., "5 часов"
  waybillData?: WaybillData; // Saved waybill information
}

export interface NavItem {
  id: string;
  label: string;
  icon: string; // Using simple string identifiers for icons
}
