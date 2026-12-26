export class BranchPayloadDto {
  name: string;
  address_line_1?: string | null;
  address_line_2?: string | null;
  city?: string | null;
  postcode?: string | null;
  country_code?: string | null;
  timezone: string;
  is_active: boolean;
}
