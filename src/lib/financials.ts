export interface FinancialConfig {
  /** Gross GST-inclusive course price in paise (e.g. 79900 for ₹799.00) */
  coursePricePaise: number;
  /** GST rate as decimal (e.g. 0.18 for 18%) */
  gstRate: number;
  /** Cashfree gateway fee rate as decimal (e.g. 0.0195 for 1.95%) */
  gatewayFeeRate: number;
  /** GST rate applied on Cashfree gateway fee (e.g. 0.18 for 18%) */
  gatewayGstRate: number;
  /** Fixed affiliate commission in paise (e.g. 15000 for ₹150.00) */
  affiliateCommissionPaise: number;
  /** Currency ISO code */
  currency?: string;
}

export interface EnrollmentFinancialBreakdown {
  currency: string;
  /** Customer gross payment (GST-inclusive) in paise */
  grossAmountPaise: number;
  /** GST liability included in selling price: gross * gstRate / (1 + gstRate) */
  gstAmountPaise: number;
  /** Pre-GST taxable value: gross - gst */
  amountBeforeGstPaise: number;
  /** Cashfree base gateway fee: gross * gatewayFeeRate */
  gatewayFeePaise: number;
  /** GST charged by Cashfree on its gateway fee: gatewayFee * gatewayGstRate */
  gatewayFeeGstPaise: number;
  /** Total Cashfree gateway deduction: gatewayFee + gatewayFeeGst */
  totalGatewayChargesPaise: number;
  /** Affiliate commission in paise (0 if no valid referral) */
  affiliateCommissionPaise: number;
  /** Skilvyn net retained earning: gross - gst - totalGatewayCharges - affiliateCommission */
  skilvynNetPaise: number;
  /** Exact decimal values in rupees (rounded to 2 decimal places) */
  rupees: {
    gross: number;
    gst: number;
    beforeGst: number;
    gatewayFee: number;
    gatewayFeeGst: number;
    totalGatewayCharges: number;
    affiliateCommission: number;
    skilvynNet: number;
  };
}

export const DEFAULT_FINANCIAL_CONFIG: FinancialConfig = {
  coursePricePaise: 79900,
  gstRate: 0.18,
  gatewayFeeRate: 0.0195,
  gatewayGstRate: 0.18,
  affiliateCommissionPaise: 15000,
  currency: 'INR',
};

/** Consistent half-up rounding to 2 decimal places (paise precision) */
export function roundToPaise(rupees: number): number {
  return Math.round((rupees + Number.EPSILON) * 100);
}

/**
 * Exact Skilvyn TechSphere financial distribution calculator.
 * Preserves full floating-point precision internally and rounds monetary outputs
 * consistently to 2 decimal places (integer paise).
 *
 * Example for ₹799.00 with 18% GST, 1.95% Cashfree + 18% GST on fee, ₹150 affiliate:
 * - Gross:                ₹799.00 (79900 paise)
 * - GST (18/118):         ₹121.88 (12188 paise)
 * - Before GST:           ₹677.12 (67712 paise)
 * - Cashfree fee (1.95%): ₹15.58  (1558 paise)
 * - GST on fee (18%):     ₹2.80   (280 paise)
 * - Total Cashfree:       ₹18.38  (1838 paise)
 * - Affiliate commission: ₹150.00 (15000 paise)
 * - Skilvyn Net:          ₹508.74 (50874 paise)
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

  // Tax-inclusive GST component: gross * rate / (1 + rate)
  const gstExact = gstRate > 0 ? (grossRupees * gstRate) / (1 + gstRate) : 0;
  const gstAmountPaise = roundToPaise(gstExact);
  const amountBeforeGstPaise = grossPaise - gstAmountPaise;

  // Cashfree gateway charges (strictly separate from course GST liability)
  const gatewayFeeExact = grossRupees * gatewayFeeRate;
  const gatewayFeePaise = roundToPaise(gatewayFeeExact);
  const gatewayFeeGstExact = (gatewayFeePaise / 100) * gatewayGstRate;
  const gatewayFeeGstPaise = roundToPaise(gatewayFeeGstExact);
  const totalGatewayChargesPaise = gatewayFeePaise + gatewayFeeGstPaise;

  // Affiliate commission (fixed ₹150 or configured value)
  const affiliateCommissionPaise = hasValidAffiliate
    ? Math.max(0, Math.round(config.affiliateCommissionPaise))
    : 0;

  // Skilvyn net earning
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
    rupees: {
      gross: grossPaise / 100,
      gst: gstAmountPaise / 100,
      beforeGst: amountBeforeGstPaise / 100,
      gatewayFee: gatewayFeePaise / 100,
      gatewayFeeGst: gatewayFeeGstPaise / 100,
      totalGatewayCharges: totalGatewayChargesPaise / 100,
      affiliateCommission: affiliateCommissionPaise / 100,
      skilvynNet: skilvynNetPaise / 100,
    },
  };
}

export function formatINRPrecise(paise: number, currency = 'INR'): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format((paise || 0) / 100);
}
