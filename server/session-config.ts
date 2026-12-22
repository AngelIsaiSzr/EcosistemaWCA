const DEVELOPMENT_SESSION_SECRET = "ecosistemawca-development-only";

export function resolveSessionSecret(environment: NodeJS.ProcessEnv = process.env): string {
  const configuredSecret = environment.SESSION_SECRET?.trim();
  if (environment.NODE_ENV === "production") {
    if (!configuredSecret || configuredSecret.length < 32) {
      throw new Error(
        "SESSION_SECRET debe estar configurado en producción y tener al menos 32 caracteres.",
      );
    }
  }

  return configuredSecret || DEVELOPMENT_SESSION_SECRET;
}
