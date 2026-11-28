const { execFileSync } = require("node:child_process");
const { isDeepStrictEqual } = require("node:util");
const path = require("node:path");
const { v2: cloudinary } = require("cloudinary");
const { connectDatabase, ensureIndexes } = require("./database.cjs");

const collections = {
  AdminUser: "legacyAdminUsers", Lead: "leads", PageView: "pageViews", Product: "products",
  Category: "categories", Offer: "offers", Banner: "banners", CustomerStory: "customerStories",
};

function date(value) {
  const parsed = new Date(typeof value === "number" || /Z$|[+-]\d\d:\d\d$/.test(value)
    ? value : value.replace(" ", "T") + "Z");
  if (Number.isNaN(parsed.getTime())) throw new Error("Invalid SQLite timestamp");
  return parsed;
}

async function storyAsset(id, bytes) {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (cloudName && apiKey && apiSecret) {
    cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret, secure: true });
  }
  const result = await new Promise((resolve, reject) => {
    cloudinary.uploader.upload_stream({
      resource_type: "image", public_id: `ars-motors/migration/${id}`, overwrite: true,
    }, (error, asset) => error ? reject(error) : resolve(asset)).end(Buffer.from(bytes.base64, "base64"));
  });
  return { url: result.secure_url, publicId: result.public_id, width: result.width, height: result.height };
}

async function convert(table, row) {
  const { id, ...fields } = row;
  const doc = { _id: id, ...fields };
  for (const key of ["createdAt", "updatedAt"]) if (doc[key] != null) doc[key] = date(doc[key]);
  for (const key of ["isActive", "isDemo", "isPublished"]) if (key in doc) doc[key] = Boolean(doc[key]);
  if (table === "CustomerStory") {
    if (doc.image) doc.media = await storyAsset(id, doc.image);
    delete doc.image;
    delete doc.imageType;
  }
  return doc;
}

async function main() {
  const file = process.argv[2] || path.resolve("prisma/dev.db");
  const dump = JSON.parse(execFileSync(process.env.PYTHON || "python", [
    path.join(__dirname, "export-sqlite.py"), file,
  ], { encoding: "utf8", maxBuffer: 128 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] }));
  const { client, db } = connectDatabase();
  try {
    await db.command({ ping: 1 });
    await ensureIndexes(db);
    for (const [table, target] of Object.entries(collections)) {
      const collection = db.collection(target);
      const rows = dump[table];
      let verified = 0;
      for (const row of rows) {
        const doc = await convert(table, row);
        const { _id, ...fields } = doc;
        await collection.updateOne({ _id }, { $setOnInsert: fields }, { upsert: true });
        const saved = await collection.findOne({ _id });
        if (!saved || !Object.entries(doc).every(([key, value]) => isDeepStrictEqual(saved[key], value))) {
          throw new Error(`Existing documents in ${target} differ from the SQLite snapshot.`);
        }
        verified++;
      }
      console.log(`${target}: ${verified}/${rows.length} verified`);
    }
  } finally {
    await client.close();
  }
}

main().catch(error => {
  const conflict = /^Existing documents in/.test(error.message);
  console.error(conflict ? error.message : `Migration stopped (${error.name}${error.code ? ` ${error.code}` : ""}). Check source, connection and target indexes.`);
  process.exitCode = 1;
});
