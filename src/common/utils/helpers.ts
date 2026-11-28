import * as bcrypt from 'bcryptjs';

const SALT_ROUNDS = 10;

/** Password hashing (Lab 06: "Stores passwords in hashed form"). */
export const hashPassword = (plain: string) => bcrypt.hash(plain, SALT_ROUNDS);
export const comparePassword = (plain: string, hash: string) => bcrypt.compare(plain, hash);

/** Normalises "09:00" to "09:00:00" so times can be compared as strings. */
export const normalizeTime = (t: string) => (t && t.length === 5 ? `${t}:00` : t);

/** Shared regex patterns for DTO validation. */
export const DATE_REGEX = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
export const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;
export const PH_PHONE_REGEX = /^(09\d{9}|\+639\d{9})$/;
