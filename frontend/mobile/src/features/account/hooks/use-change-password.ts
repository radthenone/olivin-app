import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getAuthSessionQueryKey } from "@olivin/features/auth";
import { securityService } from "../services/security.service";

/**
 * Zmienia lub ustawia hasło zalogowanego użytkownika i odświeża stan sesji.
 */
export function useChangePassword() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: securityService.changePassword,
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: getAuthSessionQueryKey(),
      });
    },
  });
}
