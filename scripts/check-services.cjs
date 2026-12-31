const { v2: cloudinary } = require("cloudinary");
const { connectDatabase } = require("./database.cjs");

async function mongo() {
  const { client, db } = connectDatabase();
  try { await db.command({ ping: 1 }); }
  finally { await client.close(); }
}

async function media() {
  const { CLOUDINARY_CLOUD_NAME: cloud_name, CLOUDINARY_API_KEY: api_key, CLOUDINARY_API_SECRET: api_secret } = process.env;
  if (cloud_name && api_key && api_secret) cloudinary.config({ cloud_name, api_key, api_secret, secure: true });
  if (!process.env.CLOUDINARY_URL && !(cloud_name && api_key && api_secret)) throw new Error("Missing credentials");
  await cloudinary.api.ping();
}

Promise.allSettled([mongo(), media()]).then(results => {
  for (const [index, result] of results.entries()) {
    const label = index === 0 ? "MongoDB Atlas" : "Cloudinary";
    if (result.status === "fulfilled") console.log(`${label}: connected`);
    else {
      console.error(`${label}: connection failed (${result.reason?.name ?? "Error"}${result.reason?.http_code ? ` ${result.reason.http_code}` : ""})`);
      process.exitCode = 1;
    }
  }
});


