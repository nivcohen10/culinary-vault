
import { createClient } from '@supabase/supabase-js';

// Use environment variables for production readiness. 
// If they aren't set, it falls back to the previous development keys.
const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://ycoiagavjsmqwycerbfv.supabase.co'; 
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inljb2lhZ2F2anNtcXd5Y2VyYmZ2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzAwMTMwMTQsImV4cCI6MjA4NTU4OTAxNH0.WAhi7he6bGkMswj5XuG-FeoehOxyqkXX99L68aeVi5g';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

/**
 * Uploads an image (File or Base64) to Supabase Storage and returns the Public URL.
 */
export const uploadImage = async (
  fileOrBase64: File | string, 
  userId: string, 
  folder: 'covers' | 'activity' = 'covers'
): Promise<string> => {
  if (!userId) {
    throw new Error("User ID is required for uploads.");
  }

  const bucket = 'recipes';
  const fileExt = typeof fileOrBase64 === 'string' ? 'jpg' : fileOrBase64.name.split('.').pop();
  const fileName = `${userId}/${folder}/${Math.random().toString(36).substring(2)}-${Date.now()}.${fileExt}`;
  
  let uploadData: any;

  if (typeof fileOrBase64 === 'string') {
    const base64Content = fileOrBase64.split(',')[1] || fileOrBase64;
    const byteCharacters = atob(base64Content);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    uploadData = new Blob([byteArray], { type: 'image/jpeg' });
  } else {
    uploadData = fileOrBase64;
  }

  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(fileName, uploadData, {
      cacheControl: '3600',
      upsert: false
    });

  if (error) {
    console.error('Storage Upload Error:', error);
    throw new Error(`Upload failed: ${error.message}`);
  }

  const { data: { publicUrl } } = supabase.storage
    .from(bucket)
    .getPublicUrl(data.path);

  return publicUrl;
};

/**
 * Deletes a file from storage given its public URL.
 */
export const deleteFileFromStorage = async (url: string): Promise<void> => {
  if (!url) return;
  
  const bucket = 'recipes';
  const bucketUrlPart = `storage/v1/object/public/${bucket}/`;
  
  if (url.includes(bucketUrlPart)) {
    const parts = url.split(bucketUrlPart);
    const path = parts[parts.length - 1];
    
    const { error } = await supabase.storage
      .from(bucket)
      .remove([path]);
      
    if (error) {
      console.error('Error deleting file from storage:', error);
    }
  }
};

/**
 * Purges all storage files for a specific user across all folders.
 */
export const purgeUserStorage = async (userId: string): Promise<void> => {
  const bucket = 'recipes';
  const folders = ['covers', 'activity'];

  for (const folder of folders) {
    const path = `${userId}/${folder}`;
    
    // List all files in the folder
    const { data: files, error: listError } = await supabase.storage
      .from(bucket)
      .list(path);

    if (listError) {
      console.warn(`Could not list files in ${path}:`, listError);
      continue;
    }

    if (files && files.length > 0) {
      const filesToRemove = files.map(f => `${path}/${f.name}`);
      const { error: removeError } = await supabase.storage
        .from(bucket)
        .remove(filesToRemove);

      if (removeError) {
        console.error(`Error removing files in ${path}:`, removeError);
      }
    }
  }
};
