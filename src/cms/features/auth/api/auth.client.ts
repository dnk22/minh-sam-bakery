import { staticSession, normalizeCmsError } from "@/cms/lib/api/static-runtime";
import { CmsApiError } from "@/cms/lib/api/errors";
import type { LoginCredentials } from "@/cms/features/auth/schemas/login.schema";
import { isRecord } from "../lib/validation";

export class AuthClientError extends Error {
  readonly code: string;
  readonly fields?: Partial<Record<keyof LoginCredentials, string>>;
  readonly localSessionCleared: boolean;
  readonly revoked: boolean;

  constructor(error: CmsApiError) {
    super(error.message);
    this.name = "AuthClientError";
    this.code = error.code;
    this.fields = error.fields;
    const details = isRecord(error.details) ? error.details : {};
    this.localSessionCleared = details.localSessionCleared === true;
    this.revoked = details.revoked === true;
  }
}

export const authApi = {
  async login(credentials: LoginCredentials, signal?: AbortSignal) {
    try { return await staticSession.login(credentials, signal); }
    catch (error) { throw new AuthClientError(normalizeCmsError(error, false)); }
  },
  me: () => staticSession.me(),
  logout: (signal?: AbortSignal) => staticSession.logout(signal),
};
