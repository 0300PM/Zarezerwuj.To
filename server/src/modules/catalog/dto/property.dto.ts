export class PropertyPayloadDto {
  name: string;
  description?: string | null;
  rental_type: string;
  property_type: string;
  address_line_1?: string | null;
  address_line_2?: string | null;
  city?: string | null;
  postcode?: string | null;
  country_code?: string | null;
  timezone: string;
  map_url?: string | null;
  max_guests?: number | null;
  size_sqm?: number | null;
  price_per_night?: string | null;
  min_nights: number;
  check_in_time?: string | null;
  check_out_time?: string | null;
  cleaning_fee?: string | null;
  price_per_month?: string | null;
  min_months: number;
  deposit_amount?: string | null;
  available_from?: string | null;
  utilities_included: boolean;
  is_active: boolean;
}
