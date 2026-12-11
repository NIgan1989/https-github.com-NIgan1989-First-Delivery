
import { createClient } from '@supabase/supabase-js';
import { Equipment, EquipmentType, User, UserRole, RentRequest, RequestStatus, WaybillData } from '../types';
import { INITIAL_EQUIPMENT } from './mockService';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || 'https://nwahyvlvdnhkdspcdkhe.supabase.co').trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im53YWh5dmx2ZG5oa2RzcGNka2hlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcwNzY3OTMsImV4cCI6MjA4MjY1Mjc5M30.2ppnwTUbUZdSJKBqrovC5z1UNFKakxU1dCTFXpyDM5I').trim();

console.log('🔌 Supabase Config:', {
  url: supabaseUrl,
  keyPrefix: supabaseAnonKey?.substring(0, 10) + '...'
});

// Read before createClient: supabase-js strips the token from the URL while it starts up,
// so later code can no longer tell that the page was opened from a "reset password" email.
export const OPENED_FROM_RECOVERY_LINK =
  typeof window !== 'undefined' && /type=recovery/.test(window.location.hash);

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});

// Fallback REST Login
export const signInWithRest = async (email: string, password: string) => {
  // SELF-HEALING: Clear potential stale sessions before login attempt
  localStorage.removeItem('sb-nwahyvlvdnhkdspcdkhe-auth-token'); 

  const response = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: {
      'apikey': supabaseAnonKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ email, password })
  });

  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(data.msg || data.error_description || 'Authentication failed');
  }

  // Manually set session
  const { error } = await supabase.auth.setSession({
    access_token: data.access_token,
    refresh_token: data.refresh_token
  });

  if (error) throw error;
  
  return { data, error: null };
};

// Helper to map DB profile to User type, handling both snake_case and camelCase
const mapProfile = (data: any): User => ({
  id: data.id,
  name: data.name,
  email: data.email,
  role: data.role as UserRole,
  // Handle both companyName (from screenshot) and company_name (standard)
  companyName: data.companyName || data.company_name,
  phone: data.phone,
  // Handle both avatarUrl and avatar_url
  avatarUrl: data.avatarUrl || data.avatar_url,
  jobTitle: data.job_title,
  city: data.city
});

export const getProfile = async (userId: string): Promise<User | null> => {
  try {
    const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle(); 
    if (error) throw error;
    if (!data) return null;
    return mapProfile(data);
  } catch (err) {
    // Silent fail for profile fetch, might be anon user or network issue
    return null;
  }
};

export const getAllProfiles = async (): Promise<User[]> => {
    try {
        // Fetch ALL profiles including admins so everyone is visible
        const { data, error } = await supabase.from('profiles').select('*');
        if (error) throw error;
        if (!data) return [];
        return data.map(mapProfile);
    } catch (e) {
        console.error("Failed to fetch all profiles", e);
        return [];
    }
}

export const updateProfile = async (userId: string, updates: Partial<User>) => {
  const dbUpdates: any = { updated_at: new Date().toISOString() };
  if (updates.name !== undefined) dbUpdates.name = updates.name;
  
  if (updates.companyName !== undefined) {
      dbUpdates.company_name = updates.companyName;
  }
  
  if (updates.phone !== undefined) dbUpdates.phone = updates.phone;
  if (updates.email !== undefined) dbUpdates.email = updates.email;
  if (updates.jobTitle !== undefined) dbUpdates.job_title = updates.jobTitle;
  if (updates.city !== undefined) dbUpdates.city = updates.city;
  
  if (updates.avatarUrl !== undefined) {
      dbUpdates.avatar_url = updates.avatarUrl;
  }
  
  await supabase.from('profiles').update(dbUpdates).eq('id', userId);
};

export const mapEquipment = (dbItem: any): Equipment => {
  let type = dbItem.type as EquipmentType;
  
  // ПРИНУДИТЕЛЬНОЕ ИСПРАВЛЕНИЕ: Если в базе Газель все еще в спецтехнике, переносим в Машины
  if (type !== EquipmentType.PARTNER && dbItem.name && dbItem.name.toLowerCase().includes('газель')) {
    type = EquipmentType.CARS;
  }

  return {
    id: dbItem.id,
    name: dbItem.name,
    type: type,
    description: dbItem.description,
    pricePerHour: dbItem.price_per_day, 
    imageUrl: (dbItem.images && dbItem.images[0]) || dbItem.image_url,
    images: dbItem.images && dbItem.images.length ? dbItem.images : (dbItem.image_url ? [dbItem.image_url] : []),
    isAvailable: dbItem.is_available,
    aiSummary: dbItem.ai_summary,
    lastMaintenanceDate: dbItem.last_maintenance_date,
    maintenanceHistory: dbItem.maintenance_history || [],
    city: dbItem.city,
    name_kz: dbItem.name_kz || undefined,
    name_en: dbItem.name_en || undefined,
    description_kz: dbItem.description_kz || undefined,
    description_en: dbItem.description_en || undefined,
    latitude: dbItem.latitude ?? undefined,
    longitude: dbItem.longitude ?? undefined,
    partnerName: dbItem.partner_name || undefined
  };
};

export const fetchEquipment = async (): Promise<Equipment[] | null> => {
  try {
    const [{ data, error }, contracts] = await Promise.all([
      supabase.from('equipment').select('*').order('created_at', { ascending: false }),
      // Admin-only table (RLS): partners simply get no rows back
      supabase.from('equipment_partner_contracts').select('equipment_id, contract_number, valid_until')
    ]);

    if (error) throw error;
    if (!data) return null;
    const byId = new Map<string, any>((contracts.data || []).map((c: any) => [c.equipment_id, c]));
    return data.map((row: any) => {
      const eq = mapEquipment(row);
      const c = byId.get(eq.id);
      if (c) { eq.partnerContract = c.contract_number || undefined; eq.partnerContractUntil = c.valid_until || undefined; }
      return eq;
    });
  } catch (err: any) {
    console.warn("Supabase fetch error (falling back to mocks):", err.message || JSON.stringify(err));
    return null;
  }
};

const partnerColumns = (item: Omit<Equipment, 'id'>) => ({
  partner_name: item.type === EquipmentType.PARTNER ? (item.partnerName || null) : null
});

/** Contract number / end date live in an admin-only table so partners can't read them via the API */
const savePartnerContract = async (id: string, item: Omit<Equipment, 'id'>) => {
  const hasContract = item.type === EquipmentType.PARTNER && (item.partnerContract || item.partnerContractUntil);
  const { error } = hasContract
    ? await supabase.from('equipment_partner_contracts').upsert({
        equipment_id: id,
        contract_number: item.partnerContract || null,
        valid_until: item.partnerContractUntil || null,
        updated_at: new Date().toISOString()
      }, { onConflict: 'equipment_id' })
    : await supabase.from('equipment_partner_contracts').delete().eq('equipment_id', id);
  if (error) throw error;
};

export const createEquipment = async (item: Omit<Equipment, 'id'>) => {
  const { data, error } = await supabase.from('equipment').insert({
    id: crypto.randomUUID(),
    name: item.name,
    type: item.type,
    description: item.description,
    price_per_day: item.pricePerHour,
    image_url: item.imageUrl,
    images: item.images && item.images.length ? item.images : (item.imageUrl ? [item.imageUrl] : []),
    is_available: item.isAvailable,
    last_maintenance_date: item.lastMaintenanceDate,
    maintenance_history: item.maintenanceHistory || [],
    city: item.city,
    ...partnerColumns(item)
  }).select().single();
  if (error) throw error;
  await savePartnerContract(data.id, item);
  return mapEquipment(data);
};

export const updateEquipmentInDb = async (item: Equipment) => {
  const { error } = await supabase.from('equipment').update({
    name: item.name,
    type: item.type,
    description: item.description,
    price_per_day: item.pricePerHour,
    image_url: item.imageUrl,
    images: item.images && item.images.length ? item.images : (item.imageUrl ? [item.imageUrl] : []),
    is_available: item.isAvailable,
    ai_summary: item.aiSummary,
    last_maintenance_date: item.lastMaintenanceDate,
    maintenance_history: item.maintenanceHistory,
    city: item.city,
    ...partnerColumns(item)
  }).eq('id', item.id);
  if (error) throw error;
  await savePartnerContract(item.id, item);
};

export const deleteEquipmentFromDb = async (id: string) => {
  await supabase.from('equipment').delete().eq('id', id);
};

export const fetchRequests = async (): Promise<RentRequest[]> => {
  try {
    const { data: requests, error } = await supabase.from('requests').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    if (!requests || requests.length === 0) return [];

    const userIds = [...new Set(requests.map(r => r.user_id))];
    const equipmentIds = [...new Set(requests.map(r => r.equipment_id))];

    // OPTIMIZATION: Run fetches in parallel to avoid waterfall
    const [profilesResult, equipmentResult] = await Promise.all([
        userIds.length > 0 ? supabase.from('profiles').select('*').in('id', userIds) : Promise.resolve({ data: [] }),
        equipmentIds.length > 0 ? supabase.from('equipment').select('id, name, type').in('id', equipmentIds) : Promise.resolve({ data: [] })
    ]);

    const profiles = profilesResult.data || [];
    const equipment = equipmentResult.data || [];

    const profileMap = new Map<string, any>(profiles.map(p => [p.id, mapProfile(p)]));
    const equipmentMap = new Map<string, any>(equipment.map(e => [e.id, e]));

    return requests.map(r => {
      const prof = profileMap.get(r.user_id) as User | undefined;
      const equip = equipmentMap.get(r.equipment_id);
      return {
        id: r.id,
        equipmentId: r.equipment_id,
        userId: r.user_id,
        status: r.status as RequestStatus,
        startDate: r.start_date,
        endDate: r.end_date,
        totalPrice: r.total_price,
        rentDetails: r.rent_details,
        workSite: r.work_site || undefined,
        equipmentName: equip?.name || 'Техника',
        equipmentType: equip?.type as EquipmentType || EquipmentType.HEAVY,
        userName: prof?.name || 'Заказчик',
        userCompany: prof?.companyName,
        userJobTitle: prof?.jobTitle,
        userPhone: prof?.phone,
        waybillData: r.waybill_data // Map JSONB field to TS interface
      };
    });
  } catch (err: any) {
    console.error("Error fetching requests:", err.message || JSON.stringify(err));
    return [];
  }
};

export const createRequestInDb = async (req: any) => {
  const row: any = {
    user_id: req.userId,
    equipment_id: req.equipmentId,
    status: 'PENDING',
    start_date: req.startDate,
    end_date: req.endDate,
    total_price: req.totalPrice,
    rent_details: req.rentDetails,
    work_site: req.workSite || null
  };
  const { data, error } = await supabase.from('requests').insert(row).select().single();
  if (error) throw error;
  return data;
};

export const updateRequestInDb = async (id: string, updates: any) => {
  const dbUpdates: any = {};
  if (updates.startDate) dbUpdates.start_date = updates.startDate;
  if (updates.endDate) dbUpdates.end_date = updates.endDate;
  if (updates.totalPrice) dbUpdates.total_price = updates.totalPrice;
  if (updates.rentDetails) dbUpdates.rent_details = updates.rentDetails;
  if (updates.workSite !== undefined) dbUpdates.work_site = updates.workSite || null;
  await supabase.from('requests').update(dbUpdates).eq('id', id);
};

export const updateRequestStatusInDb = async (id: string, status: RequestStatus) => {
  await supabase.from('requests').update({ status }).eq('id', id);
};

export const updateWaybillDataInDb = async (requestId: string, data: WaybillData) => {
    const { error } = await supabase.from('requests').update({ waybill_data: data }).eq('id', requestId);
    if (error) throw error;
};
