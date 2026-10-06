export interface ClubData {
  // Identity & Location
  id: string;
  username: string;
  clubName: string;
  institution: string;
  shortName: string;
  city: string;
  state: string;
  country: string;
  latitude: number;
  longitude: number;
  verified: boolean;
  estYear: string;

  // Visuals & About
  logo: string;
  banner: string;
  description: string;
  activities: string[];
  customActivity?: string;

  // Contacts
  clubEmail: string;
  address: string;
  zipCode: string;

  // Social handles/links
  website: string;
  instagram: string;
  linkedin: string;
  youtube: string;
  facebook: string;
  discord: string;
  github: string;

  // Representative info
  repFirstName: string;
  repMiddleName?: string;
  repLastName: string;
  repDesignation: string;
  repCustomDesignation?: string;
  repEmail: string;
  repPhone: string;
}

export const clubsData: ClubData[] = []
