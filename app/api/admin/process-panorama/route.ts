import { NextRequest, NextResponse } from 'next/server';
import { processPanorama } from '@/lib/panorama-pipeline';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (profileError || profile?.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;
    const tourId = formData.get('tourId') as string;
    const sceneId = formData.get('sceneId') as string;

    if (!file || !tourId || !sceneId) {
      return NextResponse.json({ error: 'Missing required parameters' }, { status: 400 });
    }

    const levels = await processPanorama(file, tourId, sceneId);
    return NextResponse.json({ levels });
  } catch (error: any) {
    console.error('Error processing panorama:', error);
    return NextResponse.json({ error: error.message || 'Processing failed' }, { status: 500 });
  }
}
