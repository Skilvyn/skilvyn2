import { supabase } from '../lib/supabase';

export type ContactFormSource = 'contact_page' | 'for_schools' | 'online_learning';

export interface SubmitContactInquiryInput {
  source: ContactFormSource;
  email: string;
  name?: string | null;
  phone?: string | null;
  role?: string | null;
  organization?: string | null;
  inquiryType?: string | null;
  cohort?: string | null;
  targetGrades?: string | null;
  message?: string | null;
}

export async function submitContactInquiry(
  input: SubmitContactInquiryInput
): Promise<{ error: string | null }> {
  const email = input.email.trim();
  if (!email) {
    return { error: 'Email is required.' };
  }

  const { error } = await supabase.from('contact_inquiries').insert({
    source: input.source,
    inquiry_type: input.inquiryType ?? null,
    name: input.name?.trim() || null,
    email,
    phone: input.phone?.trim() || null,
    role: input.role?.trim() || null,
    organization: input.organization?.trim() || null,
    cohort: input.cohort?.trim() || null,
    target_grades: input.targetGrades?.trim() || null,
    message: input.message?.trim() || null,
    status: 'new',
  });

  if (error) {
    return { error: error.message };
  }

  return { error: null };
}
