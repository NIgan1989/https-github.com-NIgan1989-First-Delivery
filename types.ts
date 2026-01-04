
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
  city?: string;
}

export interface MaintenanceRecord {
  date: string;       // ISO String
  description: string; // Что было сделано
  cost?: number;      // Опционально: стоимость работ
}

export interface Equipment {
  id: string;
  name: string;
  name_kz?: string; // Localized name
  name_en?: string; // Localized name
  type: EquipmentType;
  description: string;
  description_kz?: string; // Localized description
  description_en?: string; // Localized description
  pricePerHour: number;
  imageUrl: string;
  isAvailable: boolean;
  aiSummary?: string;
  lastMaintenanceDate?: string;
  maintenanceHistory?: MaintenanceRecord[];
  city?: string; // City filter
  latitude?: number; // Geolocation
  longitude?: number; // Geolocation
}

export interface WaybillData {
  driverName: string;
  licenseNumber: string;
  mechanicName: string;
  dispatcherName: string;
  series?: string;
  speedometerStart?: string;
  speedometerEnd?: string;
  fuelIssued?: string;
  fuelStart?: string;
  fuelEnd?: string;
  notes?: string;
}

export interface RentRequest {
  id: string;
  equipmentId: string;
  userId: string;
  userName: string;
  userPhone?: string;
  userCompany?: string; // New field
  userJobTitle?: string; // New field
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
