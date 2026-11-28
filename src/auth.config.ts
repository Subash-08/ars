import type { NextAuthConfig } from "next-auth";

export default {
  providers: [],
  secret: process.env.AUTH_SECRET,
  trustHost: true,
  pages: { signIn: "/admin/login" },
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
  callbacks: {
    authorized({ auth, request }) {
      return request.nextUrl.pathname === "/admin/login" || auth?.user?.role === "admin";
    },
    jwt({ token, user }) {
      if (user) {
        token.role = user.role;
        token.credentialVersion = user.credentialVersion;
      }
      return token;
    },
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      session.user.role = token.role;
      session.user.credentialVersion = token.credentialVersion;
      return session;
    },
  },
} satisfies NextAuthConfig;
