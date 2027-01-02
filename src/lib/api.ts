import { Invitation, Gift, Vendor, RSVPStatus } from "@/types";

const API_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8081/api/v1";

if (!import.meta.env.VITE_API_BASE_URL && import.meta.env.DEV) {
  console.warn("VITE_API_BASE_URL is not defined. Falling back to localhost for development.");
}

const BACKEND_ORIGIN = new URL(API_URL, window.location.href).origin;

export function resolveUploadUrl(path: string | null | undefined): string {
  return path ? `${BACKEND_ORIGIN}${path}` : "";
}

const GENERIC_ERROR_MESSAGE = "Não foi possível concluir a operação.";

export interface FieldError {
  field: string;
  message: string;
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly fieldErrors: FieldError[] = [],
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
    return error.message;
  }
  return fallback;
}

async function http<T>(input: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);

  // Only set Content-Type to JSON if body is NOT FormData
  if (!(init?.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${API_URL}${input}`, {
    ...init,
    headers,
  });

  if (!res.ok) {
    const problem = await res.json().catch(() => null);
    if (problem && typeof problem === "object") {
      throw new ApiError(
        res.status,
        problem.code ?? "UNKNOWN",
        problem.detail ?? GENERIC_ERROR_MESSAGE,
        Array.isArray(problem.errors) ? problem.errors : [],
      );
    }
    throw new ApiError(res.status, "UNKNOWN", GENERIC_ERROR_MESSAGE);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return res.json() as Promise<T>;
}

// Invitations / Guests

export interface InvitationApi {
  id: string;
  version: number;
  familyName: string;
  type: "STANDARD" | "GODPARENT";
  slug: string;
  messageBody: string | null;
  categories: string[];
  createdAt: string;
  guests: {
    id: string;
    fullName: string;
    phone: string | null;
    status: "PENDING" | "CONFIRMED" | "DECLINED";
    isChild: boolean;
  }[];
}

export interface RsvpInvitationApi {
  id: string;
  familyName: string;
  slug: string;
  type: "STANDARD" | "GODPARENT";
  coverImageUrl: string | null;
  categories: string[];
  guests: {
    id: string;
    fullName: string;
    status: "PENDING" | "CONFIRMED" | "DECLINED";
    isChild: boolean;
  }[];
}

export interface CreateInvitationPayload {
  version?: number;
  familyName: string;
  type: "STANDARD" | "GODPARENT";
  messageBody?: string;
  categories?: string[];
  guests?: { id?: string; fullName: string; phone?: string; status: "PENDING" | "CONFIRMED" | "DECLINED"; isChild: boolean }[];
}

export async function getInvitations(): Promise<InvitationApi[]> {
  return http<InvitationApi[]>("/invitations");
}

export async function createInvitation(payload: CreateInvitationPayload): Promise<InvitationApi> {
  return http<InvitationApi>("/invitations", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateInvitation(id: string, payload: CreateInvitationPayload): Promise<InvitationApi> {
  return http<InvitationApi>(`/invitations/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export type CoverType = "standard" | "godparent";

export interface InvitationCoversApi {
  standardUrl: string | null;
  godparentUrl: string | null;
}

export async function getInvitationCovers(): Promise<InvitationCoversApi> {
  return http<InvitationCoversApi>("/invitation-covers");
}

export async function uploadInvitationCover(type: CoverType, file: File): Promise<InvitationCoversApi> {
  const formData = new FormData();
  formData.append("file", file);
  return http<InvitationCoversApi>(`/invitation-covers/${type}`, { method: "PUT", body: formData });
}

export async function deleteInvitationCover(type: CoverType): Promise<void> {
  return http<void>(`/invitation-covers/${type}`, { method: "DELETE" });
}

export async function deleteInvitation(id: string): Promise<void> {
  return http<void>(`/invitations/${id}`, { method: "DELETE" });
}

export async function getInvitationBySlug(slug: string): Promise<RsvpInvitationApi> {
  return http<RsvpInvitationApi>(`/rsvp/${slug}`);
}

export async function confirmRsvp(slug: string, statuses: Record<string, RSVPStatus>): Promise<RsvpInvitationApi> {
  const payload = Object.entries(statuses).map(([guestId, status]) => ({
    guestId,
    status: status.toUpperCase(),
  }));

  return http<RsvpInvitationApi>(`/rsvp/${slug}/guests`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function addGuestToInvitation(slug: string, guest: { fullName: string; phone?: string; isChild: boolean; status: RSVPStatus }): Promise<RsvpInvitationApi> {
  return http<RsvpInvitationApi>(`/rsvp/${slug}/guests`, {
    method: "POST",
    body: JSON.stringify({
      fullName: guest.fullName,
      phone: guest.phone,
      isChild: guest.isChild,
      status: guest.status.toUpperCase(),
    }),
  });
}

// Gifts

export interface GiftApi {
  id: string;
  name: string;
  purchaseLink: string | null;
  imageUrl: string | null;
  status: "AVAILABLE" | "CHOSEN";
  visible: boolean;
  category: string | null;
  chosenByFamilyName?: string | null;
}

export interface RsvpGiftApi {
  id: string;
  name: string;
  purchaseLink: string | null;
  imageUrl: string | null;
  status: "AVAILABLE" | "CHOSEN";
  category: string | null;
}

export type GiftInput = Omit<Gift, "id" | "status" | "chosenByFamilyName">;

export async function getGifts(): Promise<GiftApi[]> {
  return http<GiftApi[]>("/gifts");
}

export async function getGiftsForInvitation(slug: string): Promise<RsvpGiftApi[]> {
  return http<RsvpGiftApi[]>(`/rsvp/${slug}/gifts`);
}

function giftBody(payload: GiftInput): string {
  return JSON.stringify({
    name: payload.name,
    purchaseLink: payload.purchaseLink,
    imageUrl: payload.imageUrl,
    visible: payload.visible,
    category: payload.category,
  });
}

export async function createGift(payload: GiftInput): Promise<GiftApi> {
  return http<GiftApi>("/gifts", { method: "POST", body: giftBody(payload) });
}

export async function updateGift(id: string, payload: GiftInput): Promise<GiftApi> {
  return http<GiftApi>(`/gifts/${id}`, { method: "PUT", body: giftBody(payload) });
}

export async function chooseGiftApi(id: string, invitationSlug: string): Promise<GiftApi> {
  return http<GiftApi>(`/gifts/${id}/choice`, {
    method: "PUT",
    body: JSON.stringify({ invitationSlug }),
  });
}

export async function releaseGiftApi(id: string): Promise<void> {
  return http<void>(`/gifts/${id}/choice`, { method: "DELETE" });
}

export async function deleteGiftApi(id: string): Promise<void> {
  return http<void>(`/gifts/${id}`, { method: "DELETE" });
}

// Vendors

export interface VendorApi {
  id: string;
  companyName: string;
  serviceCategory: string;
  contactName: string | null;
  contactPhone: string | null;
  price: number;
  amountPaid: number;
  notes: string | null;
}

export async function getVendors(): Promise<VendorApi[]> {
  return http<VendorApi[]>("/vendors");
}

export async function createVendor(payload: Omit<Vendor, "id">): Promise<VendorApi> {
  return http<VendorApi>("/vendors", {
    method: "POST",
    body: JSON.stringify({
      companyName: payload.company,
      serviceCategory: payload.category,
      contactName: payload.contact,
      contactPhone: payload.phone,
      price: payload.totalPrice,
      amountPaid: payload.amountPaid,
      notes: payload.notes,
    }),
  });
}

export async function updateVendorApi(id: string, payload: Partial<Omit<Vendor, "id">>): Promise<VendorApi> {
  return http<VendorApi>(`/vendors/${id}`, {
    method: "PUT",
    body: JSON.stringify({
      companyName: payload.company,
      serviceCategory: payload.category,
      contactName: payload.contact,
      contactPhone: payload.phone,
      price: payload.totalPrice,
      amountPaid: payload.amountPaid,
      notes: payload.notes,
    }),
  });
}

export async function deleteVendorApi(id: string): Promise<void> {
  return http<void>(`/vendors/${id}`, { method: "DELETE" });
}

export interface BudgetApi {
  total: number;
}

export async function getBudget(): Promise<BudgetApi> {
  return http<BudgetApi>("/budget");
}

export async function updateBudget(total: number): Promise<BudgetApi> {
  return http<BudgetApi>("/budget", {
    method: "PUT",
    body: JSON.stringify({ total }),
  });
}

// Pix

export interface PixConfigApi {
  id: string;
  pixKey: string;
  receiverName: string | null;
}

export interface PixTransactionApi {
  id: string;
  invitationId: string | null;
  payerName: string;
  amount: number;
  status: "PENDENTE" | "CONFIRMADO";
  createdAt: string;
}

export async function getPixConfig(): Promise<PixConfigApi | null> {
  try {
    return await http<PixConfigApi>("/pix/config");
  } catch (error) {
    if (error instanceof ApiError && error.code === "PIX_CONFIG_NOT_FOUND") {
      return null;
    }
    throw error;
  }
}

export async function savePixConfig(payload: { pixKey: string; receiverName: string }): Promise<PixConfigApi> {
  return http<PixConfigApi>("/pix/config", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function getPixTransactions(): Promise<PixTransactionApi[]> {
  return http<PixTransactionApi[]>("/pix/transactions");
}

export async function createPixTransaction(payload: { invitationSlug: string; amount: number }): Promise<PixTransactionApi> {
  return http<PixTransactionApi>("/pix/transactions", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updatePixTransactionStatus(id: string, status: "PENDENTE" | "CONFIRMADO"): Promise<PixTransactionApi> {
  return http<PixTransactionApi>(`/pix/transactions/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}
