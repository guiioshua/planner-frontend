import { useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Gift } from "@/types";
import {
  GiftInput,
  createGift,
  deleteGiftApi,
  getGifts,
  getGiftsForInvitation,
  updateGift,
  chooseGiftApi,
  releaseGiftApi,
} from "@/lib/api";
import { mapGift, mapRsvpGift } from "@/lib/mappers";

export function useGifts() {
  const queryClient = useQueryClient();

  const giftsQuery = useQuery({
    queryKey: ["gifts"],
    queryFn: async () => {
      const data = await getGifts();
      return data.map(mapGift);
    },
  });

  const replaceGift = (updatedGift: Gift) =>
    queryClient.setQueryData<Gift[]>(["gifts"], (prev = []) =>
      prev.map((g) => (g.id === updatedGift.id ? updatedGift : g))
    );

  const addMutation = useMutation({
    mutationFn: (data: GiftInput) => createGift(data).then(mapGift),
    onSuccess: (newGift) => {
      queryClient.setQueryData<Gift[]>(["gifts"], (prev = []) => [...prev, newGift]);
    },
  });

  const updateMutation = useMutation({
    mutationFn: (payload: { id: string; data: GiftInput }) =>
      updateGift(payload.id, payload.data).then(mapGift),
    onSuccess: replaceGift,
  });

  const releaseMutation = useMutation({
    mutationFn: (id: string) => releaseGiftApi(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["gifts"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteGiftApi(id),
    onSuccess: (_, id) => {
      queryClient.setQueryData<Gift[]>(["gifts"], (prev = []) =>
        prev.filter((g) => g.id !== id)
      );
    },
  });

  const toggleVisible = useCallback(
    (id: string) => {
      const current = giftsQuery.data?.find((g) => g.id === id);
      if (!current) return;
      updateMutation.mutate({ id, data: { ...current, visible: !current.visible } });
    },
    [giftsQuery.data, updateMutation]
  );

  const gifts = giftsQuery.data ?? [];

  const addGift = (data: GiftInput) => addMutation.mutateAsync(data);
  const updateGiftFn = (id: string, data: GiftInput) => updateMutation.mutateAsync({ id, data });
  const deleteGift = (id: string) => deleteMutation.mutateAsync(id);
  const releaseGift = (id: string) => releaseMutation.mutateAsync(id);

  return {
    gifts,
    addGift,
    updateGift: updateGiftFn,
    deleteGift,
    releaseGift,
    toggleVisible,
    isLoading: giftsQuery.isLoading,
  };
}

export function useInvitationGifts(slug: string | undefined) {
  const queryClient = useQueryClient();
  const queryKey = ["gifts", "invitation", slug];

  const query = useQuery({
    queryKey,
    queryFn: async () => {
      if (!slug) throw new Error("Slug is required");
      const data = await getGiftsForInvitation(slug);
      return data.map(mapRsvpGift);
    },
    enabled: !!slug,
  });

  const chooseMutation = useMutation({
    mutationFn: (id: string) => {
      if (!slug) throw new Error("Slug is required");
      return chooseGiftApi(id, slug);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey });
    },
  });

  return {
    gifts: query.data ?? [],
    isLoading: query.isLoading,
    chooseGift: (id: string) => chooseMutation.mutateAsync(id),
  };
}
