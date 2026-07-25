// This is the only place STORAGE_DRIVER is read. Everything else
// depends on the StorageAdapter interface, not on which one is active.
//
// Adapters are dynamically imported (not imported at the top of this
// file) so that an *inactive* driver's dependencies are never
// resolved. Without this, switching to "local" would still require
// cloudinary/streamifier to be installed, just because the file that
// imports them happened to be loaded — which is exactly the bug you
// hit. Each adapter owns its own dependencies; the app should only
// pay for the one it's actually using.
export async function getStorageAdapter() {
  const driver = process.env.STORAGE_DRIVER || "local";
  if (driver === "cloudinary") {
    const { CloudinaryAdapter } = await import("./CloudinaryAdapter.js");
    return new CloudinaryAdapter();
  }
  const { LocalStorageAdapter } = await import("./LocalStorageAdapter.js");
  return new LocalStorageAdapter();
}
