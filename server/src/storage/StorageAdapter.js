/**
 * Every storage adapter must implement this shape:
 *
 *   upload(file) -> Promise<{ url: string, key: string }>
 *   delete(key)  -> Promise<void>
 *
 * `file` is a multer file object: { buffer, originalname, mimetype }
 * `key` is whatever the adapter needs to delete it later
 *   (a local filename, or a Cloudinary public_id).
 *
 * Nothing outside this file (or its concrete implementations) should
 * ever know whether storage is local or cloud — routes just call
 * `storage.upload(file)` and use the returned url.
 */
export class StorageAdapter {
  async upload(_file) {
    throw new Error("upload() not implemented");
  }
  async delete(_key) {
    throw new Error("delete() not implemented");
  }
}
