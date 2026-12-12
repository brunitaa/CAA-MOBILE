import { useRouter } from "expo-router";
import { useContext, useEffect } from "react";
import { CaregiverContext } from "../context/caregiverContext";

/** Si no hay sesión (o se cierra), vuelve al inicio en vez de dejar la pantalla vacía. */
export function useRequireSession() {
  const router = useRouter();
  const { token, loading } = useContext(CaregiverContext);
  const signedOut = !loading && !token;

  useEffect(() => {
    if (signedOut) router.dismissTo("/");
  }, [signedOut, router]);
}
