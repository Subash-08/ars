import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface User {
    role?: string;
    credentialVersion?: string;
  }
  interface Session {
    user: DefaultSession["user"] & { id: string; role?: string; credentialVersion?: string };
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    role?: string;
    credentialVersion?: string;
  }
}
