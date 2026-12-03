import type { Realtime } from "inngest/realtime";

export type TokenRefresh = () => Promise<Realtime.Subscribe.Token | null>;

export const guardTokenRefresh =
  (refresh: TokenRefresh, onSignedOut: () => void) =>
  async (): Promise<Realtime.Subscribe.Token> => {
    const token = await refresh();

    if (!token) {
      onSignedOut();
      throw new Error("Signed out");
    }

    return token;
  };
