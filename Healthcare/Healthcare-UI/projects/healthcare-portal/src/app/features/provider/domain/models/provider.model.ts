export interface Specialty {
  id: string;
  name: string;
  description: string;
}

export interface Provider {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  specialtyId: string;
  specialty?: Specialty;
  licenseNumber: string;
  biography: string;
  consultationFee: number;
  availabilityJson: string;
}
