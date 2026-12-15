import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase, createSecureClient } from '@/utils/supabase';
import { useEffect } from 'react';
import { uploadToCloudinary } from '@/utils/cloudinary';
import { ANIMAL_DATA_ID } from '@/lib/seo-core.js';
import { takeListingPrefetch } from '@/lib/listingPrefetch.js';

export type Animal = {
  id: string;
  created_at: string;
  type: 'dog' | 'cat';
  gender: 'male' | 'female';
  photo_url: string | null;
  location_name: string;
  description: string | null;
  reporter_name: string | null;
  is_adopted: boolean;
  adopted_at: string | null;
  user_id: string | null;
  contact_number: string | null;
  reaction_count: number;
  comment_count: number;
  post_type: 'adopt' | 'lost';
};

export function useAnimals(filters?: { type?: string; gender?: string; status?: string; search?: string; post_type?: string }) {
  const queryClient = useQueryClient();

  // Realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel('animals-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'animals' }, () => {
        queryClient.invalidateQueries({ queryKey: ['animals'] });
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [queryClient]);

  return useQuery({
    queryKey: ['animals', filters],
    queryFn: async () => {
      // Listing pages start their default query from an inline script, before this code loads
      const prefetched = await takeListingPrefetch(filters)?.catch(() => null);
      if (prefetched) {
        return prefetched.map((animal: Record<string, any>) => ({
          ...animal,
          reaction_count: animal.reaction_count?.[0]?.count || 0,
          comment_count: animal.comment_count?.[0]?.count || 0,
        })) as Animal[];
      }

      let query = supabase.from('animals').select('*, reaction_count:animal_reactions(count), comment_count:animal_comments(count)').order('created_at', { ascending: false });

      if (filters?.type && filters.type !== 'all') {
        query = query.eq('type', filters.type);
      }
      if (filters?.gender && filters.gender !== 'all') {
        query = query.eq('gender', filters.gender);
      }
      if (filters?.status === 'adopted') {
        query = query.eq('is_adopted', true);
      } else if (filters?.status === 'waiting') {
        query = query.eq('is_adopted', false);
      }
      if (filters?.post_type && filters.post_type !== 'all') {
        query = query.eq('post_type', filters.post_type);
      }
      if (filters?.search) {
        query = query.or(`location_name.ilike.%${filters.search}%,description.ilike.%${filters.search}%`);
      }

      const { data, error } = await query;
      if (error) throw error;
      
      const formattedData = (data as any[]).map(animal => ({
        ...animal,
        reaction_count: animal.reaction_count?.[0]?.count || 0,
        comment_count: animal.comment_count?.[0]?.count || 0,
      }));

      return formattedData as Animal[];
    },
  });
}

/**
 * Fetch waiting (not adopted) animals only — used for main Index view.
 */
export function useWaitingAnimals() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const channel = supabase
      .channel('animals-waiting')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'animals' }, () => {
        queryClient.invalidateQueries({ queryKey: ['animals', 'waiting'] });
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [queryClient]);

  return useQuery({
    queryKey: ['animals', 'waiting'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('animals')
        .select('*, reaction_count:animal_reactions(count), comment_count:animal_comments(count)')
        .eq('is_adopted', false)
        .eq('post_type', 'adopt')
        .order('created_at', { ascending: false });
      if (error) throw error;

      const formattedData = (data as any[]).map(animal => ({
        ...animal,
        reaction_count: animal.reaction_count?.[0]?.count || 0,
        comment_count: animal.comment_count?.[0]?.count || 0,
      }));

      return formattedData as Animal[];
    },
  });
}

/**
 * Fetch waiting lost pets — used for homepage lost pets carousel.
 */
export function useLostAnimals() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const channel = supabase
      .channel('animals-lost')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'animals' }, () => {
        queryClient.invalidateQueries({ queryKey: ['animals', 'lost'] });
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [queryClient]);

  return useQuery({
    queryKey: ['animals', 'lost'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('animals')
        .select('*, reaction_count:animal_reactions(count), comment_count:animal_comments(count)')
        .eq('is_adopted', false)
        .eq('post_type', 'lost')
        .order('created_at', { ascending: false });
      if (error) throw error;

      const formattedData = (data as any[]).map(animal => ({
        ...animal,
        reaction_count: animal.reaction_count?.[0]?.count || 0,
        comment_count: animal.comment_count?.[0]?.count || 0,
      }));

      return formattedData as Animal[];
    },
  });
}

/**
 * The pet row that api/animal-page.js embeds in /animals/:id, read once, so the
 * detail page renders straight away instead of waiting for a second fetch.
 */
function takeEmbeddedAnimal(id: string): Animal | undefined {
  if (typeof document === 'undefined') return undefined;
  const el = document.getElementById(ANIMAL_DATA_ID);
  if (!el) return undefined;
  el.remove();
  try {
    const animal = JSON.parse(el.textContent || 'null') as Animal | null;
    return animal?.id === id ? animal : undefined;
  } catch {
    return undefined;
  }
}

export function useAnimal(id: string) {
  return useQuery({
    queryKey: ['animals', id],
    // Rendered from the embedded row first; React Query still refetches it in the background.
    initialData: () => takeEmbeddedAnimal(id),
    initialDataUpdatedAt: 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('animals')
        .select('*, reaction_count:animal_reactions(count), comment_count:animal_comments(count)')
        .eq('id', id)
        // maybeSingle: a missing/deleted post is "no data", not an error. With .single() it
        // was a 406 error that React Query retried 3 times (~8s) before showing "not found".
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;

      const animal = data as Record<string, any>;
      return {
        ...animal,
        reaction_count: animal.reaction_count?.[0]?.count || 0,
        comment_count: animal.comment_count?.[0]?.count || 0,
      } as Animal;
    },
    enabled: !!id,
  });
}

/**
 * Pets similar to `animal` for the detail page: same type (dog/cat) and post type
 * (adopt/lost), not yet adopted/reunited, newest first, with ones from the same
 * location moved to the front.
 */
export function useRelatedAnimals(animal: Pick<Animal, 'id' | 'type' | 'post_type' | 'location_name'> | undefined, limit = 12) {
  return useQuery({
    queryKey: ['animals', 'related', animal?.id, limit],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('animals')
        .select('id, created_at, type, gender, photo_url, location_name, description, is_adopted, post_type')
        .eq('type', animal!.type)
        .eq('post_type', animal!.post_type)
        .eq('is_adopted', false)
        .neq('id', animal!.id)
        .order('created_at', { ascending: false })
        .limit(limit);
      if (error) throw error;

      const place = animal!.location_name.trim().toLowerCase();
      const rows = (data ?? []) as Pick<Animal, 'id' | 'created_at' | 'type' | 'gender' | 'photo_url' | 'location_name' | 'description' | 'is_adopted' | 'post_type'>[];
      const sameArea = rows.filter(a => a.location_name.trim().toLowerCase() === place);
      return [...sameArea, ...rows.filter(a => !sameArea.includes(a))];
    },
    enabled: !!animal,
    staleTime: 60 * 1000,
  });
}

export function useReportAnimal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ userToken, ...animal }: {
      type: string;
      gender: string;
      photo_url?: string;
      location_name: string;
      description?: string;
      reporter_name?: string;
      user_id?: string;
      contact_number?: string;
      post_type?: string;
      userToken: string;
    }) => {
      // Insert with the user_token header — RLS only allows posting as yourself
      const secureClient = createSecureClient(userToken);
      const { data, error } = await secureClient.from('animals').insert([animal]).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['animals'] }),
  });
}

/**
 * Update an animal post — only the owner should call this.
 * Uses createSecureClient with user_token header for SERVER-SIDE ownership verification.
 * The RLS policy checks x-user-token against the user's secret in the DB.
 */
export function useUpdateAnimal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, userToken, updates }: {
      id: string;
      userToken: string;
      updates: Partial<Pick<Animal, 'type' | 'gender' | 'photo_url' | 'location_name' | 'description' | 'post_type'>>
    }) => {
      const secureClient = createSecureClient(userToken);
      const { data, error } = await secureClient
        .from('animals')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['animals'] }),
  });
}

/**
 * Mark an animal as adopted — only the post creator should call this.
 * Uses secure client with user_token for server-side ownership check.
 */
export function useMarkAdopted() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, userId, userToken, isAdopted = true }: { id: string; userId: string; userToken: string; isAdopted?: boolean }) => {
      const secureClient = createSecureClient(userToken);
      const { data, error } = await secureClient
        .from('animals')
        .update({ 
          is_adopted: isAdopted, 
          adopted_at: isAdopted ? new Date().toISOString() : null 
        })
        .eq('id', id)
        .eq('user_id', userId)
        .select();
      
      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error('Verification failed. Only the post creator can change this status.');
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['animals'] }),
  });
}


export function useUploadPhoto() {
  return useMutation({
    mutationFn: async (file: File) => {
      // Dynamically import to keep the main bundle lean
      const { compressImage, validateImageSize } = await import('@/utils/imageCompression');

      // Validate size (max 5MB)
      if (!validateImageSize(file)) {
        throw new Error('Image is too large. Maximum size is 5MB.');
      }

      // Compress to WebP (~300KB, max 1200px)
      const compressed = await compressImage(file);

      // Upload to Cloudinary instead of Supabase
      const publicUrl = await uploadToCloudinary(compressed);
      return publicUrl;
    },
  });
}

export function useAnimalStats() {
  return useQuery({
    queryKey: ['animals', 'stats'],
    queryFn: async () => {
      // Fetch ONLY the columns we need for stats, avoiding heavy descriptions and photos
      const { data, error } = await supabase
        .from('animals')
        .select('is_adopted, type, created_at, location_name, adopted_at');
      
      if (error) throw error;
      const animals = data as any[];
      const total = animals.length;
      const adopted = animals.filter(a => a.is_adopted).length;
      const waiting = total - adopted;
      const dogs = animals.filter(a => a.type === 'dog').length;
      const cats = animals.filter(a => a.type === 'cat').length;
      const adoptionRate = total > 0 ? Math.round((adopted / total) * 100) : 0;

      // Monthly data (last 6 months)
      const now = new Date();
      const monthlyData = [];
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);
        const count = animals.filter(a => {
          const created = new Date(a.created_at);
          return created >= d && created <= monthEnd;
        }).length;
        monthlyData.push({
          month: d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
          count,
        });
      }

      // Top locations
      const locationMap: Record<string, number> = {};
      animals.forEach(a => {
        locationMap[a.location_name] = (locationMap[a.location_name] || 0) + 1;
      });
      const topLocations = Object.entries(locationMap)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 5)
        .map(([name, count]) => ({ name, count }));

      // Recently adopted
      const recentlyAdopted = animals
        .filter(a => a.is_adopted && a.adopted_at)
        .sort((a, b) => new Date(b.adopted_at!).getTime() - new Date(a.adopted_at!).getTime())
        .slice(0, 5);

      return { total, adopted, waiting, dogs, cats, adoptionRate, monthlyData, topLocations, recentlyAdopted };
    },
  });
}

/**
 * Fetch all animals belonging to a specific user.
 * Used on the Profile page to show the user's listings.
 */
export function useUserAnimals(userId: string | undefined) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!userId) return;
    const channel = supabase
      .channel('user-animals-' + userId)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'animals' }, () => {
        queryClient.invalidateQueries({ queryKey: ['animals', 'user', userId] });
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [queryClient, userId]);

  return useQuery({
    queryKey: ['animals', 'user', userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('animals')
        .select('*, reaction_count:animal_reactions(count), comment_count:animal_comments(count)')
        .eq('user_id', userId!)
        .order('created_at', { ascending: false });
      if (error) throw error;

      const formattedData = (data as any[]).map(animal => ({
        ...animal,
        reaction_count: animal.reaction_count?.[0]?.count || 0,
        comment_count: animal.comment_count?.[0]?.count || 0,
      }));

      return formattedData as Animal[];
    },
    enabled: !!userId,
  });
}

/**
 * Delete an animal post — only the owner can do this.
 * Uses createSecureClient with user_token header for SERVER-SIDE ownership verification.
 */
export function useDeleteAnimal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, userToken }: { id: string; userToken: string }) => {
      const secureClient = createSecureClient(userToken);
      const { error } = await secureClient
        .from('animals')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['animals'] }),
  });
}
