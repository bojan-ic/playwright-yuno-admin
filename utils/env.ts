// process.env values are typed as "string | undefined" in TypeScript.
// This helper returns a real string, or stops with a clear message if the variable is
// missing. It only prints the variable NAME, never its value.
export function getRequiredEnv(name: string): string {
  const value = process.env[name];
  if (value === undefined || value === '') {
    throw new Error(`Missing environment variable: ${name}. Check your .env file.`);
  }
  return value;
}
