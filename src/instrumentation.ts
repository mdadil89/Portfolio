// Runs once when the server starts: resume video processing that a restart interrupted.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { resumeInterrupted } = await import("./lib/media.ts");
    resumeInterrupted();
  }
}
