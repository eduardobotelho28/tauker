type AuthError = { code?: string | undefined; status?: number | undefined };

const MESSAGES_BY_CODE: Record<string, string> = {
  USER_ALREADY_EXISTS: "Já existe uma conta com esse email.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Já existe uma conta com esse email.",
  INVALID_EMAIL_OR_PASSWORD: "Email ou senha incorretos.",
  INVALID_EMAIL: "Email inválido.",
  PASSWORD_TOO_SHORT: "A senha precisa ter pelo menos 8 caracteres.",
  PASSWORD_TOO_LONG: "A senha é longa demais.",
};

const TOO_MANY_REQUESTS = "Muitas tentativas. Espere alguns segundos e tente de novo.";
const FALLBACK = "Não foi possível concluir agora. Tente de novo.";

export function authErrorMessage(error: AuthError): string {
  // Better Auth's rate limiter answers 429 without an error code.
  if (error.status === 429) return TOO_MANY_REQUESTS;
  return (error.code && MESSAGES_BY_CODE[error.code]) || FALLBACK;
}
