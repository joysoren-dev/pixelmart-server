export type UserRole = "buyer" | "seller" | "admin";
export type UserStatus = "active" | "blocked";
export type ApplicationStatus = "pending" | "approved" | "rejected";
export type VerificationStatus = "none" | "pending" | "approved" | "rejected";

export interface SellerApplication {
  storeName: string;
  storeDescription: string;
  portfolioUrl?: string;
  status: ApplicationStatus;
  appliedAt: Date;
  reviewedAt?: Date;
}

export interface SellerVerification {
  status: VerificationStatus;
  details?: string;
  verifiedAt?: Date;
}

export interface UpdateProfileInput {
  name?: string;
  image?: string;
  phone?: string;
  bio?: string;
}

export interface BecomeSellerInput {
  storeName: string;
  storeDescription: string;
  portfolioUrl?: string;
}
