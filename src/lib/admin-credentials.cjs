const { z } = require("zod");

const adminUsername = z.string().trim().toLowerCase().max(254).pipe(z.union([
  z.string().regex(/^[a-z0-9._-]{1,64}$/),
  z.email(),
]));

module.exports = { adminUsername };
