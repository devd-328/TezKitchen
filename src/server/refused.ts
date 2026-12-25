/** A reason the person can read. Nothing was saved. The app's error handler turns it into the answer. */
export class Refused extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}
