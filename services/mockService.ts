
import { User, UserRole, Equipment, EquipmentType, RentRequest, RequestStatus } from '../types';

// Константа со списком техники. Газель перенесена в раздел CARS (Машины).
export const INITIAL_EQUIPMENT: Equipment[] = [
  // --- ГПМ (HEAVY) ---
  {
    id: 'h-zoomlion-700',
    name: 'Автокран ZOOMLION ZTV700V (70т)',
    type: EquipmentType.HEAVY,
    description: 'Гос. номер: 655 FY 02. Год выпуска: 2025. Мощный автокран грузоподъемностью 70 тонн.',
    pricePerHour: 30000,
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e4/Zoomlion_mobile_crane_in_Wuhan.jpg/800px-Zoomlion_mobile_crane_in_Wuhan.jpg',
    isAvailable: true,
    lastMaintenanceDate: '2024-12-15',
    maintenanceHistory: [
      { date: '2024-12-15', description: 'Замена гидравлического масла и фильтров' },
      { date: '2024-06-10', description: 'Плановый осмотр стрелы и тросов' }
    ]
  },
  {
    id: 'h-xcmg-25',
    name: 'Автокран XCMG QY25K5-I (25т)',
    type: EquipmentType.HEAVY,
    description: 'Гос. номер: 882 ACD 02. Грузоподъемность 25т. Длина стрелы 39.5м. Идеален для строительных площадок.',
    pricePerHour: 15000,
    imageUrl: 'https://sc04.alicdn.com/kf/H84e5659d4e584a7c82664ce2fb695726x.jpg',
    isAvailable: true,
    lastMaintenanceDate: '2025-01-10',
    maintenanceHistory: [
      { date: '2025-01-10', description: 'Замена тормозных колодок' }
    ]
  },

  // --- СПЕЦТЕХНИКА (LIGHT) ---
  {
    id: 'l-jcb-3cx',
    name: 'Экскаватор-погрузчик JCB 3CX Super',
    type: EquipmentType.LIGHT,
    description: 'Гос. номер: 114 AB 02. Универсальная машина для копания, погрузки и планировки. Ковш 1.1 м³.',
    pricePerHour: 12000,
    imageUrl: 'https://img.freepik.com/free-photo/yellow-excavator-construction-site_1340-23466.jpg', 
    isAvailable: true,
    lastMaintenanceDate: '2024-11-20',
    maintenanceHistory: [
        { date: '2024-11-20', description: 'Ремонт ковша, смазка пальцев' },
        { date: '2024-08-15', description: 'Замена масла в двигателе' }
    ]
  },
  {
    id: 'l-hitachi-330',
    name: 'Гусеничный экскаватор Hitachi ZX330',
    type: EquipmentType.LIGHT,
    description: 'Гос. номер: 555 ST 02. Эксплуатационная масса 33т. Объем ковша 1.62 м³. Высокая производительность.',
    pricePerHour: 20000,
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/66/Hitachi_Zaxis_350_LC.JPG/1280px-Hitachi_Zaxis_350_LC.JPG',
    isAvailable: true,
    lastMaintenanceDate: '2024-10-05',
    maintenanceHistory: []
  },
  {
    id: 'l-shantui-sd16',
    name: 'Бульдозер Shantui SD16',
    type: EquipmentType.LIGHT,
    description: 'Гос. номер: 001 TTT 02. Тяговый класс 16т. Отвал 4.5 м³. Надежный бульдозер для перемещения грунта.',
    pricePerHour: 18000,
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/9/91/Bulldozer_Komatsu_D375A-2.jpg', 
    isAvailable: false,
    lastMaintenanceDate: '2024-12-01',
    maintenanceHistory: [
        { date: '2024-12-01', description: 'Замена гусеничной цепи' }
    ]
  },

  // --- МАШИНЫ (CARS) ---
  {
    id: 'c-gazelle-3302',
    name: 'ГАЗ-3302 "Газель"',
    type: EquipmentType.CARS, // ПРИНУДИТЕЛЬНО В МАШИНАХ
    description: 'Гос. номер: 777 KZ 02. Год выпуска: 2022. Бортовая. Удлиненная база 4.2м.',
    pricePerHour: 4000,
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/6/6f/GAZ-3302_in_Krak%C3%B3w.jpg',
    isAvailable: true,
    lastMaintenanceDate: '2025-01-20',
    maintenanceHistory: [
        { date: '2025-01-20', description: 'Плановое ТО-2' },
        { date: '2024-10-10', description: 'Замена сцепления' }
    ]
  },
  {
    id: 'c-toyota-hilux',
    name: 'Toyota Hilux Pickup',
    type: EquipmentType.CARS,
    description: 'Гос. номер: 099 KKA 02. Проходимый пикап для перевозки инструментов и малых грузов.',
    pricePerHour: 5000,
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/2/27/Toyota_Hilux_Double_Cab_2.4_D-4D_4WD_Comfort_%28VIII%2C_Facelift%29_%E2%80%93_f_17042022.jpg',
    isAvailable: true,
    lastMaintenanceDate: '2025-01-05',
    maintenanceHistory: [
         { date: '2025-01-05', description: 'Замена масла и фильтров' }
    ]
  },
  {
    id: 'c-jac-t6',
    name: 'JAC T6 Pickup',
    type: EquipmentType.CARS,
    description: 'Гос. номер: 123 ABC 02. Надежный пикап. Грузоподъемность до 900 кг.',
    pricePerHour: 4500,
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5a/JAC_T6.jpg/1280px-JAC_T6.jpg',
    isAvailable: true,
    lastMaintenanceDate: '2024-11-15',
    maintenanceHistory: []
  }
];

// Ключ версии для сброса кеша
const KEY_EQUIPMENT = 'first_equipment_kz_v12_history'; 
const KEY_REQUESTS = 'first_requests_kz_v11';
const KEY_USER_PARTNER = 'first_user_partner_v1';
const KEY_USER_ADMIN = 'first_user_admin_v1';

export const mockService = {
  getEquipment: (): Equipment[] => {
    const stored = localStorage.getItem(KEY_EQUIPMENT);
    if (!stored) {
      localStorage.setItem(KEY_EQUIPMENT, JSON.stringify(INITIAL_EQUIPMENT));
      return INITIAL_EQUIPMENT;
    }
    try {
      return JSON.parse(stored);
    } catch (e) {
      return INITIAL_EQUIPMENT;
    }
  },

  addEquipment: (item: Omit<Equipment, 'id'>) => {
    const current = mockService.getEquipment();
    const newItem: Equipment = { ...item, id: Date.now().toString() };
    const updated = [newItem, ...current];
    localStorage.setItem(KEY_EQUIPMENT, JSON.stringify(updated));
    return newItem;
  },

  updateEquipment: (updatedItem: Equipment) => {
    const current = mockService.getEquipment();
    const updated = current.map(e => e.id === updatedItem.id ? updatedItem : e);
    localStorage.setItem(KEY_EQUIPMENT, JSON.stringify(updated));
    return updatedItem;
  },

  deleteEquipment: (id: string) => {
    const current = mockService.getEquipment();
    const updated = current.filter(e => e.id !== id);
    localStorage.setItem(KEY_EQUIPMENT, JSON.stringify(updated));
    return updated;
  },

  login: (role: UserRole): User => {
    if (role === UserRole.ADMIN) {
      return { 
        id: 'admin1', 
        name: 'Главный Администратор', 
        role: UserRole.ADMIN,
        email: 'admin@ferst.kz',
        phone: '+7 777 000 0000'
      };
    } else {
      return { 
        id: 'user1', 
        name: 'Асқар Сұлейменов', 
        role: UserRole.PARTNER, 
        companyName: 'СтройСервис ООО',
        email: 'askar@stroyservice.kz',
        phone: '+7 701 123 4567'
      };
    }
  }
};
