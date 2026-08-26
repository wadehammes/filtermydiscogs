export class PrismaClientKnownRequestError extends Error {
  code: string;
  clientVersion: string;

  constructor(message: string, meta: { code: string; clientVersion: string }) {
    super(message);
    this.name = "PrismaClientKnownRequestError";
    this.code = meta.code;
    this.clientVersion = meta.clientVersion;
  }
}
