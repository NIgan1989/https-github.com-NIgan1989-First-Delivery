
export enum UserRole {
  ADMIN = 'ADMIN',
  PARTNER = 'PARTNER'
}

export enum EquipmentType {
  HEAVY = 'HEAVY', // ГПМ (Грузоподъемные машины)
  LIGHT = 'LIGHT', // Спецтехника
  CARS = 'CARS',   // Машины (Пикапы, Газели)
  PARTNER = 'PARTNER' // Техника партнёров (субаренда по договору)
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
  imageUrl: string; // cover photo (first of images)
  images?: string[]; // all photos, cover first
  isAvailable: boolean;
  aiSummary?: string;
  lastMaintenanceDate?: string;
  maintenanceHistory?: MaintenanceRecord[];
  city?: string; // City filter
  latitude?: number; // Geolocation
  longitude?: number; // Geolocation
  // Sublease (type = PARTNER): who owns the machine and under which contract we rent it
  partnerName?: string;
  partnerContract?: string;
  partnerContractUntil?: string; // YYYY-MM-DD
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
  licensePlate?: string;   // overrides the plate parsed from the description
  fuelBrand?: string;      // ДТ / АИ-92 / АИ-95
  workAddress?: string;    // where the machine works
  organization?: string;   // issuing organisation printed on the form
  medicalCheck?: boolean;  // pre-trip medical check done
  techCheck?: boolean;     // pre-trip technical check done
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
  workSite?: string; // Where the machine will work (city, site, address)
  waybillData?: WaybillData; // Saved waybill information
}

export interface NavItem {
  id: string;
  label: string;
  icon: string; // Using simple string identifiers for icons
}
