import { Pool } from "pg";
import bcrypt from "bcryptjs";
const db = new Pool({ connectionString: process.env.DATABASE_URL });
async function main() {
  if (process.env.NODE_ENV === "production")
    throw new Error("Synthetic demo seed is disabled in production");
  const accounts: Array<
    [
      string,
      string,
      string,
      (
        | "policyholder"
        | "insurance_agent"
        | "underwriter"
        | "claims_officer"
        | "finance_officer"
        | "administrator"
      ),
    ]
  > = [
    [
      "policyholder@insurecore.test",
      "DemoPolicyholder!26",
      "Synthetic Policyholder",
      "policyholder",
    ],
    [
      "agent@insurecore.test",
      "DemoAgent!26",
      "Synthetic Agent",
      "insurance_agent",
    ],
    [
      "underwriter@insurecore.test",
      "DemoUnderwriter!26",
      "Synthetic Underwriter",
      "underwriter",
    ],
    [
      "claims@insurecore.test",
      "DemoClaims!26",
      "Synthetic Claims Officer",
      "claims_officer",
    ],
    [
      "finance@insurecore.test",
      "DemoFinance!26",
      "Synthetic Finance Officer",
      "finance_officer",
    ],
    [
      "admin@insurecore.test",
      "DemoAdmin!26",
      "Synthetic Administrator",
      "administrator",
    ],
  ];
  try {
    for (const [email, password, name, role] of accounts) {
      const hash = await bcrypt.hash(password, 12);
      const user = (
        await db.query(
          "INSERT INTO users(email,password_hash,full_name,role) VALUES($1,$2,$3,$4) ON CONFLICT(email) DO UPDATE SET full_name=EXCLUDED.full_name,role=EXCLUDED.role RETURNING id",
          [email, hash, name, role],
        )
      ).rows[0];
      if (role === "policyholder")
        await db.query(
          "INSERT INTO insured_parties(user_id,display_name,contact_email) VALUES($1,$2,$3) ON CONFLICT(user_id) DO NOTHING",
          [user.id, name, email],
        );
    }
    const u = (
      await db.query(
        "SELECT id FROM users WHERE email='policyholder@insurecore.test'",
      )
    ).rows[0];
    const party = (
      await db.query("SELECT id FROM insured_parties WHERE user_id=$1", [u.id])
    ).rows[0];
    const prod = (
      await db.query(
        "SELECT id,coverage_limit,deductible FROM products WHERE code='HOME-SYN'",
      )
    ).rows[0];
    await db.query(
      "INSERT INTO policies(insured_party_id,product_id,start_date,end_date,coverage_limit,deductible,annual_premium) SELECT $1,$2,current_date-interval '30 days',current_date+interval '335 days',$3,$4,6237.5 WHERE NOT EXISTS (SELECT 1 FROM policies WHERE insured_party_id=$1)",
      [party.id, prod.id, prod.coverage_limit, prod.deductible],
    );
    console.log(
      "Synthetic seed ready. Demo credentials are documented in docs/development.md.",
    );
  } finally {
    await db.end();
  }
}
main().catch((e) => {
  console.error("Seed failed:", e.message);
  process.exit(1);
});
