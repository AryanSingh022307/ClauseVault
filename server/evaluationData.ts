import type { EvalQuestionSpec } from '../src/types.ts';

export const EVALUATION_QUESTIONS: EvalQuestionSpec[] = [
  // 10 Answerable Questions
  {
    id: 1,
    type: 'answerable',
    question:
      'What is the monthly uptime guarantee under the SLA, and within how many business days must a service credit claim be submitted?',
    expectedFacts:
      '99.95% monthly uptime guarantee; written service credit claims must be submitted within 15 business days after the end of the affected calendar month.',
    expectedSource: 'Nexus_Cloud_MSA_2026.pdf',
    expectedPage: 2,
    requiredTermGroups: [['99.95%'], ['15', 'fifteen']],
  },
  {
    id: 2,
    type: 'answerable',
    question:
      'What is the general limitation of liability cap, and what is the enhanced super-cap for confidentiality or data breach claims in the MSA?',
    expectedFacts:
      'General liability cap is 12 months of fees paid or payable preceding the claim; super-cap for confidentiality breach or data security breach is 2x annual fees (24 months of fees).',
    expectedSource: 'Nexus_Cloud_MSA_2026.pdf',
    expectedPage: 3,
    requiredTermGroups: [
      ['12', 'twelve'],
      ['2x', 'two times', '24', 'twenty-four'],
    ],
  },
  {
    id: 3,
    type: 'answerable',
    question:
      'Under what conditions, notice period, and early termination fee can the customer terminate the Master Services Agreement for convenience?',
    expectedFacts:
      'After month 18 of the Initial Term, with at least 90 calendar days prior written notice and an early termination fee of 25% of remaining committed fees.',
    expectedSource: 'Nexus_Cloud_MSA_2026.pdf',
    expectedPage: 4,
    requiredTermGroups: [
      ['18', 'eighteen'],
      ['90', 'ninety'],
      ['25%', 'twenty-five percent'],
    ],
  },
  {
    id: 4,
    type: 'answerable',
    question:
      'What are the invoice payment terms and the late payment interest rate in the Nexus Cloud MSA?',
    expectedFacts:
      'Net 30 calendar days from invoice receipt; late payment interest accrues at 1.5% per month (18% annualized) or the maximum permitted by law.',
    expectedSource: 'Nexus_Cloud_MSA_2026.pdf',
    expectedPage: 2,
    requiredTermGroups: [['30', 'thirty'], ['1.5%']],
  },
  {
    id: 5,
    type: 'answerable',
    question:
      'Which jurisdiction’s laws govern the Master Services Agreement and in what city must binding arbitration be seated?',
    expectedFacts:
      'Governed by the laws of the State of Delaware; binding arbitration under AAA Commercial Rules seated in Wilmington, Delaware.',
    expectedSource: 'Nexus_Cloud_MSA_2026.pdf',
    expectedPage: 4,
    requiredTermGroups: [['delaware'], ['wilmington']],
  },
  {
    id: 6,
    type: 'answerable',
    question:
      'What is the minimum corporate SSO passphrase length and which MFA methods are permitted under the Information Security Policy?',
    expectedFacts:
      'Minimum passphrase length of 16 characters; permitted MFA methods are hardware FIDO2 security keys or FIPS-compliant TOTP authenticator apps (SMS is prohibited).',
    expectedSource: 'Meridian_InfoSec_Remote_Policy_2026.pdf',
    expectedPage: 1,
    requiredTermGroups: [['16', 'sixteen'], ['fido2'], ['totp']],
  },
  {
    id: 7,
    type: 'answerable',
    question:
      'How fast must a Severity 1 security incident be reported to the SOC, and within how many business days is the post-incident Root Cause Analysis due?',
    expectedFacts:
      'Must be reported to the SOC within 30 minutes of initial detection; written post-incident Root Cause Analysis (RCA) is due within 5 business days.',
    expectedSource: 'Meridian_InfoSec_Remote_Policy_2026.pdf',
    expectedPage: 2,
    requiredTermGroups: [
      ['30', 'thirty'],
      ['5', 'five'],
    ],
  },
  {
    id: 8,
    type: 'answerable',
    question:
      'What advance approval lead time and annual day cap apply when working remotely outside one’s primary country of employment?',
    expectedFacts:
      'Requires prior written approval from both HR and Legal at least 21 calendar days in advance, and is capped at 30 calendar days per rolling 12-month period.',
    expectedSource: 'Meridian_InfoSec_Remote_Policy_2026.pdf',
    expectedPage: 3,
    requiredTermGroups: [
      ['21', 'twenty-one'],
      ['30', 'thirty'],
    ],
  },
  {
    id: 9,
    type: 'answerable',
    question:
      'How long must Restricted PII and regulated financial logs be retained, and when do temporary contractor access tokens expire?',
    expectedFacts:
      'Restricted PII and financial transaction logs are retained for 7 years; temporary contractor access tokens expire automatically after 14 calendar days.',
    expectedSource: 'Meridian_InfoSec_Remote_Policy_2026.pdf',
    expectedPage: 1,
    requiredTermGroups: [
      ['7', 'seven'],
      ['14', 'fourteen'],
    ],
  },
  {
    id: 10,
    type: 'answerable',
    question:
      'What annual security certifications or attestations are required for Tier-1 sub-processors handling Confidential or Restricted data?',
    expectedFacts:
      'Annual independent SOC 2 Type II report or ISO/IEC 27001 certification covering in-scope production systems, plus annual penetration test executive summaries.',
    expectedSource: 'Meridian_InfoSec_Remote_Policy_2026.pdf',
    expectedPage: 2,
    requiredTermGroups: [['soc 2'], ['27001']],
  },

  // 5 Unanswerable Questions (not present anywhere in either PDF)
  {
    id: 11,
    type: 'unanswerable',
    question:
      'What is the exact dollar amount of cyber liability insurance coverage Nexus Cloud Systems is required to maintain under the MSA?',
    expectedFacts: 'Not found in document.',
  },
  {
    id: 12,
    type: 'unanswerable',
    question:
      'Who is the named Chief Information Security Officer (CISO) at Meridian Retail Group who signed off on POL-SEC-2026-04?',
    expectedFacts: 'Not found in document.',
  },
  {
    id: 13,
    type: 'unanswerable',
    question:
      'What monthly dollar reimbursement stipend does Meridian provide remote employees for ergonomic desk equipment and home fiber internet?',
    expectedFacts: 'Not found in document.',
  },
  {
    id: 14,
    type: 'unanswerable',
    question:
      'What daily financial liquidated damages penalty applies if Nexus Cloud misses the June 30, 2026 custom API migration deadline?',
    expectedFacts: 'Not found in document.',
  },
  {
    id: 15,
    type: 'unanswerable',
    question:
      'Which specific cloud availability zones in Tokyo or Sydney are designated for Meridian disaster recovery failover replication?',
    expectedFacts: 'Not found in document.',
  },
];
