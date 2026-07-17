import { useEffect, type ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "../lib/queryClient";
import { connectSocket, disconnectSocket } from "../lib/socketClient";
import { useCurrentUser } from "../features/auth/hooks/useAuth";

function RealtimeSessionBridge() {
  const { data: user } = useCurrentUser();

  useEffect(() => {
    if (user) {
      connectSocket();
    } else {
      disconnectSocket();
    }
  }, [user]);

  return null;
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <RealtimeSessionBridge />
      {children}
    </QueryClientProvider>
  );
}
