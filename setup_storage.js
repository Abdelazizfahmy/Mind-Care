const { existsSync } = require('node:fs');
require('dotenv').config({ path: '.env.local' });
require('dotenv').config({ path: '.env.docker' });
const { createClient } = require('@supabase/supabase-js');

const isDockerRuntime = existsSync('/.dockerenv');
const supabaseUrl =
  isDockerRuntime
    ? process.env.SUPABASE_INTERNAL_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
    : process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_INTERNAL_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const STORAGE_BUCKET = process.env.NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET || 'user-uploads';

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { autoRefreshToken: false, persistSession: false }
});

async function setupStorage() {
  console.log(`Checking if bucket "${STORAGE_BUCKET}" exists...`);
  const { data: buckets, error: listError } = await supabase.storage.listBuckets();
  
  if (listError) {
    console.error('Error listing buckets:', listError);
    return;
  }

  const bucketExists = buckets.some(b => b.name === STORAGE_BUCKET);
  if (!bucketExists) {
    console.log(`Creating public bucket "${STORAGE_BUCKET}"...`);
    const { error: createError } = await supabase.storage.createBucket(STORAGE_BUCKET, {
      public: true,
      fileSizeLimit: 52428800, // 50MB
      allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf']
    });

    if (createError) {
      console.error('Error creating bucket:', createError);
    } else {
      console.log('Bucket created successfully!');
    }
  } else {
    console.log(`Bucket "${STORAGE_BUCKET}" already exists. Making sure it is public...`);
    await supabase.storage.updateBucket(STORAGE_BUCKET, {
      public: true,
      fileSizeLimit: 52428800,
      allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf']
    });
  }
}

setupStorage();
