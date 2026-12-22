import { LegalDocumentRecord } from '../src/types';
import { chunkPagesClauseAware } from './documentProcessor';

const msaPages = [
  {
    pageNumber: 1,
    usedOcr: false,
    text: `MASTER SERVICES AGREEMENT (SaaS Subscription)

This Master Services Agreement ("Agreement") is entered into as of January 15, 2027 ("Effective Date") by and between Northstar Cloud Systems, Inc., a Delaware corporation ("Provider"), and Meridian Retail Group LLC, an Illinois limited liability company ("Customer").

1. Definitions and Scope of Services
"Platform" means Provider's hosted inventory analytics and demand-forecasting software described in Order Form #2027-01. "Customer Data" means all electronic records, sales histories, and transactional files uploaded by Customer to the Platform. "Confidential Information" means non-public business, technical, or pricing information disclosed by either party that is marked confidential or reasonably understood to be confidential given its nature.

2. Grant of Subscription Access
Subject to timely payment of all fees, Provider grants Customer a non-exclusive, non-transferable, revocable right to access and use the Platform during the Subscription Term solely for Customer's internal business operations. Authorized seat count is capped at 120 Named Users unless expanded via written amendment.`,
  },
  {
    pageNumber: 2,
    usedOcr: false,
    text: `3. Subscription Term and Automatic Renewal
The initial Subscription Term shall be twenty-four (24) months beginning on the Effective Date and expiring on January 14, 2029 ("Initial Term"). Thereafter, this Agreement will AUTOMATICALLY RENEW for successive twelve (12) month renewal periods unless either party delivers written notice of non-renewal at least sixty (60) days prior to the end of the then-current term (i.e., on or before November 15, 2028 for the Initial Term). Renewal pricing may increase by up to eight percent (8%) over the prior period's annual fee upon ninety (90) days' advance written notice from Provider.

4. Fees, Invoicing, and Late Payments
Customer shall pay an annual subscription fee of $144,000, invoiced annually in advance. All undisputed invoices are due net thirty (30) days from the invoice date. Overdue balances accrue late interest at 1.5% per month or the maximum rate permitted by law, whichever is lower. If any undisputed balance remains unpaid forty-five (45) days past due, Provider may suspend Customer's access upon ten (10) days' written warning. Fee disputes must be raised in writing within fifteen (15) days of invoice receipt or are deemed waived.`,
  },
  {
    pageNumber: 3,
    usedOcr: false,
    text: `5. Service Level Agreement and Credits
Provider commits to 99.5% monthly uptime availability for the production Platform, excluding scheduled maintenance windows announced forty-eight (48) hours in advance. If monthly uptime falls below 99.5%, Customer may request a service credit equal to 5% of the pro-rated monthly fee (or 15% if uptime drops below 98.0%). Credit requests must be submitted within twenty (20) days after the close of the affected calendar month. Service credits constitute Customer's sole and exclusive remedy for uptime failures; credits are non-refundable and cannot be redeemed for cash.

6. Intellectual Property and Aggregated Usage Data
As between the parties, Customer retains all ownership rights in Customer Data. Provider retains all right, title, and interest in the Platform, algorithms, models, and documentation. Notwithstanding the foregoing, Customer grants Provider a perpetual, irrevocable, royalty-free license to generate and retain de-identified, aggregated analytics and performance telemetry derived from Customer's use of the Platform for product benchmarking and machine learning model improvement, provided such data does not reasonably identify Customer or any individual.`,
  },
  {
    pageNumber: 4,
    usedOcr: false,
    text: `7. Data Protection, Security Incidents, and Return
Provider shall maintain SOC 2 Type II compliant administrative, physical, and technical safeguards. In the event of a confirmed unauthorized disclosure of Customer Data ("Security Incident"), Provider shall notify Customer without undue delay and no later than seventy-two (72) hours after confirmation. Upon expiration or termination of this Agreement, Customer has thirty (30) days to export Customer Data via the Platform's CSV/API export utility; after such 30-day window, Provider may permanently delete all remaining Customer Data from active systems and backups within sixty (60) days.

8. Termination for Cause and Early Termination Fee
Either party may terminate this Agreement for material breach if the breaching party fails to cure such breach within thirty (30) days after receiving written notice specifying the breach in detail. Customer may NOT terminate for convenience during the Initial Term; any purported unilateral cancellation prior to expiration accelerates 100% of the remaining committed fees for the then-current term as liquidated damages.`,
  },
  {
    pageNumber: 5,
    usedOcr: false,
    text: `9. Indemnification Obligations
Provider shall defend, indemnify, and hold harmless Customer from third-party claims alleging that the Platform infringes a valid U.S. copyright, trademark, or patent, provided Customer notifies Provider within fifteen (15) days of learning of the claim and grants Provider sole control of the defense. Customer shall defend, indemnify, and hold harmless Provider from third-party claims arising from Customer Data violating applicable privacy laws or Customer's unauthorized use of the Platform outside the Agreement's scope.

10. Limitation of Liability
EXCEPT FOR INDEMNIFICATION OBLIGATIONS, CONFIDENTIALITY BREACHES, OR CUSTOMER'S PAYMENT OBLIGATIONS, NEITHER PARTY SHALL BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, INCLUDING LOST PROFITS OR LOST DATA. PROVIDER'S TOTAL AGGREGATE LIABILITY ARISING OUT OF OR RELATED TO THIS AGREEMENT SHALL NOT EXCEED THE FEES ACTUALLY PAID BY CUSTOMER TO PROVIDER IN THE SIX (6) MONTHS IMMEDIATELY PRECEDING THE EVENT GIVING RISE TO THE CLAIM ($72,000 MAXIMUM DURING YEAR ONE).`,
  },
  {
    pageNumber: 6,
    usedOcr: false,
    text: `11. Governing Law, Venue, and Dispute Resolution
This Agreement shall be governed by and construed in accordance with the laws of the State of Delaware, without regard to its conflict-of-laws principles. Any dispute not resolved through good-faith executive negotiation within thirty (30) days shall be submitted to binding arbitration administered by the American Arbitration Association (AAA) in Wilmington, Delaware before a single arbitrator. Each party waives any right to participate in a class or representative action.

12. Force Majeure and General Provisions
Neither party shall be liable for failure or delay in performance (excluding payment obligations) caused by acts of God, war, strikes, government orders, or major internet infrastructure failures beyond reasonable control. Amendments require a written instrument signed by authorized officers of both parties. Notices under this Agreement must be delivered by certified mail or courier to each party's legal address, with a courtesy copy via email to legal@northstarcloud.example and generalcounsel@meridianretail.example.`,
  },
];

const leasePages = [
  {
    pageNumber: 1,
    usedOcr: false,
    text: `RESIDENTIAL LEASE AGREEMENT

This Residential Lease Agreement ("Lease") is made on March 1, 2027, between Harborview Property Holdings LLC ("Landlord") and Elena Rostova ("Tenant") for the residential premises located at 418 Cedar Terrace, Unit 3B, Portland, Oregon 97205 ("Premises").

1. Lease Term and Possession
The term of this Lease is twelve (12) months, commencing April 1, 2027 and terminating March 31, 2028 at 5:00 PM local time. At the end of the fixed term, this Lease automatically converts to a month-to-month tenancy unless either party serves written notice of intent not to renew at least forty-five (45) days prior to March 31, 2028 (on or before February 15, 2028).

2. Monthly Rent and Late Charges
Base monthly rent is $2,450.00, due on the 1st day of each calendar month. Rent received after 11:59 PM on the 4th calendar day of the month is subject to a late fee of $95.00 after the mandatory four-day grace period. Returned checks or failed ACH transfers incur a $35.00 administrative charge.`,
  },
  {
    pageNumber: 2,
    usedOcr: false,
    text: `3. Security Deposit and Return Timeline
Upon execution of this Lease, Tenant shall pay a refundable Security Deposit of $2,450.00 and a separate refundable Pet Deposit of $400.00. Within thirty-one (31) days following surrender of the Premises and return of all keys, Landlord shall deliver either the full refund or a written itemized accounting of lawful deductions for unpaid rent or damage beyond ordinary wear and tear.

4. Utilities, Maintenance, and Alterations
Tenant shall arrange and pay for electricity, natural gas, and internet services. Landlord pays water, sewer, and municipal trash collection. Tenant shall promptly report leaks, electrical hazards, or appliance failures in writing within forty-eight (48) hours of discovery. Tenant may not paint walls, replace locks, or install permanent fixtures without Landlord's prior written consent.`,
  },
  {
    pageNumber: 3,
    usedOcr: false,
    text: `5. Landlord Right of Entry
Except in the event of an emergency threatening life or property, Landlord shall provide Tenant with at least twenty-four (24) hours' advance written notice before entering the Premises for repairs, inspections, or showing the unit to prospective tenants during the final 45 days of the Lease. Entry shall occur only between 8:00 AM and 8:00 PM unless Tenant consents otherwise.

6. Early Termination and Break Fee
If Tenant terminates this Lease prior to March 31, 2028 without statutory justification, Tenant may opt to pay an early termination fee equal to one and one-half (1.5) months' rent ($3,675.00) plus thirty (30) days' advance written notice, releasing Tenant from ongoing rent obligations for the remaining term.`,
  },
  {
    pageNumber: 4,
    usedOcr: false,
    text: `7. Subletting, Guests, and Pet Conditions
Tenant shall not assign this Lease or sublet any portion of the Premises without Landlord's prior written approval, which shall not be unreasonably withheld. Guests may stay no longer than fourteen (14) consecutive days in any six-month period without registration. Up to one domestic cat or dog under 45 lbs is permitted under the executed Pet Addendum; Tenant remains strictly liable for any pet-related damage or noise complaints.

8. Insurance and Liability
Tenant is strongly advised to maintain renter's insurance with minimum personal liability coverage of $100,000 naming Landlord as an interested party. Landlord is not liable for loss or theft of Tenant's personal property unless caused by Landlord's gross negligence or willful misconduct.`,
  },
];

export function buildSampleDocuments(): LegalDocumentRecord[] {
  const msaDocPages = msaPages.map((p) => ({ ...p, charCount: p.text.length }));
  const msaWordCount = msaDocPages.reduce((acc, p) => acc + p.text.split(/\s+/).length, 0);
  const msaChunks = chunkPagesClauseAware('sample-msa-2027', msaDocPages);

  const leaseDocPages = leasePages.map((p) => ({ ...p, charCount: p.text.length }));
  const leaseWordCount = leaseDocPages.reduce((acc, p) => acc + p.text.split(/\s+/).length, 0);
  const leaseChunks = chunkPagesClauseAware('sample-lease-2027', leaseDocPages);

  const msaRecord: LegalDocumentRecord = {
    id: 'sample-msa-2027',
    title: 'Northstar SaaS Master Services Agreement',
    fileName: 'Northstar_Meridian_MSA_2027.pdf',
    format: 'PDF',
    pageCount: msaDocPages.length,
    wordCount: msaWordCount,
    extractionMethod: 'curated-sample',
    usedOcr: false,
    isSample: true,
    uploadedAt: '2026-12-20T10:30:00.000Z',
    pages: msaDocPages,
    chunks: msaChunks,
    embeddingStatus: 'lexical-only',
    analysis: {
      documentType: 'SaaS Master Services Agreement (B2B)',
      governingLaw: 'State of Delaware (AAA Arbitration in Wilmington, DE)',
      effectiveDate: 'January 15, 2027',
      termSummary: '24-month initial term ($144,000/year) with 12-month auto-renewal',
      executiveSummary:
        'Meridian Retail Group is purchasing a 2-year, $288,000 total ($144,000/year) subscription to Northstar Cloud Systems’ inventory analytics platform for up to 120 named users. Key commercial exposure points include a strict 60-day non-renewal deadline with up to an 8% renewal price hike, no right to terminate for convenience (100% fee acceleration), a short 6-month liability cap ($72,000 in Year 1), and a perpetual license allowing Northstar to train models on de-identified usage analytics.',
      riskOverview:
        'Overall contract balance favors the Provider on liability, termination, and billing remedies. Before signing, negotiate a 12-month liability cap, shorten the non-renewal notice to 30 days, and clarify boundaries around aggregated data used for machine learning.',
      topConcerns: [
        'Auto-renewal lock-in with 60-day notice deadline and up to 8% annual price increase (§3, p. 2).',
        'No termination for convenience; canceling early accelerates 100% of remaining fees (§8, p. 4).',
        'Provider liability capped at only 6 months of fees ($72,000 maximum in Year 1) (§10, p. 5).',
        'Perpetual, irrevocable license to derive de-identified benchmarking & ML training data (§6, p. 3).',
      ],
      parties: [
        {
          name: 'Northstar Cloud Systems, Inc.',
          role: 'Provider',
          description: 'Delaware corporation supplying the hosted inventory analytics and forecasting platform.',
        },
        {
          name: 'Meridian Retail Group LLC',
          role: 'Customer',
          description: 'Illinois LLC subscribing to up to 120 named user seats for internal operations.',
        },
      ],
      clauses: [
        {
          clauseId: '§3',
          title: 'Subscription Term and Automatic Renewal',
          pageNumber: 2,
          category: 'Renewal & Pricing',
          riskLevel: 'High',
          riskReason: 'Requires 60-day advance notice to stop a 12-month renewal and permits an 8% price increase.',
          plainLanguage:
            'You are locked in for 2 full years (Jan 15, 2027 to Jan 14, 2029). Unless you send written notice by November 15, 2028, the contract automatically renews for another year — and Northstar can raise your price by up to 8% if they warn you 90 days ahead.',
          keyTakeaway: 'Calendar the November 15, 2028 opt-out deadline 90 days early.',
          exactQuote:
            'this Agreement will AUTOMATICALLY RENEW for successive twelve (12) month renewal periods unless either party delivers written notice of non-renewal at least sixty (60) days prior to the end of the then-current term',
          actionRequired: 'Request 30-day opt-out notice or cap renewal increases at 3% CPI.',
        },
        {
          clauseId: '§8',
          title: 'Termination for Cause and Early Termination Fee',
          pageNumber: 4,
          category: 'Termination',
          riskLevel: 'High',
          riskReason: 'No exit option for convenience; walking away accelerates 100% of remaining committed fees.',
          plainLanguage:
            'You can only end the contract early if Northstar seriously breaches it and fails to fix the issue within 30 days of your written notice. If you simply decide to switch vendors mid-term, you still owe every dollar left on the contract.',
          keyTakeaway: 'Exiting early without a provable breach triggers full payment acceleration.',
          exactQuote:
            'Customer may NOT terminate for convenience during the Initial Term; any purported unilateral cancellation prior to expiration accelerates 100% of the remaining committed fees',
          actionRequired: 'Negotiate a prorated refund if terminated for Provider uncured breach or chronic SLA failure.',
        },
        {
          clauseId: '§10',
          title: 'Limitation of Liability',
          pageNumber: 5,
          category: 'Liability',
          riskLevel: 'High',
          riskReason: 'Caps Provider liability at 6 months of fees ($72,000), well below the typical 12-month market standard.',
          plainLanguage:
            'Even if the platform fails severely, Northstar’s maximum payout is limited to what you paid in the previous 6 months ($72,000 in Year 1), and neither side covers indirect losses like lost profits — except for indemnification, confidentiality, and your payment duties.',
          keyTakeaway: 'Six-month liability cap may not cover damages from a major data incident.',
          exactQuote:
            'PROVIDER’S TOTAL AGGREGATE LIABILITY ARISING OUT OF OR RELATED TO THIS AGREEMENT SHALL NOT EXCEED THE FEES ACTUALLY PAID BY CUSTOMER TO PROVIDER IN THE SIX (6) MONTHS IMMEDIATELY PRECEDING THE EVENT',
          actionRequired: 'Counter with a 12-month fee cap plus a higher super-cap (2x–3x) for data breaches.',
        },
        {
          clauseId: '§6',
          title: 'Intellectual Property and Aggregated Usage Data',
          pageNumber: 3,
          category: 'Data Rights & IP',
          riskLevel: 'Medium',
          riskReason: 'Grants a perpetual, irrevocable right to train ML models on derived analytics.',
          plainLanguage:
            'You keep ownership of your raw sales and inventory data, and Northstar owns its software. However, Northstar gets a permanent right to strip out identifying details from your usage data and use the aggregated patterns for benchmarking and AI model training.',
          keyTakeaway: 'Confirm that pricing and competitive store-level metrics cannot be inferred.',
          exactQuote:
            'Customer grants Provider a perpetual, irrevocable, royalty-free license to generate and retain de-identified, aggregated analytics and performance telemetry derived from Customer’s use of the Platform',
          actionRequired: 'Add a written guarantee forbidding competitor re-identification or opt-out of ML training.',
        },
        {
          clauseId: '§4',
          title: 'Fees, Invoicing, and Late Payments',
          pageNumber: 2,
          category: 'Payment Terms',
          riskLevel: 'Medium',
          riskReason: 'Strict 15-day window to contest invoices before rights are waived, plus 1.5%/month interest.',
          plainLanguage:
            'You pay $144,000 once a year, due 30 days after invoicing. If you spot a billing mistake, you have only 15 days to dispute it in writing. Late balances accrue 18% annualized interest and can lead to account suspension after 45 days past due.',
          keyTakeaway: 'Flag invoice errors quickly — disputes expire after 15 days.',
          exactQuote: 'Fee disputes must be raised in writing within fifteen (15) days of invoice receipt or are deemed waived.',
          actionRequired: 'Extend the billing dispute window from 15 to 45 days.',
        },
        {
          clauseId: '§5',
          title: 'Service Level Agreement and Credits',
          pageNumber: 3,
          category: 'Service Levels',
          riskLevel: 'Medium',
          riskReason: 'Credits are the sole remedy for outages and must be claimed within 20 days.',
          plainLanguage:
            'Northstar promises 99.5% monthly uptime (~3.6 hours of unplanned downtime allowed per month). If they miss it, you can ask for a 5% monthly fee credit (15% if below 98%), but you must claim it within 20 days and you cannot ask for cash refunds or terminate for repeated outages.',
          keyTakeaway: 'Track outages proactively so you do not miss the 20-day credit claim deadline.',
          exactQuote:
            'Service credits constitute Customer’s sole and exclusive remedy for uptime failures; credits are non-refundable and cannot be redeemed for cash.',
          actionRequired: 'Request chronic outage termination rights (e.g., 3 consecutive months below 99%).',
        },
        {
          clauseId: '§7',
          title: 'Data Protection, Security Incidents, and Return',
          pageNumber: 4,
          category: 'Security & Privacy',
          riskLevel: 'Medium',
          riskReason: 'Short 30-day post-termination window before permanent data deletion begins.',
          plainLanguage:
            'Northstar commits to SOC 2 Type II safeguards and must notify you within 72 hours of confirming a data breach. When the contract ends, you have 30 days to download your data before permanent deletion can occur within 60 days.',
          keyTakeaway: 'Plan your data export before the final day of the contract term.',
          exactQuote:
            'Upon expiration or termination of this Agreement, Customer has thirty (30) days to export Customer Data via the Platform’s CSV/API export utility',
          actionRequired: 'Ask to extend post-termination retrieval window to 60 days.',
        },
        {
          clauseId: '§9',
          title: 'Indemnification Obligations',
          pageNumber: 5,
          category: 'Indemnification',
          riskLevel: 'Low',
          riskReason: 'Mutual IP and data compliance indemnities with a tight 15-day claim notice condition.',
          plainLanguage:
            'If someone sues you claiming Northstar’s software copies their patent or copyright, Northstar pays and handles the defense — provided you alert them within 15 days. Likewise, you protect Northstar if your uploaded data breaks privacy laws.',
          keyTakeaway: 'Forward legal claims to Provider immediately to preserve indemnity protection.',
          exactQuote: 'provided Customer notifies Provider within fifteen (15) days of learning of the claim',
          actionRequired: 'Ensure wording specifies that late notice only limits coverage if it materially harms defense.',
        },
        {
          clauseId: '§11',
          title: 'Governing Law, Venue, and Dispute Resolution',
          pageNumber: 6,
          category: 'Dispute Resolution',
          riskLevel: 'Low',
          riskReason: 'Standard Delaware law with mandatory single-arbitrator AAA arbitration and class action waiver.',
          plainLanguage:
            'Delaware law governs the agreement. Disputes require 30 days of executive talks first, followed by private arbitration in Wilmington, Delaware instead of a jury trial or class action.',
          keyTakeaway: 'Standard commercial arbitration clause.',
          exactQuote: 'submitted to binding arbitration administered by the American Arbitration Association (AAA) in Wilmington, Delaware',
          actionRequired: 'No urgent change required unless Illinois venue is strongly preferred.',
        },
      ],
      glossary: [
        {
          term: 'Liquidated Damages',
          definition: 'A predetermined sum agreed upon in advance that one party pays if they breach or cancel the contract early.',
          contextInDocument: 'Used in Section 8 to require payment of 100% of remaining subscription fees if Customer cancels for convenience.',
          pageNumber: 4,
        },
        {
          term: 'Indemnification',
          definition: 'A contractual promise by one party to cover the legal defense costs and financial losses of the other party if a third party files a lawsuit.',
          contextInDocument: 'Provider covers IP infringement lawsuits; Customer covers privacy violations arising from uploaded data.',
          pageNumber: 5,
        },
        {
          term: 'Consequential Damages',
          definition: 'Indirect financial losses that flow from a breach, such as lost future sales, missed opportunities, or reputational harm.',
          contextInDocument: 'Excluded for both parties under Section 10, except for indemnification, confidentiality, and payment obligations.',
          pageNumber: 5,
        },
        {
          term: 'Force Majeure',
          definition: 'An extraordinary, uncontrollable event (like a war, disaster, or major outage) that temporarily excuses a party from performing its duties.',
          contextInDocument: 'Excuses non-performance except for Customer’s payment obligations.',
          pageNumber: 6,
        },
        {
          term: 'Perpetual, Irrevocable License',
          definition: 'A permanent permission to use something forever that cannot be canceled or taken back later.',
          contextInDocument: 'Applies to de-identified, aggregated analytics derived from Customer’s Platform usage.',
          pageNumber: 3,
        },
      ],
      obligations: [
        {
          id: 'ob-1',
          party: 'Customer',
          obligation: 'Pay $144,000 annual subscription fee net 30 days from invoice date.',
          condition: 'Invoiced annually in advance; undisputed amounts only.',
          clauseId: '§4',
          pageNumber: 2,
          priority: 'Critical',
        },
        {
          id: 'ob-2',
          party: 'Customer',
          obligation: 'Limit platform usage strictly to 120 Named Users for internal business operations.',
          condition: 'Unless expanded by signed written amendment.',
          clauseId: '§2',
          pageNumber: 1,
          priority: 'Standard',
        },
        {
          id: 'ob-3',
          party: 'Provider',
          obligation: 'Maintain 99.5% monthly production uptime availability.',
          condition: 'Excludes scheduled maintenance announced 48 hours ahead.',
          clauseId: '§5',
          pageNumber: 3,
          priority: 'Critical',
        },
        {
          id: 'ob-4',
          party: 'Provider',
          obligation: 'Maintain SOC 2 Type II security controls and notify Customer of confirmed data breaches.',
          condition: 'No later than 72 hours after confirmation.',
          clauseId: '§7',
          pageNumber: 4,
          priority: 'Critical',
        },
        {
          id: 'ob-5',
          party: 'Customer',
          obligation: 'Export all Customer Data via CSV/API after expiration or termination.',
          condition: 'Within 30 days before permanent deletion begins.',
          clauseId: '§7',
          pageNumber: 4,
          priority: 'Conditional',
        },
        {
          id: 'ob-6',
          party: 'Both Parties',
          obligation: 'Engage in good-faith executive negotiation prior to initiating AAA arbitration.',
          condition: 'Mandatory 30-day negotiation period.',
          clauseId: '§11',
          pageNumber: 6,
          priority: 'Standard',
        },
      ],
      deadlines: [
        {
          id: 'dl-1',
          label: 'Invoice Dispute Window',
          timeframe: '15 days from invoice receipt',
          triggerEvent: 'Receipt of any invoice from Provider',
          dueDateOrRule: 'Written dispute within 15 days (or waived)',
          party: 'Customer',
          consequence: 'Dispute rights permanently waived; full invoice payable.',
          clauseId: '§4',
          pageNumber: 2,
          urgency: 'High',
        },
        {
          id: 'dl-2',
          label: 'Invoice Payment Due',
          timeframe: 'Net 30 days',
          triggerEvent: 'Invoice date ($144,000 annual)',
          dueDateOrRule: 'Due 30 days after invoice; suspension risk at 45 days overdue',
          party: 'Customer',
          consequence: '1.5% monthly late interest and possible suspension after 10-day warning.',
          clauseId: '§4',
          pageNumber: 2,
          urgency: 'High',
        },
        {
          id: 'dl-3',
          label: 'SLA Service Credit Claim',
          timeframe: '20 days post-month',
          triggerEvent: 'Monthly uptime below 99.5%',
          dueDateOrRule: 'Within 20 days after affected calendar month ends',
          party: 'Customer',
          consequence: 'Forfeits 5%–15% monthly fee credit.',
          clauseId: '§5',
          pageNumber: 3,
          urgency: 'Medium',
        },
        {
          id: 'dl-4',
          label: 'Security Breach Notification',
          timeframe: '72 hours',
          triggerEvent: 'Confirmed unauthorized disclosure of Customer Data',
          dueDateOrRule: 'Within 72 hours of confirmation',
          party: 'Provider',
          consequence: 'Material breach of Section 7 data protection commitment.',
          clauseId: '§7',
          pageNumber: 4,
          urgency: 'High',
        },
        {
          id: 'dl-5',
          label: 'Renewal Price Increase Notice',
          timeframe: '90 days before term end',
          triggerEvent: 'Upcoming renewal term (Oct 16, 2028)',
          dueDateOrRule: 'On or before October 16, 2028 (max 8% increase)',
          party: 'Provider',
          consequence: 'Cannot apply increase without timely advance notice.',
          clauseId: '§3',
          pageNumber: 2,
          urgency: 'Medium',
        },
        {
          id: 'dl-6',
          label: 'Non-Renewal Opt-Out Notice',
          timeframe: '60 days before term end',
          triggerEvent: 'Initial Term ending January 14, 2029',
          dueDateOrRule: 'On or before November 15, 2028',
          party: 'Either Party',
          consequence: 'Auto-renews for 12 more months at up to +8% fee.',
          clauseId: '§3',
          pageNumber: 2,
          urgency: 'High',
        },
        {
          id: 'dl-7',
          label: 'Post-Termination Data Export',
          timeframe: '30 days post-exit',
          triggerEvent: 'Expiration or termination of Agreement',
          dueDateOrRule: '30-day export window; deleted within 60 days after',
          party: 'Customer',
          consequence: 'Permanent deletion of Customer Data from active systems and backups.',
          clauseId: '§7',
          pageNumber: 4,
          urgency: 'High',
        },
      ],
      analyzedAt: '2026-12-20T10:31:15.000Z',
    },
    qaHistory: [],
  };

  const leaseRecord: LegalDocumentRecord = {
    id: 'sample-lease-2027',
    title: 'Cedar Terrace Residential Lease Agreement',
    fileName: 'Harborview_Lease_Unit3B_2027.pdf',
    format: 'PDF',
    pageCount: leaseDocPages.length,
    wordCount: leaseWordCount,
    extractionMethod: 'curated-sample',
    usedOcr: false,
    isSample: true,
    uploadedAt: '2026-12-21T14:15:00.000Z',
    pages: leaseDocPages,
    chunks: leaseChunks,
    embeddingStatus: 'lexical-only',
    analysis: {
      documentType: 'Residential Lease Agreement',
      governingLaw: 'Portland, Oregon residential tenancy rules',
      effectiveDate: 'April 1, 2027',
      termSummary: '12-month fixed lease ($2,450/month), converts to month-to-month',
      executiveSummary:
        'Standard 12-month residential lease between Harborview Property Holdings LLC and Elena Rostova for Unit 3B at 418 Cedar Terrace ($2,450/month rent plus $2,850 combined refundable deposits). Notable items include a 45-day non-renewal notice deadline (February 15, 2028), a 31-day statutory deposit return rule, a $95 late fee after the 4th of the month, and an optional $3,675 early lease-break fee.',
      riskOverview:
        'Generally balanced residential lease. Confirm pet weight limits match your pet addendum, document move-in condition with timestamped photos to protect your $2,850 deposit, and verify renter’s insurance coverage.',
      topConcerns: [
        'Lease converts automatically to month-to-month unless 45-day notice is given by Feb 15, 2028 (§1, p. 1).',
        'Early termination requires $3,675 (1.5 months’ rent) plus 30 days’ written notice (§6, p. 3).',
        'Strict 48-hour obligation to report leaks or electrical hazards in writing (§4, p. 2).',
      ],
      parties: [
        {
          name: 'Harborview Property Holdings LLC',
          role: 'Landlord',
          description: 'Property owner responsible for water, sewer, trash, and 24-hour entry notice.',
        },
        {
          name: 'Elena Rostova',
          role: 'Tenant',
          description: 'Residential tenant paying rent, electricity, gas, and internet.',
        },
      ],
      clauses: [
        {
          clauseId: '§1',
          title: 'Lease Term and Possession',
          pageNumber: 1,
          category: 'Renewal & Term',
          riskLevel: 'Medium',
          riskReason: 'Automatically converts to month-to-month without 45 days’ advance notice.',
          plainLanguage:
            'Your lease runs from April 1, 2027 to March 31, 2028. If you plan to move out at the end, you must tell the landlord in writing by February 15, 2028 — otherwise it rolls into a month-to-month lease.',
          keyTakeaway: 'Send move-out notice on or before February 15, 2028.',
          exactQuote: 'written notice of intent not to renew at least forty-five (45) days prior to March 31, 2028',
          actionRequired: 'Set a reminder for January 31, 2028 to decide on renewal.',
        },
        {
          clauseId: '§6',
          title: 'Early Termination and Break Fee',
          pageNumber: 3,
          category: 'Termination',
          riskLevel: 'High',
          riskReason: 'Fixed break fee of $3,675 plus 30 days’ notice applies to leaving early.',
          plainLanguage:
            'If you need to move out before March 31, 2028, you can cancel the lease by giving 30 days’ written notice and paying 1.5 months’ rent ($3,675) to release yourself from further payments.',
          keyTakeaway: 'Leaving early costs $3,675 plus your notice period.',
          exactQuote: 'pay an early termination fee equal to one and one-half (1.5) months’ rent ($3,675.00) plus thirty (30) days’ advance written notice',
          actionRequired: 'Confirm whether statutory protections (e.g., relocation) apply before invoking.',
        },
        {
          clauseId: '§3',
          title: 'Security Deposit and Return Timeline',
          pageNumber: 2,
          category: 'Deposits',
          riskLevel: 'Low',
          riskReason: 'Clear 31-day return timeline and itemized accounting obligation.',
          plainLanguage:
            'You put down $2,450 for security plus a $400 pet deposit ($2,850 total, both refundable). The landlord has 31 days after you hand back the keys to refund your money or send an itemized list of deductions.',
          keyTakeaway: 'Take dated move-in and move-out photos to contest unfair deductions.',
          exactQuote: 'Within thirty-one (31) days following surrender of the Premises and return of all keys',
          actionRequired: 'Complete move-in inspection checklist on day one.',
        },
        {
          clauseId: '§5',
          title: 'Landlord Right of Entry',
          pageNumber: 3,
          category: 'Privacy & Access',
          riskLevel: 'Low',
          riskReason: 'Requires 24-hour written notice and restricts hours to 8 AM–8 PM.',
          plainLanguage:
            'Except in emergencies, your landlord cannot enter without giving you at least 24 hours’ written notice, and visits must happen between 8:00 AM and 8:00 PM.',
          keyTakeaway: 'Strong tenant privacy protection.',
          exactQuote: 'at least twenty-four (24) hours’ advance written notice before entering the Premises',
          actionRequired: 'None required.',
        },
      ],
      glossary: [
        {
          term: 'Ordinary Wear and Tear',
          definition: 'Expected minor aging of an apartment from normal everyday living (e.g., lightly faded paint or minor carpet wear).',
          contextInDocument: 'Landlord cannot deduct ordinary wear and tear from your $2,450 security deposit.',
          pageNumber: 2,
        },
        {
          term: 'Month-to-Month Tenancy',
          definition: 'A flexible ongoing lease that renews automatically every month until either side gives required notice.',
          contextInDocument: 'Automatically begins after March 31, 2028 if neither side serves 45-day notice.',
          pageNumber: 1,
        },
      ],
      obligations: [
        {
          id: 'lob-1',
          party: 'Tenant',
          obligation: 'Pay $2,450.00 monthly rent on the 1st (grace period through 4th).',
          condition: 'Late fee of $95.00 after 11:59 PM on the 4th.',
          clauseId: '§2',
          pageNumber: 1,
          priority: 'Critical',
        },
        {
          id: 'lob-2',
          party: 'Tenant',
          obligation: 'Report leaks, electrical hazards, or appliance failures in writing.',
          condition: 'Within 48 hours of discovery.',
          clauseId: '§4',
          pageNumber: 2,
          priority: 'Standard',
        },
        {
          id: 'lob-3',
          party: 'Landlord',
          obligation: 'Refund deposits or provide itemized written deductions.',
          condition: 'Within 31 days after surrender and key return.',
          clauseId: '§3',
          pageNumber: 2,
          priority: 'Critical',
        },
        {
          id: 'lob-4',
          party: 'Landlord',
          obligation: 'Provide 24 hours’ written notice before non-emergency entry.',
          condition: 'Only between 8:00 AM and 8:00 PM.',
          clauseId: '§5',
          pageNumber: 3,
          priority: 'Standard',
        },
      ],
      deadlines: [
        {
          id: 'ldl-1',
          label: 'Monthly Rent Grace Cutoff',
          timeframe: '4th of each month',
          triggerEvent: 'Rent due on the 1st',
          dueDateOrRule: '11:59 PM on the 4th calendar day',
          party: 'Tenant',
          consequence: '$95.00 late fee charged.',
          clauseId: '§2',
          pageNumber: 1,
          urgency: 'High',
        },
        {
          id: 'ldl-2',
          label: 'Repair Issue Notice',
          timeframe: '48 hours',
          triggerEvent: 'Discovery of leak, electrical hazard, or broken appliance',
          dueDateOrRule: 'Written report within 48 hours',
          party: 'Tenant',
          consequence: 'Risk of secondary damage liability.',
          clauseId: '§4',
          pageNumber: 2,
          urgency: 'Medium',
        },
        {
          id: 'ldl-3',
          label: 'Non-Renewal Notice',
          timeframe: '45 days before lease ends',
          triggerEvent: 'Term ending March 31, 2028',
          dueDateOrRule: 'On or before February 15, 2028',
          party: 'Either Party',
          consequence: 'Converts automatically to month-to-month tenancy.',
          clauseId: '§1',
          pageNumber: 1,
          urgency: 'High',
        },
        {
          id: 'ldl-4',
          label: 'Security Deposit Return',
          timeframe: '31 days post-move-out',
          triggerEvent: 'Surrender of Premises and all keys',
          dueDateOrRule: 'Full refund or itemized accounting within 31 days',
          party: 'Landlord',
          consequence: 'Potential statutory penalty for late deposit withholding.',
          clauseId: '§3',
          pageNumber: 2,
          urgency: 'Medium',
        },
      ],
      analyzedAt: '2026-12-21T14:16:00.000Z',
    },
    qaHistory: [],
  };

  return [msaRecord, leaseRecord];
}
