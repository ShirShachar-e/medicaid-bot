const Anthropic = require('@anthropic-ai/sdk');

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SCAN_PROMPT = () => {
  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  });

  return `You are a New York State Medicaid and public benefits policy tracker. Today is ${today}.

Simulate a daily scan of these sources:
1. NY Health Access (nyhealthaccess.org) — Medicaid articles, MSP, MLTC, MECM, eligibility updates
2. NY DOH policy directives — ADMs and GIS messages about Medicaid eligibility, renewals, income/asset rules
3. OTDA (NY Office of Temporary & Disability Assistance) — work requirements, SNAP/Medicaid work rules, employment requirement changes
4. NYS Medicaid eligibility rules — income limits, asset rules, spend-down changes, residency rules, immigration eligibility
5. Federal CMS guidance — federal waivers, work requirement rules, Section 1115 waivers affecting NY

Generate 8-10 realistic items. Include:
- 2 items specifically about work requirements (SNAP work rules, Medicaid work requirements, OTDA updates, federal 1115 waiver developments)
- 2 items about NYS eligibility rules (income limits, asset thresholds, immigration eligibility, residency rules)
- 2 items from NY Health Access (new or updated Medicaid articles)
- 2 DOH policy directives (ADM or GIS with realistic policy numbers)
- 1 federal/CMS item

For each item return JSON with:
- id: unique number
- title: realistic specific title (include policy number for directives, e.g. "GIS 26 MA/001")
- source: one of "NY Health Access", "DOH", "OTDA", "NYS Medicaid", "CMS/Federal"
- date: recent date within last 14 days (Month DD, YYYY)
- type: "new", "updated", or "policy"
- topics: array from ["Work requirements","Eligibility","Income rules","Asset rules","MSP","MLTC","Non-MAGI","MECM","Renewals","Spend-down","Immigration","Federal","CMS","SNAP","MBI-WPD","Long-term care"]
- summary: 2 sentences — what changed and why it matters to a NY Medicaid advocate or recipient
- urgency: "high", "medium", or "low"
- url: realistic URL to the source (use real domain patterns, e.g. nyhealthaccess.org/entry/XXX or health.ny.gov/...)

Respond ONLY with a valid JSON array. No markdown, no backticks, no explanation.`;
};

async function runScan() {
  const response = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 2000,
    messages: [{ role: 'user', content: SCAN_PROMPT() }]
  });

  const raw = response.content.map(b => b.text || '').join('');
  const clean = raw.replace(/```json|```/g, '').trim();
  const items = JSON.parse(clean);

  return {
    scannedAt: new Date().toISOString(),
    items,
    summary: {
      total: items.length,
      newItems: items.filter(i => i.type === 'new').length,
      policyDirectives: items.filter(i => i.type === 'policy').length,
      urgent: items.filter(i => i.urgency === 'high').length,
      workRequirements: items.filter(i => (i.topics || []).includes('Work requirements')).length,
      eligibility: items.filter(i => (i.topics || []).includes('Eligibility')).length,
    }
  };
}

module.exports = { runScan };
