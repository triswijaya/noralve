import { saveAdmin } from "./admin-session.js";
import { loadConfig } from "./config.js";
import { connect } from "./db/client.js";

const [email = "", role] = process.argv.slice(2);
if (!email.includes("@") || (role !== "owner" && role !== "staff")) {
  console.error("Give an email and a role: owner or staff");
  process.exit(1);
}

const { db, close } = connect(loadConfig(process.env).databaseUrl);
try {
  const password = await saveAdmin(db, email, role);
  console.log(`Email:    ${email}\nPassword: ${password}\nThe password is shown only once.`);
} finally {
  await close();
}
