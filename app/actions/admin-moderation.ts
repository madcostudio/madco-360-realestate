'use server';

import { createClient, createAdminClient } from '@/lib/supabase/server';
import { AdminPropertyData } from '@/lib/mock-data';

async function requireAdmin(): Promise<{ userId: string }> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('Unauthorized: sign in required.');
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profileError || profile?.role !== 'admin') {
    throw new Error('Forbidden: admin access required.');
  }

  return { userId: user.id };
}

export interface AdminDashboardData {
  properties: AdminPropertyData[];
  totalListings: number;
  pendingCount: number;
  publishedCount: number;
  enquiriesCount: number;
  recentEnquiries: Array<{
    id: string;
    visitor_name: string;
    visitor_phone: string;
    visitor_email?: string;
    message: string;
    status: string;
    created_at: string;
    property_id: string;
  }>;
}

export async function fetchAdminDashboardDataAction(): Promise<AdminDashboardData> {
  await requireAdmin();
  const supabase = createAdminClient();

  // 1. Fetch all properties and private owner contact numbers
  const [{ data: propertiesData }, { data: privateData }] = await Promise.all([
    supabase
      .from('properties')
      .select('*')
      .order('created_at', { ascending: false }),
    supabase
      .from('property_private')
      .select('property_id, contact_phone'),
  ]);

  const privateByPropertyId = new Map<string, string>(
    (privateData || []).map((row: any) => [row.property_id, row.contact_phone || ''])
  );

  const properties: AdminPropertyData[] = (propertiesData || []).map((p: any) => {
    let rawDesc = p.description || '';
    let metaPhone = '';
    let metaMapUrl = '';
    let metaCarpetArea = '';
    const metaMatch = rawDesc.match(/<!--\s*META:\s*([\s\S]*?)\s*-->/);
    if (metaMatch) {
      try {
        const meta = JSON.parse(metaMatch[1]);
        metaPhone = meta.contact_phone || '';
        metaMapUrl = meta.map_url || '';
        metaCarpetArea = meta.carpet_area || '';
      } catch (e) {}
      rawDesc = rawDesc.replace(metaMatch[0], '').trim();
    }

    const contact_phone = privateByPropertyId.get(p.id) || metaPhone || '';

    return {
      id: p.id,
      title: p.title,
      slug: p.slug,
      price: Number(p.price),
      bhk: Number(p.bhk),
      address: p.address,
      city: p.city,
      locality: p.locality || p.address,
      status: p.status,
      cover_image: p.cover_image,
      tour_id: p.tour_id,
      external_tour_url: p.external_tour_url || undefined,
      external_tour_provider: p.external_tour_provider || undefined,
      description: rawDesc,
      featured: Boolean(p.featured),
      contact_phone,
      map_url: p.map_url || metaMapUrl || '',
      carpet_area: p.carpet_area || metaCarpetArea || '',
      lat: p.lat,
      lng: p.lng,
      created_at: p.created_at,
    };
  });

  // 2. Fetch enquiries (with total count so dashboard doesn't cap at 10)
  const { data: enquiriesData, count: enquiriesTotalCount } = await supabase
    .from('enquiries')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .limit(50);

  const enquiriesCount = enquiriesTotalCount ?? (enquiriesData || []).length;
  const pendingCount = properties.filter((p) => p.status === 'pending' || p.status === 'draft').length;
  const publishedCount = properties.filter((p) => p.status === 'published').length;

  return {
    properties,
    totalListings: properties.length,
    pendingCount,
    publishedCount,
    enquiriesCount,
    recentEnquiries: enquiriesData || [],
  };
}

export async function updatePropertyStatusAction(
  propertyId: string,
  status: 'published' | 'pending' | 'rejected'
): Promise<{ success: boolean; error?: string }> {
  try {
    await requireAdmin();
    const supabase = createAdminClient();

    const { error } = await supabase
      .from('properties')
      .update({ status })
      .eq('id', propertyId);

    if (error) {
      console.error('Error updating property status:', error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function togglePropertyFeaturedAction(
  propertyId: string,
  featured: boolean
): Promise<{ success: boolean; error?: string }> {
  try {
    await requireAdmin();
    const supabase = createAdminClient();

    const { error } = await supabase
      .from('properties')
      .update({ featured })
      .eq('id', propertyId);

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function updatePropertyTourUrlAction(
  propertyId: string,
  externalTourUrl: string
): Promise<{ success: boolean; error?: string; provider?: string }> {
  try {
    await requireAdmin();
    const supabase = createAdminClient();
    const cleanUrl = externalTourUrl.trim();

    let provider: string | null = null;
    if (cleanUrl) {
      if (!cleanUrl.startsWith('https://')) {
        return { success: false, error: '360° Tour Link must be a valid secure URL starting with https://' };
      }
      try {
        const parsed = new URL(cleanUrl);
        const host = parsed.hostname.toLowerCase();
        if (host.includes('pano.cool')) provider = 'panocool';
        else if (host.includes('kuula')) provider = 'kuula';
        else if (host.includes('matterport')) provider = 'matterport';
        else provider = 'external';
      } catch (e) {
        return { success: false, error: 'Invalid URL format' };
      }
    }

    const { error } = await supabase
      .from('properties')
      .update({
        external_tour_url: cleanUrl || null,
        external_tour_provider: provider,
      })
      .eq('id', propertyId);

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true, provider: provider || undefined };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export interface UpdatePropertyDetailsPayload {
  title: string;
  price: number;
  bhk: number;
  address: string;
  city: string;
  locality?: string;
  status: 'draft' | 'published' | 'pending' | 'rejected';
  description?: string;
  cover_image?: string;
  featured?: boolean;
  contact_phone?: string;
  map_url?: string;
  carpet_area?: string;
}

export async function uploadPropertyImageAction(formData: FormData): Promise<{ success: boolean; url?: string; error?: string }> {
  try {
    await requireAdmin();
    const supabase = createAdminClient();
    const coverFile = formData.get('coverFile') as File | null;
    const propertyId = formData.get('propertyId') as string;

    if (!coverFile || !propertyId) {
      return { success: false, error: 'Missing file or property ID' };
    }

    const fileExt = coverFile.name.split('.').pop() || 'jpg';
    const filePath = `covers/${propertyId}-${Date.now()}.${fileExt}`;
    const arrayBuffer = await coverFile.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const { data: uploadData, error: uploadErr } = await supabase.storage
      .from('property-media')
      .upload(filePath, buffer, {
        contentType: coverFile.type || 'image/jpeg',
        upsert: true,
      });

    if (uploadErr) {
      return { success: false, error: uploadErr.message };
    }

    if (uploadData) {
      const { data: publicUrlData } = supabase.storage
        .from('property-media')
        .getPublicUrl(uploadData.path);
      
      if (publicUrlData?.publicUrl) {
        return { success: true, url: publicUrlData.publicUrl };
      }
    }

    return { success: false, error: 'Failed to retrieve public URL' };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function updatePropertyDetailsAction(
  propertyId: string,
  payload: UpdatePropertyDetailsPayload
): Promise<{ success: boolean; error?: string }> {
  try {
    await requireAdmin();
    const supabase = createAdminClient();

    const cleanDescription = (payload.description || '')
      .replace(/\s*<!--\s*META:\s*[\s\S]*?\s*-->\s*/g, '')
      .trim();

    const { error } = await supabase
      .from('properties')
      .update({
        title: payload.title,
        price: payload.price,
        bhk: payload.bhk,
        address: payload.address,
        city: payload.city,
        locality: payload.locality || payload.address,
        status: payload.status,
        description: cleanDescription,
        cover_image: payload.cover_image,
        featured: payload.featured,
        map_url: payload.map_url || null,
        carpet_area: payload.carpet_area || null,
      })
      .eq('id', propertyId);

    if (error) {
      console.error('Error updating property details:', error);
      return { success: false, error: error.message };
    }

    const { error: privateError } = await supabase
      .from('property_private')
      .upsert(
        {
          property_id: propertyId,
          contact_phone: payload.contact_phone?.trim() || null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'property_id' }
      );

    if (privateError) {
      console.error('Error updating property_private:', privateError);
      return { success: false, error: privateError.message };
    }

    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

