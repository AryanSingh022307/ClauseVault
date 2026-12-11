import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

interface SectionBlock {
  heading: string;
  paragraphs: string[];
}

interface PdfPageSpec {
  pageTitle: string;
  sections: SectionBlock[];
}

interface SamplePdfDefinition {
  filename: string;
  documentTitle: string;
  subtitle: string;
  pages: PdfPageSpec[];
}

const SAMPLE_DEFINITIONS: SamplePdfDefinition[] = [
  {
    filename: 'Nexus_Cloud_MSA_2026.pdf',
    documentTitle: 'MASTER SERVICES AGREEMENT',
    subtitle: 'Nexus Cloud Systems, Inc. & Meridian Retail Group LLC · Effective March 15, 2026',
    pages: [
      {
        pageTitle: 'Section 1 — Definitions, Scope, and Subscription Term',
        sections: [
          {
            heading: '1.1 Parties and Effective Date',
            paragraphs: [
              'This Master Services Agreement ("Agreement") is entered into as of March 15, 2026 ("Effective Date") by and between Nexus Cloud Systems, Inc., a Delaware corporation with principal offices in Austin, Texas ("Provider"), and Meridian Retail Group LLC, an Illinois limited liability company ("Customer").',
              'Provider agrees to deliver enterprise cloud analytics, compliance ledger indexing, and real-time telemetry services ("Subscribed Services") as specified in mutually executed Order Forms governed by this Agreement.',
            ],
          },
          {
            heading: '1.2 Initial Term and Renewal',
            paragraphs: [
              'The initial subscription term shall run for thirty-six (36) consecutive months commencing on the Effective Date ("Initial Term"). Upon expiration of the Initial Term, this Agreement shall automatically renew for successive twelve (12) month renewal terms unless either party delivers written notice of non-renewal at least sixty (60) calendar days prior to the end of the then-current term.',
              'Provider shall furnish written renewal reminders at least ninety (90) days prior to any renewal cutoff date. Usage overages beyond contracted seat allocations shall be reconciled quarterly at the rate schedule attached to the applicable Order Form.',
            ],
          },
        ],
      },
      {
        pageTitle: 'Section 2 — Fees, Invoicing, and Service Level Agreement (SLA)',
        sections: [
          {
            heading: '2.1 Payment Terms and Late Interest',
            paragraphs: [
              'Customer shall pay all undisputed invoices within thirty (30) calendar days from the date of invoice receipt ("Net 30"). All amounts are payable in United States Dollars via ACH or wire transfer.',
              'Any undisputed amount remaining unpaid past the Net 30 due date shall accrue late payment interest at the rate of 1.5% per month (18% annualized), or the maximum rate permitted by applicable law, whichever is lower. Renewal subscription fees may be adjusted annually by no more than 4.0% or the US Consumer Price Index (CPI-U) change, whichever is less.',
            ],
          },
          {
            heading: '2.2 Monthly Uptime Guarantee and Service Credits',
            paragraphs: [
              'Provider guarantees a Monthly Uptime Percentage of at least 99.95% for the production Subscribed Services environment across each calendar month, excluding scheduled maintenance windows announced at least 72 hours in advance.',
              'If Monthly Uptime falls below 99.95% but remains at or above 99.0%, Customer is eligible for a Service Credit equal to 10% of the monthly recurring fee for the affected month. If Monthly Uptime drops below 99.0%, Customer is eligible for a Service Credit equal to 25% of the monthly recurring fee.',
              'To receive any Service Credit, Customer must submit a written credit claim to billing-sla@nexuscloud.example within fifteen (15) business days following the end of the calendar month in which the downtime occurred, accompanied by timestamps and incident ticket references.',
            ],
          },
        ],
      },
      {
        pageTitle: 'Section 3 — Confidentiality, Security, and Limitation of Liability',
        sections: [
          {
            heading: '3.1 Limitation of Liability and Super-Cap',
            paragraphs: [
              'EXCEPT FOR EXCLUDED CLAIMS, IN NO EVENT SHALL EITHER PARTY BE LIABLE FOR INDIRECT, INCIDENTAL, CONSEQUENTIAL, SPECIAL, OR PUNITIVE DAMAGES, INCLUDING LOST PROFITS OR BUSINESS INTERRUPTION.',
              'Subject to the Super-Cap below, each party’s aggregate cumulative liability arising out of or related to this Agreement shall not exceed the total fees paid or payable by Customer to Provider during the twelve (12) months immediately preceding the first event giving rise to liability ("General Liability Cap").',
              'For claims arising from a party’s breach of Section 3.2 (Confidentiality), unauthorized disclosure of Customer Personal Data, or Data Security Breach obligations, the aggregate liability cap shall be increased to two times (2x) the annual fees paid in the preceding twelve (12) months, equivalent to twenty-four (24) months of fees ("Super-Cap"). Indemnification obligations for third-party intellectual property infringement and willful misconduct are uncapped.',
            ],
          },
          {
            heading: '3.2 Confidentiality Survival',
            paragraphs: [
              'Each receiving party shall protect Confidential Information using no less than reasonable care and shall not disclose it except to employees or contractors bound by written confidentiality obligations at least as protective as this Agreement. Confidentiality obligations survive termination for five (5) years, and indefinitely with respect to trade secrets.',
            ],
          },
        ],
      },
      {
        pageTitle: 'Section 4 — Termination and Governing Law',
        sections: [
          {
            heading: '4.1 Termination for Cause and Convenience',
            paragraphs: [
              'Either party may terminate this Agreement for material breach if the breaching party fails to cure such breach within thirty (30) days after receiving written notice specifying the breach in reasonable detail.',
              'Customer may terminate this Agreement for convenience at any time after completion of month eighteen (18) of the Initial Term by providing at least ninety (90) calendar days’ prior written notice to Provider and paying an early termination fee equal to twenty-five percent (25%) of the remaining committed fees for the remainder of the Initial Term.',
            ],
          },
          {
            heading: '4.2 Governing Law and Binding Arbitration',
            paragraphs: [
              'This Agreement and any dispute arising hereunder shall be governed by and construed in accordance with the substantive laws of the State of Delaware, without regard to its conflict-of-laws principles.',
              'Any unresolved dispute, controversy, or claim arising out of or relating to this Agreement shall be resolved exclusively by binding arbitration administered by the American Arbitration Association (AAA) under its Commercial Arbitration Rules, with the seat and venue of arbitration located in Wilmington, Delaware.',
            ],
          },
        ],
      },
    ],
  },
  {
    filename: 'Meridian_InfoSec_Remote_Policy_2026.pdf',
    documentTitle: 'CORPORATE INFORMATION SECURITY & REMOTE WORK POLICY',
    subtitle: 'Meridian Retail Group LLC · Document ID: POL-SEC-2026-04 · Effective January 1, 2026',
    pages: [
      {
        pageTitle: 'Part I — Identity, Authentication, and Data Classification',
        sections: [
          {
            heading: '1. Authentication, Passphrases, and MFA Controls',
            paragraphs: [
              'All Meridian employees, executives, and authorized contractors must authenticate through the corporate Single Sign-On (SSO) gateway protected by mandatory Multi-Factor Authentication (MFA). Approved MFA factors are limited to hardware FIDO2 security keys or FIPS-compliant TOTP authenticator applications; SMS-based one-time codes are strictly prohibited for privileged or corporate access.',
              'Corporate SSO passphrases must contain a minimum length of sixteen (16) characters and are screened against known compromised credential dictionaries. In alignment with NIST SP 800-63B guidance, Meridian does not enforce arbitrary 90-day password expiration; passphrases must be rotated immediately upon suspected or confirmed compromise.',
            ],
          },
          {
            heading: '2. Data Classification Tiers and Retention Schedule',
            paragraphs: [
              'All enterprise information assets must be labeled under one of four classification tiers: Public, Internal, Confidential, or Restricted. Restricted data includes payment card records, Social Security numbers, authentication secrets, and regulated financial audit logs.',
              'Restricted Personally Identifiable Information (PII) and regulated financial transaction logs must be retained in immutable encrypted storage for seven (7) years before scheduled cryptographic erasure. Temporary API and contractor access tokens issued for external engagements must automatically expire after fourteen (14) calendar days unless renewed through Security Operations.',
            ],
          },
        ],
      },
      {
        pageTitle: 'Part II — Incident Response SLAs and Vendor Assurance',
        sections: [
          {
            heading: '3. Security Incident Reporting and Escalation SLA',
            paragraphs: [
              'Any suspected or confirmed Severity 1 (Critical) security incident—including unauthorized production data access, ransomware activity, or compromise of privileged credentials—must be reported by personnel to the Security Operations Center (SOC) within thirty (30) minutes of initial detection via the dedicated incident hotline or PagerDuty bridge.',
              'Legal and Privacy counsel must complete a formal regulatory breach notification assessment within twenty-four (24) hours of Severity 1 declaration. Following containment and recovery, the incident commander must publish a written post-incident Root Cause Analysis (RCA) with corrective action owners within five (5) business days.',
            ],
          },
          {
            heading: '4. Third-Party Vendor and Sub-Processor Security Review',
            paragraphs: [
              'All Tier-1 vendors and sub-processors that store, process, or transmit Meridian Confidential or Restricted data must undergo an annual third-party security review prior to contract execution and each renewal cycle.',
              'As a mandatory baseline, every Tier-1 sub-processor must provide a current, independent annual SOC 2 Type II report or ISO/IEC 27001 certification covering the in-scope production systems, alongside annual penetration test executive summaries.',
            ],
          },
        ],
      },
      {
        pageTitle: 'Part III — Endpoint Hardening and International Remote Work',
        sections: [
          {
            heading: '5. Endpoint Encryption and Network Access Rules',
            paragraphs: [
              'Workstations accessing Meridian internal repositories must be enrolled in company-managed Mobile Device Management (MDM) with full-disk AES-256 encryption enabled (FileVault on macOS or BitLocker on Windows).',
              'Connecting from untrusted public Wi-Fi networks (including hotels, airports, and cafes) requires an active corporate WireGuard or IPsec VPN tunnel prior to accessing any internal application or source repository.',
            ],
          },
          {
            heading: '6. Cross-Border and International Remote Work Authorization',
            paragraphs: [
              'Employees wishing to work remotely from outside their primary country of employment must submit a formal International Work Request and obtain prior written approval from both Human Resources (HR) and Legal at least twenty-one (21) calendar days in advance of travel.',
              'Approved temporary international remote work is strictly capped at thirty (30) calendar days per rolling twelve-month period to mitigate permanent establishment tax exposure, export-control restrictions, and cross-border data residency violations. Accessing Restricted systems from sanctioned jurisdictions is strictly prohibited.',
            ],
          },
        ],
      },
    ],
  },
];

function wrapText(text: string, maxCharsPerLine: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxCharsPerLine) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) {
    lines.push(current);
  }
  return lines;
}

export async function generateSamplePdfBuffer(def: SamplePdfDefinition): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const pageWidth = 612;
  const pageHeight = 792;
  const marginX = 52;

  def.pages.forEach((pageSpec, idx) => {
    const page = pdfDoc.addPage([pageWidth, pageHeight]);
    let y = pageHeight - 56;

    // Document Header on Page 1, running header on subsequent pages
    if (idx === 0) {
      page.drawText(def.documentTitle, {
        x: marginX,
        y,
        size: 15,
        font: fontBold,
        color: rgb(0.06, 0.09, 0.16),
      });
      y -= 18;
      page.drawText(def.subtitle, {
        x: marginX,
        y,
        size: 9.5,
        font: fontRegular,
        color: rgb(0.35, 0.4, 0.48),
      });
      y -= 24;
    } else {
      page.drawText(`${def.documentTitle} — ${def.filename}`, {
        x: marginX,
        y,
        size: 8.5,
        font: fontRegular,
        color: rgb(0.42, 0.47, 0.54),
      });
      y -= 22;
    }

    page.drawText(pageSpec.pageTitle, {
      x: marginX,
      y,
      size: 12.5,
      font: fontBold,
      color: rgb(0.11, 0.3, 0.85),
    });
    y -= 24;

    for (const section of pageSpec.sections) {
      page.drawText(section.heading, {
        x: marginX,
        y,
        size: 11,
        font: fontBold,
        color: rgb(0.1, 0.14, 0.22),
      });
      y -= 16;

      for (const paragraph of section.paragraphs) {
        const lines = wrapText(paragraph, 88);
        for (const line of lines) {
          page.drawText(line, {
            x: marginX,
            y,
            size: 10,
            font: fontRegular,
            color: rgb(0.15, 0.2, 0.28),
          });
          y -= 14.5;
        }
        y -= 8;
      }
      y -= 8;
    }

    page.drawText(`Page ${idx + 1} of ${def.pages.length}`, {
      x: marginX,
      y: 34,
      size: 8.5,
      font: fontRegular,
      color: rgb(0.45, 0.5, 0.58),
    });
  });

  return pdfDoc.save();
}

export async function getAllSamplePdfs(): Promise<Array<{ filename: string; buffer: Uint8Array }>> {
  const results: Array<{ filename: string; buffer: Uint8Array }> = [];
  for (const def of SAMPLE_DEFINITIONS) {
    const buffer = await generateSamplePdfBuffer(def);
    results.push({ filename: def.filename, buffer });
  }
  return results;
}

export async function getSamplePdfByFilename(filename: string): Promise<Uint8Array | null> {
  const def = SAMPLE_DEFINITIONS.find((d) => d.filename === filename);
  if (!def) return null;
  return generateSamplePdfBuffer(def);
}
