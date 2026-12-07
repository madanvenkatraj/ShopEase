// Minimal typings for the Deno globals used by the Supabase Edge Functions in this folder.
// The functions run on Deno, not Node, so the project's TypeScript check needs these declarations.
declare namespace Deno {
  const env: {
    get(key: string): string | undefined;
  };
  function serve(handler: (req: Request) => Response | Promise<Response>): unknown;
}
