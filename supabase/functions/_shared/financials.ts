export interface FinancialConfig {
  coursePricePaise: number;
  gstRate: number;
  gatewayFeeRate: number;
  gatewayGstRate: number;
  affiliateCommissionPaise: number;
  currency?: string;
}

export interface EnrollmentFinancialBreakdown {
  currency: string;
  grossAmountPaise: number;
  gstAmountPaise: number;
  amountBeforeGstPaise: number;
  gatewayFeePaise: number;
  gatewayFeeGstPaise: number;
  totalGatewayChargesPaise: number;
  affiliateCommissionPaise: number;
  skilvynNetPaise: number;
}

export function roundToPaise(rupees: number): number {
  return Math.round((rupees + Number.EPSILON) * 100);
}

/**
 * Authoritative backend financial calculation for Skilvyn TechSphere enrollments.
 * Keeps GST liability, Cashfree gateway charges (fee + GST on fee), affiliate commission,
 * and Skilvyn net earnings strictly separated with exact paise rounding.
 */
export function calculateEnrollmentDistribution(
  config: FinancialConfig,
  hasValidAffiliate: boolean
): EnrollmentFinancialBreakdown {
  const grossPaise = Math.max(0, Math.round(config.coursePricePaise));
  const grossRupees = grossPaise / 100;

  const gstRate = Math.max(0, Number(config.gstRate) || 0);
  const gatewayFeeRate = Math.max(0, Number(config.gatewayFeeRate) || 0);
  const gatewayGstRate = Math.max(0, Number(config.gatewayGstRate) || 0);

  const gstExact = gstRate > 0 ? (grossRupees * gstRate) / (1 + gstRate) : 0;
  const gstAmountPaise = roundToPaise(gstExact);
  const amountBeforeGstPaise = grossPaise - gstAmountPaise;

  const gatewayFeeExact = grossRupees * gatewayFeeRate;
  const gatewayFeePaise = roundToPaise(gatewayFeeExact);
  const gatewayFeeGstExact = (gatewayFeePaise / 100) * gatewayGstRate;
  const gatewayFeeGstPaise = roundToPaise(gatewayFeeGstExact);
  const totalGatewayChargesPaise = gatewayFeePaise + gatewayFeeGstPaise;

  const affiliateCommissionPaise = hasValidAffiliate
    ? Math.max(0, Math.round(config.affiliateCommissionPaise))
    : 0;

  const skilvynNetPaise =
    grossPaise - gstAmountPaise - totalGatewayChargesPaise - affiliateCommissionPaise;

  return {
    currency: config.currency || 'INR',
    grossAmountPaise: grossPaise,
    gstAmountPaise,
    amountBeforeGstPaise,
    gatewayFeePaise,
    gatewayFeeGstPaise,
    totalGatewayChargesPaise,
    affiliateCommissionPaise,
    skilvynNetPaise,
  };
}
