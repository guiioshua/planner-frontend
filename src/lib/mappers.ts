import type { Invitation, Gift, Vendor, RSVPStatus } from "@/types";
import type { InvitationApi, RsvpInvitationApi, GiftApi, RsvpGiftApi, VendorApi } from "@/lib/api";

/** Map backend invitation DTO → frontend Invitation model. */
export function mapInvitation(api: InvitationApi): Invitation {
    return {
        id: api.id,
        version: api.version,
        slug: api.slug,
        familyName: api.familyName,
        type: api.type === "GODPARENT" ? "godparent" : "standard",
        coverImageUrl: api.coverImageUrl ?? "",
        message: api.messageBody ?? "",
        categories: api.categories,
        createdAt: api.createdAt,
        people: api.guests.map((g) => ({
            id: g.id,
            name: g.fullName,
            phone: g.phone ?? "",
            status: g.status.toLowerCase() as RSVPStatus,
            isChild: g.isChild,
        })),
    };
}

/** Map public RSVP DTO → frontend Invitation model (no phones, no version). */
export function mapRsvpInvitation(api: RsvpInvitationApi): Invitation {
    return {
        id: api.id,
        version: 0,
        slug: api.slug,
        familyName: api.familyName,
        type: api.type === "GODPARENT" ? "godparent" : "standard",
        coverImageUrl: api.coverImageUrl ?? "",
        message: api.messageBody ?? "",
        categories: api.categories,
        createdAt: "",
        people: api.guests.map((g) => ({
            id: g.id,
            name: g.fullName,
            phone: "",
            status: g.status.toLowerCase() as RSVPStatus,
            isChild: g.isChild,
        })),
    };
}

/** Map backend gift DTO → frontend Gift model. */
export function mapGift(api: GiftApi): Gift {
    return {
        id: api.id,
        name: api.name,
        imageUrl: api.imageUrl ?? "",
        purchaseLink: api.purchaseLink ?? "",
        visible: api.visible,
        category: api.category ?? null,
        status: api.status,
        chosenByFamilyName: api.chosenByFamilyName ?? null,
    };
}

export function mapRsvpGift(api: RsvpGiftApi): Gift {
    return {
        id: api.id,
        name: api.name,
        imageUrl: api.imageUrl ?? "",
        purchaseLink: api.purchaseLink ?? "",
        visible: true,
        category: api.category ?? null,
        status: api.status,
        chosenByFamilyName: null,
    };
}

/** Map backend vendor DTO → frontend Vendor model. */
export function mapVendor(api: VendorApi): Vendor {
    return {
        id: api.id,
        company: api.companyName,
        category: api.serviceCategory,
        contact: api.contactName ?? "",
        phone: api.contactPhone ?? "",
        totalPrice: api.price,
        amountPaid: api.amountPaid,
        notes: api.notes ?? "",
    };
}
