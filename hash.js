import bcrypt from "bcryptjs";

const password = process.env.GENXBABY_PASSWORD_TO_HASH;

if (!password) {
  throw new Error("Set GENXBABY_PASSWORD_TO_HASH before running this script.");
}

console.log(await bcrypt.hash(password, 10));