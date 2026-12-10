export type VoucherCategory = "stays" | "flights" | "activities" | "transport";

export type VoucherFilter = "all" | VoucherCategory;

export type CategoryChip = {
  id: VoucherFilter;
  label: string;
  icon: string;
};

export const PROMO_HEADER = {
  eyebrow: "Exclusive Rewards",
  title: "Vouchers & Deals",
};

export const PROMO_SEARCH = {
  placeholder: "Enter promo code (e.g. WANDERSTAY20)...",
};

export const CATEGORY_CHIPS: CategoryChip[] = [
  { id: "all", label: "All Deals", icon: "auto_awesome" },
  { id: "stays", label: "Stays", icon: "hotel" },
  { id: "flights", label: "Flights", icon: "flight" },
  { id: "transport", label: "Transport", icon: "directions_car" },
  { id: "activities", label: "Activities", icon: "attractions" },
];
